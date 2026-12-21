'use strict';
// No storage, identifiers, analytics, network requests or automatic staff notifications.
// Patient-entered responses only exist in the open page's memory.
const PAIN_CEILING=5;
const start='2026-12-21', end='2027-01-31', dateNow=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const offset=(d,n)=>{let x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const fmt=(d,o)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{...o,timeZone:'UTC'});
const dates=Array.from({length:42},(_,i)=>offset(start,i));
// Match days drive the MD label. Heavy calf work sits no later than MD-3.
const MATCHES=['2026-12-20','2027-01-05','2027-01-10','2027-01-14','2027-01-17','2027-01-24','2027-01-30'];
const dayGap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
function md(d){
 if(MATCHES.includes(d))return 'MD';
 const prev=MATCHES.filter(m=>m<d).pop(),next=MATCHES.find(m=>m>d),since=prev?dayGap(prev,d):99,to=next?dayGap(d,next):99;
 // One label a day: the day after a match, then the countdown to the next one.
 return since===1?'MD+1':to<=4?'MD-'+to:since===2?'MD+2':to===5?'MD-5':'';
}
const plan={};
function day(type,title,note,...list){list.forEach(d=>plan[d]=[type,title,note])}
day('rest','Rest','No individual Achilles work today.','2026-12-21','2026-12-23','2026-12-24','2026-12-26','2026-12-27','2026-12-30','2027-01-06','2027-01-15','2027-01-18','2027-01-25','2027-01-26');
day('hsr','Calf strength','Standing and seated calf raises.','2026-12-22','2026-12-25');
day('hsr12','Calf strength','Standing and seated calf raises.','2027-01-01','2027-01-07','2027-01-11');
day('hsr10','Calf strength','Standing and seated calf raises.','2027-01-19','2027-01-21');
day('hsr8','Calf strength','Standing and seated calf raises.','2027-01-27');
day('team','Home training 1 + calf raises','Your own calf raises replace the team calf raises today.','2026-12-28');
day('run','Home training','No individual calf work today.','2026-12-29','2026-12-31');
day('club','Team day','No individual calf work. Follow staff instructions.','2027-01-02','2027-01-03','2027-01-04','2027-01-08','2027-01-09','2027-01-12','2027-01-13','2027-01-16','2027-01-20','2027-01-22','2027-01-23','2027-01-28','2027-01-29');
day('match','Match day','No individual calf work.','2027-01-05','2027-01-10','2027-01-14','2027-01-17','2027-01-24','2027-01-30');
const MOBILITY=['Mobility and injury prevention','Winter programme, page 4 · skip mobility drill 2 (deep crouch)'];
const RUN=[['Before you run','Only if your heel settled by the morning after your last session. If not, message staff'],MOBILITY,['Run 4 × 1 km','4:30 per km (goalkeepers 5:00) · walk 2 min between · soft surface if possible'],['Record it','Strava']];
const home={
 '2026-12-28':[MOBILITY,['Bike 2 × 15 min','Level 3–4, 90 RPM · 2 min rest'],['Hex bar squat','3 × 6 · 70% · heels on a wedge'],['Hip thrust','3 × 6 · 70%'],['DB lateral squat','3 × 6 each side · 70% · heels on a wedge'],['Team calf raises','Skip: your calf raises above replace them'],['Nordic curl','2 × 4'],['Pistol squat','2 × 6 each side · heel on a wedge, stop if the heel hurts'],['Copenhagen eccentric','2 × 8 each side'],['Record it','Strava']],
 '2026-12-29':RUN,'2026-12-31':RUN
};
function homeCard(d){return home[d]?card('<h3>Team home session</h3>'+home[d].map(([a,b])=>'<div class="item"><b>'+a+'</b><span>'+b+'</span></div>').join('')+(home[d].some(([a])=>a==='Hex bar squat')?'<p class="small">Tempo for strength: 3 sec down, 1 sec up. Rest 90 sec.</p>':'')):''}
const schedule=d=>plan[d]||['pending','Awaiting schedule','Staff will confirm your next dates. No additional Achilles session is assigned.'];
const exercises={
 standing:{name:'Standing calf raise',sets:3,reps:15,intensity:'Effort 7–8/10',tempo:'3 sec up · 3 sec down',rest:150,art:'standing',cue:'Stand on a flat floor. Rise smoothly, as high as staff have agreed. Lower your heels to the floor, no lower.'},
 seated:{name:'Seated calf raise',sets:3,reps:15,intensity:'Effort 7–8/10',tempo:'3 sec up · 3 sec down',rest:150,art:'seated',cue:'Feet on a flat support, knees bent. Raise your heels smoothly. Lower them level with your toes, no lower.'},
 squad:{name:'DB calf raises',sets:3,reps:6,intensity:'70% · club-agreed load',tempo:'3 sec down · 1 sec up',rest:90,art:'standing',cue:'Complete the club calf raises once only, on a flat surface. Use the load and range agreed by staff.'}
};
const BLOCKS={hsr:['standing','seated'],hsr12:['standing12','seated12'],hsr10:['standing10','seated10'],hsr8:['standing8','seated8'],team:['standing','seated']};
for(const [n,sets,reps] of [['12',3,12],['10',3,10],['8',4,8]])for(const k of ['standing','seated'])exercises[k+n]={...exercises[k],sets,reps};
const idsFor=d=>BLOCKS[schedule(d)[0]]||[];
const isAssigned=d=>idsFor(d).length>0;
const escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let page='today',selected=dateNow(),check={},session=null,screen='day',timer=null,remaining=0,restEnds=0,records={};
const app=document.getElementById('app');
function now(){return dateNow()}
function timeFormat(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function clearTimer(){if(timer)clearInterval(timer);timer=null}
function goto(p,d){clearTimer();page=p;screen='day';if(d)selected=d;else if(p==='today')selected=now();render();window.scrollTo(0,0)}
function current(){return selected===now()}
function record(d){return records[d]||null}
function summary(d){const r=record(d);return r?.status==='done'?'Completed':r?.status==='held'?'Stopped · contact staff':r?.status==='started'?'In progress':d<now()?'Past session':d>now()?'Scheduled':'To do'}
function status(d){const [k]=schedule(d);return isAssigned(d)?summary(d):k==='pending'?'Not assigned':k==='review'?'Review':'No Achilles session'}
function card(s){return '<section class="card">'+s+'</section>'}
function dateRow(d){let [k,t]=schedule(d);return '<button class="day" data-date="'+d+'" '+(d===now()?'aria-current="date"':'')+'><span class="datebox">'+fmt(d,{month:'short'}).toUpperCase()+'<b>'+fmt(d,{day:'numeric'})+'</b></span><span class="daytext"><b>'+t+'</b><small>'+(md(d)?md(d)+' · ':'')+status(d)+'</small></span><span class="chevron" aria-hidden="true">›</span></button>'}
function art(a){return '<div class="npc '+a+'" role="img" aria-label="Illustrative exercise setup"><img src="assets/npc.png" alt=""></div>'}
function dose(x){return '<p class="dose"><b>'+x.sets+' × '+x.reps+'</b> · '+x.tempo+'<br>Rest '+timeFormat(x.rest)+' · '+x.intensity+'</p>'}
function howTo(id,label){const x=exercises[id];return '<details class="how"><summary><span class="thumb">'+art(x.art)+'</span><span class="howname"><b>'+label+'</b><small>How to do it</small></span><span class="chevron" aria-hidden="true">›</span></summary>'+art(x.art)+'<p class="instruction">'+x.cue+'</p><p class="small">Use your agreed weight. Effort is how hard it feels, not pain. Never train to failure.</p></details>'}
function planCard(ids){const list=ids.map(id=>exercises[id]),same=list.every(x=>dose(x)===dose(list[0]));
 return card(ids.map((id,i)=>howTo(id,(i+1)+'. '+exercises[id].name)+(same?'':dose(exercises[id]))).join('')+(same?(ids.length>1?'<div class="eyebrow">'+(ids.length===2?'Both exercises':'All exercises')+'</div>':'')+dose(list[0]):''))}
function dayView(){const d=selected,[k,t,n]=schedule(d),r=record(d);let s='';
 const back=current()?'':'<button class="subtle-link" data-nav="today">‹ Back to today</button>';
 if(!dates.includes(d))return card(back+'<h2>No scheduled programme</h2><p>Ask staff for your next programme dates.</p>');
 s+=card(back+'<div class="row"><span class="eyebrow">'+fmt(d,{weekday:'long',day:'numeric',month:'long'})+(md(d)?' · '+md(d):'')+'</span><span class="badge '+(r?.status==='done'?'good':isAssigned(d)?'':'neutral')+'">'+(isAssigned(d)&&d>now()?'Preview':status(d))+'</span></div><h2>'+t+'</h2>'+(isAssigned(d)?'<p class="rule">Stop and contact staff if pain goes above '+PAIN_CEILING+'/10 or symptoms worsen.</p>'+(k==='team'?'<p class="small">'+n+'</p>':''):'<p>'+n+'</p>')+ (isAssigned(d)&&current()&&!r?'<button class="primary" data-action="check">Start check-in</button>':isAssigned(d)&&current()&&r?.status==='started'?'<button class="primary" data-action="resume">Continue session</button>':isAssigned(d)&&r?.status==='done'?'<div class="success">Session completed in this open page. Let staff know your response.</div>'+undoButton():r?.status==='held'?'<div class="stop"><b>Session paused</b><p>Do not continue your individual loading. Contact staff.</p></div>':''));
 if(isAssigned(d))s+=planCard(idsFor(d));
 else if(current()){
 const upcoming=dates.filter(x=>x>d&&isAssigned(x));if(upcoming.length)s+=card('<h3>Next planned Achilles sessions</h3><div class="schedule">'+upcoming.slice(0,3).map(dateRow).join('')+'</div>');
 }
 s+=homeCard(d);
 return s;
}
function calendar(){const month=(name,m)=>card('<h2>'+name+'</h2><div class="schedule">'+dates.filter(d=>d.startsWith(m)).map(dateRow).join('')+'</div>');return month('December','2026-12')+month('January','2027-01')}
function numberOptions(key,active){return '<div class="options">'+Array.from({length:11},(_,n)=>'<button data-score="'+key+'" data-value="'+n+'" aria-pressed="'+(active===n)+'">'+n+'</button>').join('')+'</div><div class="endpoints"><span>No pain</span><span>Worst pain</span></div>'}
function radio(name,label,options,val){return '<fieldset><legend>'+label+'</legend>'+options.map(([v,t])=>'<label class="choice"><input type="radio" name="'+name+'" value="'+v+'" '+(val===v?'checked':'')+'> '+t+'</label>').join('')+'</fieldset>'}
function checkView(){let older=dates.some(d=>d<selected&&isAssigned(d));return card('<button class="subtle-link" data-action="back">Cancel</button><h2>Achilles check-in</h2><p class="muted">Answer before starting your assigned session. This is a self-check, not medical clearance.</p><fieldset><legend>Current pain (0–10)</legend>'+numberOptions('pain',check.pain)+'</fieldset>'+radio('change','Compared with your usual symptoms?', [['same','Same or better'],['worse','Worse'],['unsure','Not sure']],check.change)+(older?radio('recovery','After your last calf session, were symptoms back to usual by the next morning?',[['yes','Yes'],['no','No'],['unsure','Not sure'],['missed','I missed that session']],check.recovery):'')+radio('red','Any sudden severe pain, a pop, or new loss of push-off strength?',[['no','No'],['yes','Yes']],check.red)+'<button class="primary" data-action="check-submit" '+((Number.isInteger(check.pain)&&check.change&&check.red&&(!older||check.recovery))?'':'disabled')+'>Continue</button><p class="small">Answers are not saved or sent to staff.</p>')}
function evaluate(d,c){const older=dates.some(x=>x<d&&isAssigned(x));if(!isAssigned(d)||!Number.isInteger(c.pain)||c.pain<0||c.pain>10||!c.change||!c.red||(older&&!c.recovery))return 'incomplete';if(c.red==='yes')return 'urgent';if(c.pain>PAIN_CEILING||c.change!=='same'||(older&&!['yes','missed'].includes(c.recovery)))return 'hold';return 'go'}
function showHold(urgent=false){clearTimer();records[selected]={...(records[selected]||{}),status:'held'};screen=urgent?'urgent':'held';render()}
function holdView(urgent){return card('<h2>'+(urgent?'Stop and seek prompt assessment':'Pause your Achilles programme')+'</h2><div class="stop"><b>'+(urgent?'Do not continue loading':'Contact your practitioner')+'</b><p>'+(urgent?'New sudden severe pain, a pop or loss of push-off strength needs prompt medical assessment.':'Your reported symptoms are outside the agreed response or uncertain. Ask staff before loading. Do not switch to another session yourself.')+'</p></div><p class="small">The app has not notified staff. Contact them directly.</p><button class="secondary" data-nav="today">Back to today</button>')}
function startSession(){let all=idsFor(selected);session={date:selected,ids:all,step:0,sets:[],weight:'',reps:String(exercises[all[0]].reps),pain:null};clearTimer();restEnds=0;remaining=0;records[selected]={status:'started',sets:[]};screen='workout';render();window.scrollTo(0,0)}
function workout(){if(!session||session.date!==selected||!current())return dayView();const id=session.ids[session.step],x=exercises[id];const completed=session.sets.filter(s=>s.id===id).length;const total=session.ids.reduce((s,k)=>s+exercises[k].sets,0);let progress=session.sets.length/total*100;
 const head='<div class="row"><span class="eyebrow">Exercise '+(session.step+1)+' of '+session.ids.length+'</span><span class="small">'+session.sets.length+' / '+total+' sets</span></div><div class="progress-track"><i style="width:'+progress+'%"></i></div>';
 const stop='<button class="subtle-link stoplink" data-action="stop">Stop session / contact staff</button>';
 if(remaining>0)return card(head+'<h2>Rest</h2><p class="timer big" id="countdown">'+timeFormat(remaining)+'</p><p class="muted">Next: '+x.name+', set '+(completed+1)+' of '+x.sets+'</p><button class="secondary" data-action="skip">Skip rest</button>'+undoButton()+stop);
 return card(head+howTo(id,x.name)+'<h2>Set '+(completed+1)+' of '+x.sets+' · '+x.reps+' reps</h2><p class="muted">'+x.tempo+' · '+x.intensity+'</p><label class="field">Weight (kg)<input id="weight" type="number" min="0" max="500" step=".1" inputmode="decimal" placeholder="0 = bodyweight" value="'+escape(session.weight)+'"></label><details class="fewer"'+(session.reps!==String(x.reps)?' open':'')+'><summary>Did fewer reps?</summary><label class="field">Reps done<input id="reps" type="number" min="0" max="'+x.reps+'" inputmode="numeric" value="'+escape(session.reps)+'"></label></details><fieldset><legend>Pain in that set? Stop above '+PAIN_CEILING+'</legend>'+numberOptions('setpain',session.pain)+'</fieldset>'+(session.pain>PAIN_CEILING?'<div class="stop" role="alert"><b>Pain '+session.pain+'/10 is above your '+PAIN_CEILING+'/10 limit</b><p>Stop loading and contact staff.</p><button class="primary" data-action="stop">Stop session</button><button class="secondary" data-action="pain-clear">I tapped the wrong number</button></div>':'')+'<button class="primary" data-action="log" '+(session.pain===null||session.pain>PAIN_CEILING||session.weight===''?'disabled':'')+'>Done</button>'+undoButton()+stop)}
function canUndo(){return !!session&&session.date===selected&&current()&&session.sets.length>0&&['started','done'].includes(record(selected)?.status)}
function undoButton(){return canUndo()?'<button class="secondary" data-action="undo">Correct last set</button>':''}
function undoSet(){if(!canUndo())return;const last=session.sets.pop();session.step=session.ids.indexOf(last.id);session.weight=String(last.weight);session.reps=String(last.reps);session.pain=null;records[selected]={status:'started',sets:[...session.sets]};clearTimer();restEnds=0;remaining=0;screen='workout';render()}
function progressView(){const rows=Object.entries(records);return card('<h2>Session progress</h2><p class="muted">Progress exists only while this page remains open. Nothing is stored or sent to staff.</p>'+(rows.length?rows.map(([d,r])=>'<div class="divider"></div><div class="row"><b>'+fmt(d,{day:'numeric',month:'short'})+'</b><span class="badge '+(r.status==='done'?'good':'neutral')+'">'+status(d)+'</span></div><p class="small">'+(r.sets?.length||0)+' sets recorded in this page</p>').join(''):'<p>No sets recorded in this open page.</p>'))}
function completion(){const r=records[selected];return card('<div class="success"><h2>Session complete</h2><p>All sets recorded in this page.'+(r.sets.some(x=>x.reps<exercises[x.id].reps)?' Some had fewer reps than planned, so tell staff.':'')+'</p></div><div class="divider"></div>'+session.ids.map(id=>'<h3>'+exercises[id].name+'</h3>'+r.sets.filter(x=>x.id===id).map((x,i)=>'<div class="spec"><span>Set '+(i+1)+'</span><b>'+escape(x.weight)+' kg · '+x.reps+(x.reps<exercises[id].reps?' of '+exercises[id].reps:'')+' reps</b></div>').join('')).join('<div class="divider"></div>')+'<p class="muted">Check how your Achilles responds the following morning. Report any worsening to staff.</p><button class="primary" data-nav="today">Back to today</button>'+undoButton()+'<p class="small">Nothing has been sent to staff. Share a session summary with staff using your agreed communication channel, if requested. Your entries disappear if you reload or close this page.</p>')}
function render(){document.getElementById('headerDate').textContent=fmt(now(),{day:'numeric',month:'short'});document.querySelectorAll('.bottom button').forEach(b=>b.setAttribute('aria-current',page===b.dataset.nav&&(page!=='today'||current())?'page':'false'));let s=page==='calendar'?calendar():page==='progress'?progressView():screen==='check'?checkView():screen==='held'||screen==='urgent'?holdView(screen==='urgent'):screen==='workout'?workout():screen==='complete'?completion():dayView();app.innerHTML=s+'<p class="foot">For the intended player only. Nothing is saved or sent: message staff after your session.</p>'}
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
document.addEventListener('change',e=>{if(screen==='check'&&e.target.type==='radio'){check[e.target.name]=e.target.value;render()}});
document.addEventListener('input',e=>{if(screen==='workout'&&session){if(e.target.id==='weight')session.weight=e.target.value;if(e.target.id==='reps')session.reps=e.target.value;let log=document.querySelector('[data-action="log"]');if(log)log.disabled=remaining>0||session.pain===null||session.pain>PAIN_CEILING||session.weight===''}});
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.nav){goto(b.dataset.nav);return}if(b.dataset.date&&dates.includes(b.dataset.date)){goto('today',b.dataset.date);return}
 const a=b.dataset.action;if(b.dataset.score==='pain'&&screen==='check'){check.pain=Number(b.dataset.value);render();return}
 if(b.dataset.score==='setpain'&&screen==='workout'&&session){session.pain=Number(b.dataset.value);render();return}
 if(a==='check'&&current()&&isAssigned(selected)&&!record(selected)){check={};screen='check';render();window.scrollTo(0,0)}
 else if(a==='back'){screen='day';render()}
 else if(a==='check-submit'&&current()){const result=evaluate(selected,check);if(result==='urgent')showHold(true);else if(result==='hold')showHold();else if(result==='go')startSession()}
 else if(a==='resume'&&current()&&session&&session.date===selected&&record(selected)?.status==='started'){screen='workout';runTimer();render()}
 else if(a==='log')logSet();else if(a==='skip'){clearTimer();restEnds=0;remaining=0;render()}else if(a==='undo')undoSet();else if(a==='pain-clear'&&session){session.pain=null;render()}else if(a==='stop')showHold()
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&screen==='workout'&&page==='today'&&remaining>0)tick()});
if(typeof module!=='undefined')module.exports={schedule,idsFor,evaluate,exercises};
render();
