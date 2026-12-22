'use strict';
const M=window.PilotModel, P=window.Programme, view=document.querySelector('#view'), syncLabel=document.querySelector('#sync');
const KEY='pos-programme-fictional-pilot-v1';let mode='staff',day='2026-12-22',selected=day,known=null,pending=[],check=null,step=0,edit=false,busy=false,issue='',synced=false,waiting=null,cacheOK=true,renderTimer;
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const clock=d=>({today:d,now:Date.now()});
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved?.state?.plan&&Array.isArray(saved.pending)){known=saved.state;pending=saved.pending;}}catch{}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({state:known,pending}));cacheOK=true;return true}catch{cacheOK=false;return false}}
function optimistic(){if(!known)return null;let state=known;for(const q of pending){try{state=M.apply(state,q.event,q.role,clock(q.day))}catch{break}}return state}
function setStatus(){syncLabel.textContent=issue||(!cacheOK?'Device storage unavailable · keep this page open':busy?'Synchronising…':pending.length?pending.length+' change'+(pending.length===1?'':'s')+' saved on this device · not received by staff':synced?'Synced · fictional database':known?'Offline / not synced · last saved view':'Connecting to pilot…');syncLabel.classList.toggle('error',!!issue)}
function request(url,body){const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);return fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:controller.signal}).then(async r=>{let b;try{b=await r.json()}catch{throw new Error('Pilot sign-in or connection required')};if(!r.ok||b.error){let e=new Error(b.error||'Unable to sync');e.rejected=true;throw e}return b.state}).finally(()=>clearTimeout(timeout))}
async function refresh(){
 if(busy)return;busy=true;issue='';setStatus();
 try{
   while(pending.length){
     const result=await request('/api/event',pending[0]);
     known=result;pending.shift();persist();
   }
   known=await request('/api/state');synced=true;persist();
 }catch(e){synced=false;if(e.rejected)issue=e.message+' · pending changes retained';else if(!known)issue='Open this private pilot online and sign in first.'}
 finally{busy=false;setStatus();render();safeUpdate()}
}
function submit(type,date,details={}){
 const state=optimistic(); if(!state||busy)return;
 if(mode==='staff'&&(pending.length||!navigator.onLine||!synced)){issue='Reconnect and sync before publishing a staff change.';setStatus();return}
 const event={id:crypto.randomUUID().replaceAll('-',''),revision:state.revision,type,date,at:Date.now(),...details};
 try{M.apply(state,event,mode,clock(day));pending.push({role:mode,day,event});if(!persist()){pending.pop();throw new Error('Device storage unavailable. Submission not saved.')}issue='';edit=false;check=null;step=0;render();setStatus();refresh()}catch(e){issue=e.message;setStatus()}
}
const pill=(label,kind='')=>'<span class="pill '+kind+'">'+esc(label)+'</span>';
function badge(d,state){
 const r=state.records[d],p=state.plan[d];return r?.status==='done'?pill('Completed','ok'):r?.status==='held'?pill('Review','hold'):r?.status==='started'?pill('In progress','wait'):!p.approved?pill('Draft','wait'):d<day?pill('Missed / no log','wait'):pill('Assigned');
}
function dose(p){return p.sets+' × '+p.reps+' · Effort '+p.effort+' · '+p.rest+'s rest'}
function table(r){return r.sets.length?'<table class="list-table"><thead><tr><th>Exercise / set</th><th>Weight</th><th>Reps</th><th>Pain</th></tr></thead><tbody>'+r.sets.map(l=>'<tr><td>'+esc(M.names[l.exercise])+' · '+l.set+'</td><td>'+l.weight+' kg</td><td>'+l.reps+'</td><td>'+l.pain+'/10</td></tr>').join('')+'</tbody></table>':'<p class="muted">No sets logged.</p>'}
function reason(r){return ({urgent:'Urgent symptoms reported; direct assessment required.','pain-ceiling':'Pain exceeded 5/10. Contact staff directly.','symptom-change':'Walking or symptoms worse or uncertain.','recovery':'Next-morning response worse or uncertain.','manual-stop':'Player stopped the session.'})[r.reason]||'Within the agreed checks.'}
function staff(){
 const s=known,p=s.plan[selected],r=s.records[selected],active=M.dates.filter(d=>s.plan[d].approved&&d<=day),done=active.filter(d=>s.records[d]?.status==='done').length,held=active.filter(d=>s.records[d]?.status==='held').length;
 const stats='<div class="stats"><div class="stat"><b>'+done+'/'+active.length+'</b><span>Due sessions completed</span></div><div class="stat"><b>'+held+'</b><span>Held for review</span></div><div class="stat"><b>'+active.filter(d=>!s.records[d]&&d<day).length+'</b><span>Past without log</span></div></div>';
 const cal='<section class="card"><h2>Programme calendar</h2>'+M.dates.map(d=>'<button class="cal-row" data-date="'+d+'" aria-current="'+(d===selected)+'"><span class="day-name">'+fmt(d)+' <small class="muted">'+esc(P.md(d))+'</small></span>'+badge(d,s)+'</button>').join('')+'</section>';
 let panel='<section class="card"><div class="session-meta"><h2>'+fmt(selected)+'</h2>'+badge(selected,s)+'</div><p class="summary-line">Insertional Achilles · Stage 2</p><p>Standing and seated calf raises</p><p><strong>'+esc(dose(p))+'</strong></p><p class="muted">'+esc(p.tempo)+' · flat floor only · 5/10 ceiling</p>';
 if(r){panel+='<hr><h3>Player response</h3><p>Check-in: '+(r.check.pain===null?'Not entered':r.check.pain+'/10')+' · '+esc(reason(r))+'</p>'+(r.check.recovery?'<p>Next-morning response to previous session: '+esc(r.check.recovery)+'</p>':'')+table(r)+'<p class="muted">Prescription version '+r.prescription.version+' · received in this private pilot.</p>'}
 else if(edit){panel+='<form id="editForm"><div class="form-grid"><label>Sets per exercise<input name="sets" type="number" min="1" max="6" required value="'+p.sets+'"></label><label>Reps per set<input name="reps" type="number" min="1" max="30" required value="'+p.reps+'"></label><label>Rest (seconds)<input name="rest" type="number" min="60" max="300" required value="'+p.rest+'"></label><label>Effort<select name="effort"><option '+(p.effort==='6–7/10'?'selected':'')+'>6–7/10</option><option '+(p.effort==='7–8/10'?'selected':'')+'>7–8/10</option></select></label></div><label class="check-label"><input type="checkbox" name="confirm" required> I reviewed this fictional prescription and want to publish the correction to the pilot.</label><button class="primary" type="submit">Publish to player preview</button><button type="button" class="secondary" data-action="cancel-edit">Cancel</button></form>'}
 else if(selected>=day)panel+='<button class="primary" data-action="edit">'+(p.approved?'Edit prescription':'Review draft')+'</button><p class="muted">Version '+p.version+' · publishing affects this test only.</p>';
 else panel+='<p class="muted">Past assignments are locked.</p>';
 return stats+'<div class="pilot-grid">'+cal+panel+'</section></div>';
}
const opts=(name,values,value)=>values.map(([v,t])=>'<label class="choice"><input type="radio" name="'+name+'" value="'+v+'" '+(v===value?'checked':'')+'> '+esc(t)+'</label>').join('');
const scale=(name,val)=>'<div class="options">'+Array.from({length:11},(_,n)=>'<button type="button" data-score="'+name+'" data-score-value="'+n+'" aria-pressed="'+(val===n)+'">'+n+'</button>').join('')+'</div><div class="endpoints"><span>No pain</span><span>Worst pain</span></div>';
function questions(s){const q=[['red','Any sudden severe pain, pop or new loss of push-off strength?',[['no','No'],['yes','Yes']]],['pain','Current Achilles pain (0–10)',null],['change','How are walking and usual heel symptoms?',[['same','Walking comfortable; pain and stiffness same or better'],['walking-pain','Walking is painful'],['worse','Heel symptoms worse'],['unsure','Not sure']]]];if(M.dates.some(d=>d<day&&s.plan[d].approved))q.push(['recovery','After your last session, was next-morning pain or stiffness no worse?',[['yes','Yes'],['no','No'],['unsure','Not sure'],['missed','I missed that session']]]);return q}
let setPain=null,weight='',reps='';
function player(){
 const s=optimistic(),p=s.plan[day],r=s.records[day];let body='<div class="pilot-player"><section class="card"><div class="session-meta"><b>'+fmt(day)+'</b>'+badge(day,s)+'</div>';
 if(!p.approved)return body+'<h2>No Achilles session assigned</h2><p>Staff will confirm the next session.</p></section></div>';
 if(r?.status==='held')return body+'<h2>'+(r.reason==='urgent'?'Stop and seek prompt assessment':'Session paused')+'</h2><div class="status-banner">'+esc(reason(r))+'</div><p>Do not continue loading. Contact staff directly; no notification is sent.</p>'+table(r)+'</section></div>';
 if(r?.status==='done')return body+'<h2>Session complete</h2><p>'+ (pending.length?'Records waiting to sync.':'Records received in the fictional staff dashboard.')+'</p>'+table(r)+'<p>Check your heel pain and stiffness tomorrow morning. Contact staff if worse.</p></section></div>';
 if(r?.status==='started'){
  const n=M.nextSet(r),pres=r.prescription,left=r.sets.length?Math.max(0,Math.ceil((r.lastAt+pres.rest*1000-Date.now())/1000)):0;
  body+='<p class="muted">Stage 2 · Set '+(r.sets.length+1)+' of '+pres.sets*2+'</p><h2>'+esc(M.names[n.exercise])+'</h2><p class="summary-line">'+n.number+'/'+pres.sets+' sets · '+pres.reps+' reps</p><p>'+esc(pres.tempo)+' · effort '+esc(pres.effort)+'</p><p><b>Flat floor only.</b> Never lower the heel below floor level.</p>';
  if(left>0)return body+'<div class="rest-state"><h2>Rest</h2><p class="timer big" id="rest">'+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+'</p><p>Next set unlocks automatically.</p></div><button class="secondary" data-action="manual-stop">Stop session</button></section></div>';
  if(setPain>5)return body+'<div class="status-banner"><strong>Above your 5/10 ceiling.</strong> Stop and contact staff directly.</div><button class="primary" data-action="hold-set">Pause session</button><button class="secondary" data-action="correct-pain">Incorrect entry</button></section></div>';
  return body+'<form id="setForm" data-exercise="'+n.exercise+'"><div class="form-grid"><label>Weight (kg)<input name="weight" value="'+esc(weight)+'" type="number" min="0" max="500" step=".1" inputmode="decimal" placeholder="0 = bodyweight" required></label><label>Repetitions<input name="reps" value="'+esc(reps||pres.reps)+'" type="number" min="1" max="'+pres.reps+'" inputmode="numeric" required></label></div><fieldset><legend>Pain during this set</legend>'+scale('set',setPain)+'</fieldset><button type="submit" class="primary" '+(setPain===null?'disabled':'')+'>Complete set</button></form><button class="secondary" data-action="manual-stop">Stop session</button></section></div>';
 }
 if(check){
   const qs=questions(s),[key,label,options]=qs[step],answered=key==='pain'?Number.isInteger(check.pain):!!check[key];
   return body+'<p class="muted">Question '+(step+1)+' of '+qs.length+'</p><h2>'+esc(label)+'</h2>'+(options?'<fieldset>'+opts(key,options,check[key])+'</fieldset>':scale('check',check.pain))+'<button class="primary" data-action="next" '+(!answered?'disabled':'')+'>'+(step===qs.length-1?'Continue':'Next')+'</button><button class="secondary" data-action="back">'+(step?'Previous':'Cancel')+'</button></section></div>';
 }
 return body+'<h2>Calf strength</h2><p>Stage 2 · Heavy slow resistance</p><p><strong>'+esc(dose(p))+'</strong> per exercise</p><p>Standing and seated calf raises · '+esc(p.tempo)+'</p><details class="how"><summary>Exercise setup</summary><img src="/assets/npc.png" class="exercise-media" alt="Illustrative calf raise setup"></details><p><b>Flat ground only.</b> No calf stretching or deep ankle bending. Maximum discomfort 5/10; morning symptoms must be no worse.</p><button class="primary" data-action="check">Start check-in</button><p class="muted">Fictional test date · version '+p.version+'</p></section></div>';
}
function render(){clearTimeout(renderTimer);document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));view.setAttribute('aria-busy',String(!known));if(!known){view.innerHTML='<div class="card"><p>Connect online to open the fictional pilot.</p><button class="primary" data-action="retry">Try again</button></div>';return}view.innerHTML=(pending.length&&mode==='staff'?'<div class="status-banner">The latest local player entries have not reached the staff database.</div>':'')+(issue&&pending.length?'<div class="status-banner">Your fictional entries are retained on this device. <button data-action="discard">Discard unsent test entries</button></div>':'')+(mode==='staff'?staff():player());if(mode==='player'&&document.querySelector('#rest'))renderTimer=setTimeout(render,1000);safeUpdate()}
function safeUpdate(){if(waiting&&!busy&&!pending.length&&!check&&!edit&&!Object.values(optimistic()?.records||{}).some(r=>r.status==='started')){waiting.postMessage('ACTIVATE_SAFE_UPDATE');waiting=null}}
document.querySelector('#demoDate').innerHTML=M.dates.map(d=>'<option value="'+d+'">'+fmt(d)+'</option>').join('');
document.querySelector('#demoDate').addEventListener('change',e=>{day=e.target.value;selected=day;check=null;edit=false;setPain=null;weight='';reps='';render();refresh()});
document.querySelector('#refresh').addEventListener('click',refresh);
document.addEventListener('input',e=>{if(e.target.name==='weight')weight=e.target.value;if(e.target.name==='reps'&&mode==='player')reps=e.target.value});
document.addEventListener('change',e=>{if(check&&e.target.type==='radio'){check[e.target.name]=e.target.value;render()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.mode){mode=b.dataset.mode;check=null;edit=false;render();refresh();return}
 if(b.dataset.date){selected=b.dataset.date;edit=false;render();return}
 if(b.dataset.score){const n=Number(b.dataset.scoreValue);if(b.dataset.score==='check')check.pain=n;else setPain=n;render();return}
 switch(b.dataset.action){
 case 'edit':edit=true;render();break;case 'cancel-edit':edit=false;render();break;
 case 'check':check={};step=0;render();break;
 case 'back':if(step>0)step--;else check=null;render();break;
 case 'next':{const s=optimistic(),q=questions(s);if(check.red==='yes'||(Number.isInteger(check.pain)&&check.pain>5)||step===q.length-1)submit('check',day,{version:s.plan[day].version,check});else{step++;render()}break}
 case 'hold-set':submit('hold',day,{pain:setPain});setPain=null;break;
 case 'correct-pain':setPain=null;render();break;
 case 'manual-stop':submit('hold',day,{reason:'manual-stop'});break;
 case 'retry':refresh();break;
 case 'discard':if(confirm('Discard unsent fictional test entries? This cannot undo received entries.')){pending=[];issue='';persist();refresh()}break;
 }
});
document.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
 if(e.target.id==='editForm')submit('publish',selected,{sets:Number(f.get('sets')),reps:Number(f.get('reps')),rest:Number(f.get('rest')),effort:f.get('effort'),confirmed:f.get('confirm')==='on'});
 if(e.target.id==='setForm'&&setPain!==null){const p=setPain;setPain=null;submit('log',day,{exercise:e.target.dataset.exercise,weight:Number(f.get('weight')),reps:Number(f.get('reps')),pain:p});weight='';reps='';render()}
});
window.addEventListener('online',refresh);window.addEventListener('offline',()=>{synced=false;setStatus()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){refresh();navigator.serviceWorker?.getRegistration().then(r=>r?.update()).catch(()=>{})}});
if('serviceWorker'in navigator){let controlled=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled)location.reload();controlled=true});navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{const watch=()=>{waiting=reg.waiting||null;safeUpdate()};reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',watch));watch()}).catch(()=>{})}
render();refresh();
