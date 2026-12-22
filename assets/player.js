'use strict';
// No storage, identifiers, analytics, network requests or automatic staff notifications.
// Patient-entered responses only exist in the open page's memory.
const {PAIN_CEILING,ACTIVE_STAGE,STAGE_NAMES,dateNow,dates,fmt,md,home,schedule,exercises,idsFor,isAssigned,assess,evaluate}=globalThis.Programme;
function homeCard(d){return home[d]?card('<h3>Team home session</h3>'+home[d].map(([a,b])=>'<div class="item"><b>'+a+'</b><span>'+b+'</span></div>').join('')+(home[d].some(([a])=>a==='Hex bar squat')?'<p class="small">Tempo for strength: 3 sec down, 1 sec up. Rest 90 sec.</p>':'')):''}
const escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let page='today',selected=dateNow(),check={},session=null,screen='day',checkStep=0,timer=null,remaining=0,restEnds=0,records={};
const app=document.getElementById('app');
function now(){return dateNow()}
globalThis.canAutoUpdate=()=>screen==='day'&&!Object.keys(records).length;
function timeFormat(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function clearTimer(){if(timer)clearInterval(timer);timer=null}
function goto(p,d){clearTimer();page=p;screen='day';if(d)selected=d;else if(p==='today')selected=now();if(p==='today'&&selected===now()&&session?.date===selected&&session.pain>PAIN_CEILING&&record(selected)?.status==='started')screen='workout';render();window.scrollTo(0,0)}
function current(){return selected===now()}
function record(d){return records[d]||null}
function summary(d){const r=record(d);return r?.status==='done'?'Completed':r?.status==='held'?'Stopped · contact staff':r?.status==='started'?'In progress':d<now()?'Past session':d>now()?'Scheduled':'To do'}
function status(d){const [k]=schedule(d);return isAssigned(d)?summary(d):k==='pending'?'Not assigned':k==='review'?'Review':'No Achilles session'}
function card(s){return '<section class="card">'+s+'</section>'}
function dateRow(d){let [k,t]=schedule(d);return '<button class="day" data-date="'+d+'" '+(d===now()?'aria-current="date"':'')+'><span class="datebox">'+fmt(d,{month:'short'}).toUpperCase()+'<b>'+fmt(d,{day:'numeric'})+'</b></span><span class="daytext"><b>'+t+'</b><small>'+(md(d)?md(d)+' · ':'')+status(d)+'</small></span><span class="chevron" aria-hidden="true">›</span></button>'}
function art(a){return '<div class="npc '+a+'" role="img" aria-label="Illustrative exercise setup"><img src="assets/npc.png" alt=""></div>'}
function dose(x){return '<p class="dose"><b>'+x.sets+' × '+x.reps+'</b> · '+x.tempo+'<br>Rest '+timeFormat(x.rest)+' · '+x.intensity+'</p>'}
function howTo(id,label){const x=exercises[id],fallback=art(x.art),media=globalThis.ExerciseMedia?.renderApproved(x.mediaId,fallback)||fallback;return '<details class="how"><summary><span class="thumb">'+art(x.art)+'</span><span class="howname"><b>'+label+'</b><small>How to do it</small></span><span class="chevron" aria-hidden="true">›</span></summary>'+media+'<p class="instruction">'+x.cue+'</p><p class="small">Use your agreed weight. Effort is how hard it feels, not pain. Never train to failure.</p></details>'}
function planCard(ids){const list=ids.map(id=>exercises[id]),same=list.every(x=>dose(x)===dose(list[0]));
 return card(ids.map((id,i)=>howTo(id,(i+1)+'. '+exercises[id].name)+(same?'':dose(exercises[id]))).join('')+(same?(ids.length>1?'<div class="eyebrow">'+(ids.length===2?'Both exercises':'All exercises')+'</div>':'')+dose(list[0]):''))}
function dayView(){const d=selected,[k,t,n]=schedule(d),r=record(d);let s='';
 const back=current()?'':'<button class="subtle-link" data-nav="today">‹ Back to today</button>';
 if(!dates.includes(d))return card(back+'<h2>No scheduled programme</h2><p>Ask staff for your next programme dates.</p>');
 s+=card(back+'<div class="row"><span class="eyebrow">'+fmt(d,{weekday:'long',day:'numeric',month:'long'})+(md(d)?' · '+md(d):'')+'</span><span class="badge '+(r?.status==='done'?'good':isAssigned(d)?'':'neutral')+'">'+(isAssigned(d)&&d>now()?'Preview':status(d))+'</span></div><h2>'+t+'</h2>'+(isAssigned(d)?'<p class="small stage-label">Stage '+ACTIVE_STAGE+' of '+STAGE_NAMES.length+' · '+STAGE_NAMES[ACTIVE_STAGE-1]+'</p><div class="guardrails"><p><b>Flat floor only.</b> Never lower your heel below floor level.</p><p>No calf stretching or deep ankle bending.</p><p>Keep pain at or below '+PAIN_CEILING+'/10. Stop and contact staff if pain or symptoms worsen.</p><p>Morning heel pain or stiffness must be no worse the next day.</p></div>'+(k==='team'?'<p class="small">'+n+'</p>':''):'<p>'+n+'</p>')+ (isAssigned(d)&&current()&&!r?'<button class="primary" data-action="check">Start check-in</button>':isAssigned(d)&&current()&&r?.status==='started'?'<button class="primary" data-action="resume">Continue session</button>':isAssigned(d)&&r?.status==='done'?'<div class="success">Session completed in this open page. Let staff know your response.</div>'+undoButton():r?.status==='held'?'<div class="stop"><b>'+(r.urgent?'Stop and seek prompt assessment':'Session paused')+'</b><p>'+(r.urgent?'Do not continue loading. Seek prompt medical assessment.':'Do not continue your individual loading. Contact staff.')+'</p></div>':''));
 if(isAssigned(d)&&r?.status!=='held')s+=planCard(idsFor(d));
 else if(current()){
 const upcoming=dates.filter(x=>x>d&&isAssigned(x));if(upcoming.length)s+=card('<h3>Next Achilles session</h3><div class="schedule">'+upcoming.slice(0,1).map(dateRow).join('')+'</div>');
 }
 s+=homeCard(d);
 return s;
}
function calendar(){const month=(name,m)=>card('<h2>'+name+'</h2><div class="schedule">'+dates.filter(d=>d.startsWith(m)).map(dateRow).join('')+'</div>');return month('December','2026-12')+month('January','2027-01')}
function numberOptions(key,active){return '<div class="options">'+Array.from({length:11},(_,n)=>'<button data-score="'+key+'" data-value="'+n+'" aria-pressed="'+(active===n)+'">'+n+'</button>').join('')+'</div><div class="endpoints"><span>No pain</span><span>Worst pain</span></div>'}
function radio(name,label,options,val){return '<fieldset><legend>'+label+'</legend>'+options.map(([v,t])=>'<label class="choice"><input type="radio" name="'+name+'" value="'+v+'" '+(val===v?'checked':'')+'> '+t+'</label>').join('')+'</fieldset>'}
function questions(){
 const list=[
  ['red','Any sudden severe pain, a pop, or new loss of push-off strength?',[['no','No'],['yes','Yes']]],
  ['pain','Current Achilles pain (0–10)',null],
  ['change','How are walking and your usual heel symptoms?',[['same','Walking comfortable; heel pain and morning stiffness same or better'],['walking-pain','Walking is painful'],['worse','Heel pain or morning stiffness is worse'],['unsure','Not sure']]]
 ];
 if(dates.some(d=>d<selected&&isAssigned(d)))list.push(['recovery','The morning after your last calf session, were heel pain and stiffness no worse than usual?',[['yes','Yes'],['no','No'],['unsure','Not sure'],['missed','I missed that session']]]);
 return list;
}
function checkView(){
 const q=questions(),[key,label,options]=q[checkStep],answered=key==='pain'?Number.isInteger(check.pain):!!check[key];
 const progress='<div class="row"><span class="eyebrow">Achilles check-in</span><span class="small">Question '+(checkStep+1)+' of '+q.length+'</span></div><div class="progress-track"><i style="width:'+((checkStep+1)/q.length*100)+'%"></i></div>';
 const input=key==='pain'?'<fieldset><legend>'+label+'</legend>'+numberOptions('pain',check.pain)+'</fieldset>':radio(key,label,options,check[key]);
 return card(progress+input+'<button class="primary" data-action="check-submit" '+(answered?'':'disabled')+'>'+(checkStep===q.length-1?'Continue to session':'Next')+'</button><button class="subtle-link check-back" data-action="'+(checkStep?'check-prev':'back')+'">'+(checkStep?'Previous question':'Cancel')+'</button><p class="small check-note">Self-check only, not medical clearance. '+(globalThis.SAVE_URL?'Answers are shared with your performance staff.':'Answers are not saved or sent.')+'</p>');
}
function showHold(urgent=false,reason='manual-stop'){clearTimer();records[selected]={...(records[selected]||{}),status:'held',urgent,reason,check:{...check},stopPain:screen==='workout'?session?.pain??null:null};screen=urgent?'urgent':'held';render();window.scrollTo(0,0)}
function holdReason(reason){return ({
 'urgent-symptoms':'Your answers indicate sudden severe pain, a pop or new loss of push-off strength.',
 'pain-ceiling':'Your reported pain exceeds your agreed '+PAIN_CEILING+'/10 limit.',
 'walking-pain':'Walking is painful. Staff should review your loading plan and whether a pain-management stage is appropriate.',
 'symptom-change':'Your symptoms are worse than usual or you are unsure about the change.',
 'recovery':'Your symptoms did not return to usual by the next morning, or recovery is unclear.',
 'manual-stop':'You have stopped this session.'
 })[reason]||'Your reported symptoms are outside the agreed response or uncertain.'}
function holdView(urgent){return card('<h2>'+(urgent?'Stop and seek prompt assessment':'Pause your Achilles programme')+'</h2><div class="stop"><b>'+(urgent?'Do not continue loading':'Contact your practitioner')+'</b><p>'+(urgent?'New sudden severe pain, a pop or loss of push-off strength needs prompt medical assessment.':holdReason(record(selected)?.reason)+' Ask staff before loading. Do not switch to another session yourself.')+'</p></div><p class="small">The app has not notified staff. Contact them directly.</p><button class="secondary" data-nav="today">Back to today</button>')}
function startSession(){let all=idsFor(selected);session={date:selected,ids:all,step:0,sets:[],weight:'',reps:String(exercises[all[0]].reps),pain:null};clearTimer();restEnds=0;remaining=0;records[selected]={status:'started',sets:[],check:{...check}};screen='workout';render();window.scrollTo(0,0)}
function workout(){if(!session||session.date!==selected||!current())return dayView();const id=session.ids[session.step],x=exercises[id];const completed=session.sets.filter(s=>s.id===id).length;const total=session.ids.reduce((s,k)=>s+exercises[k].sets,0);let progress=session.sets.length/total*100;
 const head='<div class="row"><span class="eyebrow">Exercise '+(session.step+1)+' of '+session.ids.length+'</span><span class="small">'+session.sets.length+' / '+total+' sets</span></div><div class="progress-track"><i style="width:'+progress+'%"></i></div>';
 const stop='<button class="subtle-link stoplink" data-action="stop">Stop session / contact staff</button>';
 if(session.pain>PAIN_CEILING)return card('<h2>Pause your Achilles programme</h2><div class="stop" role="alert"><b>Pain '+session.pain+'/10 is above your '+PAIN_CEILING+'/10 limit</b><p>Stop loading and contact staff directly. The app has not notified them.</p></div><button class="primary" data-action="stop">Stop session</button><button class="secondary" data-action="pain-clear">I tapped the wrong number</button>');
 if(remaining>0)return card(head+'<div class="rest-state"><h2>Rest</h2><p class="timer big" id="countdown">'+timeFormat(remaining)+'</p><p class="muted">Next: '+x.name+', set '+(completed+1)+' of '+x.sets+'</p></div>'+undoButton()+stop);
 const steps='<div class="set-strip" style="--sets:'+x.sets+'">'+Array.from({length:x.sets},(_,i)=>'<span class="'+(i<completed?'set-done':i===completed?'set-active':'')+'" '+(i===completed?'aria-current="step"':'')+'>'+(i<completed?'✓ ': '')+'Set '+(i+1)+'</span>').join('')+'</div>';
 const metrics='<div class="workout-dose"><div><small>Reps</small><strong>'+x.reps+'</strong></div><div><small>Effort /10</small><strong>'+x.intensity.replace('Effort ','').replace('/10','')+'</strong></div><div><small>Rest</small><strong>'+timeFormat(x.rest)+'</strong></div></div><p class="tempo-line">'+x.tempo+'</p>';
 const range=x.art==='seated'?'Lower heels level with toes, no lower.':'Lower heels to floor level, no lower.';
 const guide='<p class="range-cue">'+range+' No calf stretching or deep ankle bending.</p>'+howTo(id,'Technique');
 return card(head+'<h2 class="exercise-title">'+x.name+'</h2>'+steps+metrics+guide+'<div class="logging"><label class="field">Weight used (kg) · agreed load<input id="weight" type="number" min="0" max="500" step=".1" inputmode="decimal" placeholder="0 = bodyweight" value="'+escape(session.weight)+'"></label><details class="fewer"'+(session.reps!==String(x.reps)?' open':'')+'><summary>Did fewer than '+x.reps+' reps?</summary><label class="field">Reps done<input id="reps" type="number" min="0" max="'+x.reps+'" inputmode="numeric" value="'+escape(session.reps)+'"></label></details><fieldset><legend>Pain during this set (0–10) · max '+PAIN_CEILING+'</legend>'+numberOptions('setpain',session.pain)+'</fieldset><button class="primary" data-action="log" '+(session.pain===null||session.pain>PAIN_CEILING||session.weight===''?'disabled':'')+'>Complete set '+(completed+1)+'</button></div>'+undoButton()+stop);
}
function canUndo(){return !!session&&session.date===selected&&current()&&session.sets.length>0&&['started','done'].includes(record(selected)?.status)}
function undoButton(){return canUndo()?'<button class="secondary" data-action="undo">Correct last set</button>':''}
function undoSet(){if(!canUndo())return;const last=session.sets.pop();session.step=session.ids.indexOf(last.id);session.weight=String(last.weight);session.reps=String(last.reps);session.pain=null;records[selected]={...records[selected],status:'started',sets:[...session.sets]};clearTimer();restEnds=0;remaining=0;screen='workout';render()}
function progressView(){const rows=Object.entries(records);return card('<h2>Session progress</h2><p class="muted">'+(globalThis.SAVE_URL?'This list clears when you close the app. Saved sessions go to your performance staff.':'Progress exists only while this page remains open. Nothing is stored or sent to staff.')+'</p>'+(rows.length?rows.map(([d,r])=>'<div class="divider"></div><div class="row"><b>'+fmt(d,{day:'numeric',month:'short'})+'</b><span class="badge '+(r.status==='done'?'good':'neutral')+'">'+status(d)+'</span></div><p class="small">'+(r.sets?.length||0)+' sets recorded in this page</p>').join(''):'<p>No sets recorded in this open page.</p>'))}
function completion(){const r=records[selected];return card('<div class="success"><h2>Session complete</h2><p>All sets recorded in this page.'+(r.sets.some(x=>x.reps<exercises[x.id].reps)?' Some had fewer reps than planned, so tell staff.':'')+'</p></div><div class="divider"></div>'+session.ids.map(id=>'<h3>'+exercises[id].name+'</h3>'+r.sets.filter(x=>x.id===id).map((x,i)=>'<div class="spec"><span>Set '+(i+1)+'</span><b>'+escape(x.weight)+' kg · '+x.reps+(x.reps<exercises[id].reps?' of '+exercises[id].reps:'')+' reps</b></div>').join('')).join('<div class="divider"></div>')+'<p class="muted">Tomorrow morning, check your heel pain and stiffness. If either is worse than usual, contact staff before further loading.</p><button class="primary" data-nav="today">Back to today</button>'+undoButton()+'<p class="small">'+(globalThis.SAVE_URL?'Check the save status at the top of the screen.':'Nothing has been sent to staff. Share a session summary with staff using your agreed communication channel, if requested. Your entries disappear if you reload or close this page.')+'</p>')}
function render(){if(records[selected])globalThis.Sync?.save(selected,records[selected]);const saving=!!globalThis.SAVE_URL;document.getElementById('headerDate').textContent=fmt(now(),{day:'numeric',month:'short'});document.querySelectorAll('.bottom button').forEach(b=>b.setAttribute('aria-current',page===b.dataset.nav&&(page!=='today'||current())?'page':'false'));let s=page==='calendar'?calendar():page==='progress'?progressView():screen==='check'?checkView():screen==='held'||screen==='urgent'?holdView(screen==='urgent'):screen==='workout'?workout():screen==='complete'?completion():dayView();app.removeAttribute?.('aria-busy');app.innerHTML=s+((screen==='workout'||screen==='check')?'':'<p class="foot">For the intended player only. '+(saving?'Your check-in and sets are sent to your performance staff. Urgent? Contact them directly.':'Nothing is saved or sent: message staff after your session.')+'</p>');document.documentElement?.classList?.toggle('focused-session',page==='today'&&['check','workout','held','urgent','complete'].includes(screen))}
// Rest is measured against the clock: phones pause timers while locked or in the background.
function restLeft(){return Math.max(0,Math.ceil((restEnds-Date.now())/1000))}
function tick(){remaining=restLeft();const el=document.getElementById('countdown');if(el)el.textContent=timeFormat(remaining);if(remaining===0){clearTimer();if(screen==='workout')render()}}
function runTimer(){clearTimer();remaining=restLeft();if(remaining>0)timer=setInterval(tick,250)}
function startRest(seconds){restEnds=Date.now()+seconds*1000;runTimer()}
function logSet(){if(!session||!current()||remaining>0||!Number.isInteger(session.pain)||session.pain>PAIN_CEILING)return;const id=session.ids[session.step],x=exercises[id],kg=Number(session.weight),reps=Number(session.reps);if(session.weight===''||session.reps===''||!Number.isFinite(kg)||kg<0||kg>500||!Number.isInteger(reps)||reps<1||reps>x.reps){alert('Enter the actual weight and repetitions completed.');return}
 session.sets.push({id,weight:kg,reps,pain:session.pain});records[selected].sets=[...session.sets];session.pain=null;
 if(session.sets.filter(s=>s.id===id).length===x.sets){if(session.step+1===session.ids.length){records[selected].status='done';screen='complete';remaining=0;render();window.scrollTo(0,0);return}session.step++;session.weight='';session.reps=String(exercises[session.ids[session.step]].reps)}
 else session.reps=String(x.reps);
 startRest(x.rest);render();window.scrollTo(0,0)
}
document.addEventListener('change',e=>{if(screen==='check'&&e.target.type==='radio'){check[e.target.name]=e.target.value;if(e.target.name==='red'&&e.target.value==='yes'){showHold(true,'urgent-symptoms');return}render();document.querySelector?.('input[name="'+e.target.name+'"][value="'+e.target.value+'"]')?.focus()}});
document.addEventListener('input',e=>{if(screen==='workout'&&session){if(e.target.id==='weight')session.weight=e.target.value;if(e.target.id==='reps')session.reps=e.target.value;let log=document.querySelector('[data-action="log"]');if(log)log.disabled=remaining>0||session.pain===null||session.pain>PAIN_CEILING||session.weight===''}});
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.nav){goto(b.dataset.nav);return}if(b.dataset.date&&dates.includes(b.dataset.date)){goto('today',b.dataset.date);return}
 const a=b.dataset.action;if(b.dataset.score==='pain'&&screen==='check'){check.pain=Number(b.dataset.value);render();document.querySelector?.('[data-score="pain"][data-value="'+b.dataset.value+'"]')?.focus();return}
 if(b.dataset.score==='setpain'&&screen==='workout'&&session){session.pain=Number(b.dataset.value);render();if(session.pain>PAIN_CEILING){document.querySelector?.('[data-action="stop"]')?.focus()}else{document.querySelector?.('[data-score="setpain"][data-value="'+b.dataset.value+'"]')?.focus()}return}
 if(a==='check'&&current()&&isAssigned(selected)&&!record(selected)){check={};checkStep=0;screen='check';render();window.scrollTo(0,0)}
 else if(a==='back'){screen='day';render()}
 else if(a==='check-prev'&&screen==='check'&&checkStep>0){checkStep--;render();app.focus?.({preventScroll:true});window.scrollTo(0,0)}
 else if(a==='check-submit'&&current()&&screen==='check'){const q=questions(),key=q[checkStep][0];if(key==='pain'?!Number.isInteger(check.pain):!check[key])return;if(key==='pain'&&check.red==='no'&&check.pain>PAIN_CEILING){showHold(false,'pain-ceiling');return}if(checkStep<q.length-1){checkStep++;render();app.focus?.({preventScroll:true});window.scrollTo(0,0);return}const result=assess(selected,check);if(result.decision==='urgent')showHold(true,result.reason);else if(result.decision==='hold')showHold(false,result.reason);else if(result.decision==='go')startSession()}
 else if(a==='resume'&&current()&&session&&session.date===selected&&record(selected)?.status==='started'){screen='workout';runTimer();render()}
 else if(a==='log')logSet();else if(a==='undo')undoSet();else if(a==='pain-clear'&&session){session.pain=null;render()}else if(a==='stop')showHold(false,session?.pain>PAIN_CEILING?'pain-ceiling':'manual-stop')
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&screen==='workout'&&page==='today'&&remaining>0)tick()});
if(typeof module!=='undefined')module.exports={schedule,idsFor,evaluate,exercises};
render();

