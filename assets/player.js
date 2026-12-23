'use strict';
// No storage, identifiers, analytics, network requests or automatic staff notifications.
// Patient-entered responses only exist in the open page's memory.
const {PAIN_CEILING,ACTIVE_STAGE,STAGE_NAMES,dateNow,dates,fmt,md,home,schedule,exercises,idsFor,isAssigned,needsClearance,isHold,stoppedEarly,holdBefore,assess,evaluate}=globalThis.Programme;
function homeCard(d){return home[d]?card('<h3>Team home session</h3>'+home[d].map(([a,b])=>'<div class="item"><b>'+a+'</b><span>'+b+'</span></div>').join('')+(home[d].some(([a])=>a==='Hex bar squat')?'<p class="small">Tempo for strength: 3 sec down, 1 sec up. Rest 90 sec.</p>':'')):''}
const escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let page='today',selected=dateNow(),check={},session=null,screen='day',checkStep=0,timer=null,remaining=0,restEnds=0,records={};
const app=document.getElementById('app');
// Only this area scrolls; the bottom bar sits outside it.
function toTop(){const s=document.getElementById('scroller');if(s)s.scrollTop=0}
function now(){return dateNow()}
let shownDay=now();
function newDay(){if(now()===shownDay)return false;resetSlide();shownDay=now();clearTimer();page='today';screen='day';selected=shownDay;check={};render();toTop();return true}
globalThis.canAutoUpdate=()=>!slide&&!swipe?.on&&screen==='day'&&records[now()]?.status!=='started';
// The day is kept on this phone, so a finished or stopped session stays closed and an unfinished one resumes.
function owner(){try{return JSON.parse(globalThis.localStorage.getItem('pp-key'))||''}catch{return ''}}
const OWNER=owner();
// Locks are kept apart from the day's records, for the whole phone: a second tab or a new link can't erase them.
function storedHolds(){try{return JSON.parse(globalThis.localStorage.getItem('pp-holds'))||{}}catch{return {}}}
function holds(){const all=storedHolds();for(const [d,r] of Object.entries(records))if(isHold(r))all[r.id||d]={date:d};return all}
function persist(){try{globalThis.localStorage.setItem('pp-holds',JSON.stringify(holds()))}catch{}try{globalThis.localStorage.setItem('pp-day',JSON.stringify({owner:OWNER,records,session,restEnds}))}catch{}}
function restore(){try{const s=JSON.parse(globalThis.localStorage.getItem('pp-day'));if(s&&s.owner===OWNER){records=s.records||{};session=s.session||null;restEnds=s.restEnds||0}}catch{}}
function tickCard(){const r=records[selected],next=dates.find(x=>x>selected&&isAssigned(x));return card('<div class="done-day"><span class="tick" aria-hidden="true"><svg viewBox="0 0 52 52"><path d="M14 27l8 8 16-18" pathLength="1"/></svg></span><h2>All done for today</h2><p>'+r.sets.length+' sets completed.</p><p class="muted">Tomorrow morning, check your heel. Worse pain or stiffness? Message Alfie on WhatsApp before further loading.</p>'+(next?'<p class="small">Next session: '+fmt(next,{weekday:'long',day:'numeric',month:'long'})+'</p>':'')+'</div>'+undoButton())}
function timeFormat(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function clearTimer(){if(timer)clearInterval(timer);timer=null}
function goto(p,d){clearTimer();page=p;screen='day';if(d)selected=d;else if(p==='today')selected=now();if(p==='today'&&selected===now()&&session?.date===selected&&session.pain>PAIN_CEILING&&record(selected)?.status==='started')screen='workout';render();toTop()}
function current(){return selected===now()}
function record(d){return records[d]||null}
// The stopped session that is keeping this date locked, if any. Past days are history, not locked.
function activeHold(d){return d>=now()?holdBefore(d,holds()):null}
function lockedBy(d){return isAssigned(d)?activeHold(d):null}
function blocked(d){return needsClearance(d)||!!lockedBy(d)}
function lockNotice(d){const h=activeHold(d);return '<div class="stop"><b>Get your heel assessed first</b><p>On '+fmt(h.date,{day:'numeric',month:'long'})+' you reported sudden severe pain, a pop or loss of push-off. Seek prompt medical assessment and message Alfie on WhatsApp. Sessions open again once staff clear you. Already cleared? Connect to the internet and reopen the app.</p></div>'}
// After an ordinary early stop the next session stays open; its check-in decides.
// An urgent stop that staff have not released yet.
function openUrgent(d){const r=record(d);return isHold(r)&&!!holdBefore(d,{[r.id||d]:{date:d}})}
// Something can happen mid-session, after the check-in: the stop screens offer the same urgent answer.
function urgentButton(){return '<button class="secondary" data-action="urgent">I felt a pop, sudden severe pain or lost push-off</button>'}
function confirmUrgent(){return !globalThis.confirm||globalThis.confirm('Sudden severe pain, a pop or loss of push-off? Tap OK only if yes. Your sessions then stay closed until staff clear you.')}
function earlyStopNote(d){const last=Object.keys(records).filter(x=>x<d).sort().pop();return last&&stoppedEarly(records[last])?'<p class="note">You stopped early last time. Today\'s check-in will decide if you train.</p>':''}
function summary(d){const r=record(d);return r?.status==='done'?'Completed':r?.status==='held'?(d<now()&&!openUrgent(d)?'Stopped early':'Stopped · message Alfie'):r?.status==='started'?(d===now()?'In progress':stoppedEarly(r)?'Stopped early':'Not finished'):d<now()?'Past session':lockedBy(d)?'Locked':needsClearance(d)?'Needs staff clearance':d>now()?'Scheduled':'To do'}
function status(d){const [k]=schedule(d);return isAssigned(d)?summary(d):k==='pending'?'Not assigned':k==='review'?'Review':'No Achilles session'}
function card(s){return '<section class="card">'+s+'</section>'}
function dateRow(d){let [k,t]=schedule(d);const quiet=!isAssigned(d)&&k!=='review';return '<button class="day'+(quiet?' quiet':'')+'" data-date="'+d+'" '+(d===now()?'aria-current="date"':'')+'><span class="datebox">'+fmt(d,{month:'short'}).toUpperCase()+'<b>'+fmt(d,{day:'numeric'})+'</b></span><span class="daytext"><b>'+t+'</b>'+(quiet?(md(d)?'<small>'+md(d)+'</small>':''):'<small>'+status(d)+'</small>')+'</span><span class="chevron" aria-hidden="true">›</span></button>'}
function art(a){return '<div class="npc '+a+'" role="img" aria-label="Illustrative exercise setup"><img src="assets/npc.webp" alt=""></div>'}
function dose(x){return '<p class="dose"><b>'+x.sets+' × '+x.reps+'</b> · '+x.tempo+'<br>Rest '+timeFormat(x.rest)+' · '+x.intensity+'</p>'}
function howTo(id,label){const x=exercises[id],fallback=art(x.art),media=globalThis.ExerciseMedia?.renderApproved(x.mediaId,fallback)||fallback;return '<details class="how"><summary><span class="thumb">'+art(x.art)+'</span><span class="howname"><b>'+label+'</b><small>How to do it</small></span><span class="chevron" aria-hidden="true">›</span></summary>'+media+'<p class="instruction">'+x.cue+'</p><p class="small">Use your agreed weight. Effort is how hard it feels, not pain. Never train to failure.</p></details>'}
function planCard(ids){const list=ids.map(id=>exercises[id]),same=list.every(x=>dose(x)===dose(list[0]));
 return card(ids.map((id,i)=>howTo(id,(i+1)+'. '+exercises[id].name)+(same?'':dose(exercises[id]))).join('')+(same?(ids.length>1?'<div class="eyebrow">'+(ids.length===2?'Both exercises':'All exercises')+'</div>':'')+dose(list[0]):''))}
function stageCard(){return card('<details class="stage"><summary><b>Current stage: 3 × 15</b><span class="chevron" aria-hidden="true">›</span></summary><p>Before moving on:</p><ul class="rules"><li>Sessions done with pain '+PAIN_CEILING+'/10 or less</li><li>Next-morning pain and stiffness no worse</li><li>Staff approval</li></ul><p class="small">Next stage is locked until staff approve it.</p></details>')}
function dayView(){const d=selected,[k,t,n]=schedule(d),r=record(d);let s='';
 const back=current()?'':'<button class="subtle-link" data-nav="today">‹ Back to today</button>';
 if(!dates.includes(d))return card(back+'<h2>No scheduled programme</h2><p>Message Alfie on WhatsApp for your next programme dates.</p>');
 if(current()&&r?.status==='done')return tickCard();
 s+=card(back+'<div class="row"><span class="eyebrow">'+fmt(d,{weekday:'long',day:'numeric',month:'long'})+'</span>'+(isAssigned(d)&&d>now()?'<span class="badge neutral">Preview</span>':r?'<span class="badge '+(r.status==='done'?'good':'neutral')+'">'+status(d)+'</span>':'')+'</div><h2>'+t+'</h2>'+(isAssigned(d)?(lockedBy(d)&&!r?lockNotice(d):needsClearance(d)&&d>=now()&&!r?'<div class="stop"><b>Staff need to clear you first</b><p>You can\'t start this session until they do.'+(current()?' Message Alfie on WhatsApp. If staff have cleared you, connect to the internet and reopen the app.':'')+'</p></div>':'')+(lockedBy(d)&&!r?'':'<p class="small">'+idsFor(d).length+' exercises · about 25 min</p><ul class="rules"><li>Flat floor. No heel drops or calf stretching.</li><li>Pain '+PAIN_CEILING+'/10 at most.</li><li>Worse pain or symptoms? Stop and message Alfie on WhatsApp.</li></ul>')+(k==='team'?'<p class="small">'+n+'</p>':''):(activeHold(d)?lockNotice(d):'<p>'+n+'</p>'))+ (isAssigned(d)&&current()&&!r&&!blocked(d)?earlyStopNote(d)+'<button class="primary" data-action="check">Start check-in</button>':isAssigned(d)&&current()&&r?.status==='started'?'<button class="primary" data-action="resume">Continue session</button>':isAssigned(d)&&r?.status==='done'?'<div class="success">✓ Session completed.</div>':r?.status==='held'&&d<now()&&!openUrgent(d)?'<p class="note">You stopped this session early.</p>':r?.status==='held'?(r.urgent?'<div class="stop"><b>Stop and seek prompt assessment</b><p>Do not continue loading. Seek prompt medical assessment, then message Alfie on WhatsApp.</p></div>':'<p class="note"><b>Done for today.</b> No more calf loading today. Message Alfie on WhatsApp.</p>'+urgentButton()):''));
 if(isAssigned(d)&&r?.status!=='held'&&!(lockedBy(d)&&!r))s+=planCard(idsFor(d))+stageCard();
 else if(current()){
 const upcoming=dates.filter(x=>x>d&&isAssigned(x));if(upcoming.length)s+=card('<h3>Next Achilles session</h3><div class="schedule">'+upcoming.slice(0,1).map(dateRow).join('')+'</div>');
 }
 if(!activeHold(d))s+=homeCard(d);
 return s;
}
const TAGS={rest:'Rest',hsr:'Calf',team:'Calf',run:'Run',club:'Team',match:'Match',review:'Review'};
function cell(d){const [k,t]=schedule(d),tag=lockedBy(d)?'Locked':needsClearance(d)?'Calf if OK':k==='rest'&&d==='2027-01-01'?'Review':TAGS[k]||'TBC';return '<button class="cell'+(isAssigned(d)?' load':'')+(d<now()?' past':'')+(record(d)?.status==='done'?' done':'')+'" data-date="'+d+'" '+(d===now()?'aria-current="date"':'')+' aria-label="'+fmt(d,{weekday:'long',day:'numeric',month:'long'})+', '+t+(lockedBy(d)?', locked until staff clear you':needsClearance(d)?', needs staff clearance':'')+(record(d)?.status==='done'?', completed':'')+'"><b>'+Number(d.slice(8))+'</b><small>'+(record(d)?.status==='done'?'✓ Done':tag)+'</small></button>'}
function calendar(){const month=(name,m)=>{const list=dates.filter(d=>d.startsWith(m));if(!list.some(d=>d>=now()))return '';const blanks=(new Date(list[0]+'T12:00:00Z').getUTCDay()+6)%7;return card('<h2>'+name+'</h2><div class="grid">'+['M','T','W','T','F','S','S'].map(x=>'<span class="weekday" aria-hidden="true">'+x+'</span>').join('')+'<span></span>'.repeat(blanks)+list.map(cell).join('')+'</div>')};return month('December','2026-12')+month('January','2027-01')}
function numberOptions(key,active){return '<div class="options pain-scale">'+Array.from({length:11},(_,n)=>'<button'+(n>PAIN_CEILING?' class="over"':'')+' data-score="'+key+'" data-value="'+n+'" aria-pressed="'+(active===n)+'">'+n+'</button>').join('')+'</div><div class="endpoints"><span>No pain</span><span>Worst pain</span></div>'}
function radio(name,label,options,val){return '<fieldset><legend>'+label+'</legend>'+options.map(([v,t])=>'<label class="choice"><input type="radio" name="'+name+'" value="'+v+'" '+(val===v?'checked':'')+'> '+t+'</label>').join('')+'</fieldset>'}
function questions(){
 const list=[
  ['red','Any sudden severe pain, a pop, or loss of push-off?',[['no','No'],['yes','Yes']]],
  ['pain','Achilles pain right now?',null],
  ['walk','Does it hurt to walk?',[['no','No'],['yes','Yes']]],
  ['morning','Was your heel pain or stiffness worse than usual this morning?',[['no','No'],['yes','Yes'],['unsure','Not sure']]]
 ];
 // Stored values keep their meaning: recovery "yes" = recovered as usual.
 if(dates.some(d=>d<selected&&isAssigned(d)))list.push(['recovery','Was it worse the morning after your last session?',[['yes','No'],['no','Yes'],['unsure','Not sure'],['missed','I missed that session']]]);
 return list;
}
// Walking pain outranks the morning answer; the hold rules themselves are unchanged.
function symptomChange(c){return c.walk==='yes'?'walking-pain':c.morning==='yes'?'worse':c.morning==='unsure'?'unsure':c.walk==='no'&&c.morning==='no'?'same':undefined}
function checkView(){
 const q=questions(),[key,label,options]=q[checkStep],answered=key==='pain'?Number.isInteger(check.pain):!!check[key];
 const progress='<div class="row"><span class="eyebrow">Achilles check-in</span><span class="small">Question '+(checkStep+1)+' of '+q.length+'</span></div><div class="progress-track"><i style="width:'+((checkStep+1)/q.length*100)+'%"></i></div>';
 const input=key==='pain'?'<fieldset><legend>'+label+'</legend>'+numberOptions('pain',check.pain)+'</fieldset>':radio(key,label,options,check[key]);
 return card(progress+input+'<button class="primary" data-action="check-submit" '+(answered?'':'disabled')+'>'+(checkStep===q.length-1?'Continue to session':'Next')+'</button><button class="subtle-link check-back" data-action="'+(checkStep?'check-prev':'back')+'">'+(checkStep?'Previous question':'Cancel')+'</button><p class="small check-note">Not medical clearance. '+(globalThis.SAVE_URL?'Answers go to your staff.':'Answers are not saved or sent.')+'</p>');
}
function showHold(urgent=false,reason='manual-stop'){clearTimer();records[selected]={...(records[selected]||{}),status:'held',urgent,reason,check:{...(records[selected]?.check||check)},stopPain:screen==='workout'?session?.pain??null:records[selected]?.stopPain??null};screen=urgent?'urgent':'held';render();toTop()}
function holdReason(reason){return ({
 'urgent-symptoms':'Your answers indicate sudden severe pain, a pop or new loss of push-off strength.',
 'pain-ceiling':'Your reported pain exceeds your agreed '+PAIN_CEILING+'/10 limit.',
 'walking-pain':'Walking is painful today.',
 'symptom-change':'Your symptoms are worse than usual or you are unsure about the change.',
 'recovery':'Your symptoms did not return to usual by the next morning, or recovery is unclear.',
 'manual-stop':'You have stopped this session.'
 })[reason]||'Your reported symptoms are outside the agreed response or uncertain.'}
function holdView(urgent){return card('<h2>'+(urgent?'Stop and seek prompt assessment':'That\'s it for today')+'</h2><div class="'+(urgent?'stop':'note')+'"><b>'+(urgent?'Do not continue loading':'Message Alfie on WhatsApp')+'</b><p>'+(urgent?'New sudden severe pain, a pop or loss of push-off strength needs prompt medical assessment. Then message Alfie on WhatsApp.':holdReason(record(selected)?.reason)+' No more loading today. Your next check-in will decide the next session.')+'</p></div><p class="small">The app has not messaged Alfie for you.</p>'+(urgent?'':urgentButton())+'<button class="secondary" data-nav="today">Back to today</button>')}
function startSession(){if(blocked(selected))return;let all=idsFor(selected);session={date:selected,ids:all,step:0,sets:[],weight:'',reps:String(exercises[all[0]].reps),pain:null};clearTimer();restEnds=0;remaining=0;records[selected]={status:'started',sets:[],check:{...check}};screen='workout';render();toTop()}
// Shows what was used in the last completed session. It never suggests a heavier one.
function lastUsed(id){const d=Object.keys(records).filter(d=>d<selected&&records[d].status==='done'&&records[d].sets?.some(s=>s.id===id)).sort().pop();if(!d)return '';return '<p class="small">Last time ('+fmt(d,{day:'numeric',month:'short'})+'): '+escape([...new Set(records[d].sets.filter(s=>s.id===id).map(s=>s.weight))].join(', '))+' kg</p>'}
// One stray tap must not end the day. Pain over the ceiling stops without asking.
function confirmStop(){return session?.pain>PAIN_CEILING||!globalThis.confirm||globalThis.confirm('Stop today\'s session? You can\'t restart it.')}
function workout(){if(!session||session.date!==selected||!current())return dayView();const id=session.ids[session.step],x=exercises[id];const completed=session.sets.filter(s=>s.id===id).length;const total=session.ids.reduce((s,k)=>s+exercises[k].sets,0);let progress=session.sets.length/total*100;
 const head='<button class="subtle-link leave" data-nav="today" aria-label="Back to today. Your session is kept.">‹ Today</button><div class="row"><span class="eyebrow">Exercise '+(session.step+1)+' of '+session.ids.length+'</span><span class="small">'+session.sets.length+' / '+total+' sets</span></div><div class="progress-track"><i style="width:'+progress+'%"></i></div>';
 const stop='<button class="subtle-link stoplink" data-action="stop">Stop session</button>';
 if(session.pain>PAIN_CEILING)return card('<h2>Pause your Achilles programme</h2><div class="stop" role="alert"><b>Pain '+session.pain+'/10 is above your '+PAIN_CEILING+'/10 limit</b><p>Stop loading and message Alfie on WhatsApp. The app does not do this for you.</p></div><button class="primary" data-action="stop">Stop session</button>'+urgentButton()+'<button class="secondary" data-action="pain-clear">I tapped the wrong number</button>');
 if(remaining>0)return card(head+'<div class="rest-state"><h2>Rest</h2><p class="timer big" id="countdown">'+timeFormat(remaining)+'</p><p class="muted">Next: '+x.name+', set '+(completed+1)+' of '+x.sets+'</p><button class="secondary" data-action="skip-rest">I\'m ready, start next set</button></div>'+undoButton()+stop);
 const steps='<div class="set-strip" style="--sets:'+x.sets+'">'+Array.from({length:x.sets},(_,i)=>'<span class="'+(i<completed?'set-done':i===completed?'set-active':'')+'" '+(i===completed?'aria-current="step"':'')+'>'+(i<completed?'✓ ': '')+'Set '+(i+1)+'</span>').join('')+'</div>';
 const metrics='<p class="dose"><b>'+x.reps+' reps</b> · effort '+x.intensity.replace('Effort ','')+'<br>'+x.tempo+' · rest '+timeFormat(x.rest)+'</p>';
 const range=x.art==='seated'?'Heels level with toes, no lower.':'Heels to floor level, no lower.';
 const guide='<p class="range-cue">'+range+'</p>'+howTo(id,'Technique');
 return card(head+'<h2 class="exercise-title">'+x.name+'</h2>'+steps+metrics+guide+'<div class="logging"><label class="field">Weight (kg)<input id="weight" type="number" min="0" max="500" step=".1" inputmode="decimal" placeholder="0 = bodyweight" value="'+escape(session.weight)+'"></label>'+lastUsed(id)+'<details class="fewer"'+(session.reps!==String(x.reps)?' open':'')+'><summary>Did fewer than '+x.reps+' reps?</summary><label class="field">Reps done<input id="reps" type="number" min="0" max="'+x.reps+'" inputmode="numeric" value="'+escape(session.reps)+'"></label></details><fieldset><legend>Pain this set · '+PAIN_CEILING+' max</legend>'+numberOptions('setpain',session.pain)+'</fieldset><div class="dock"><button class="primary" data-action="log" '+(session.pain===null||session.pain>PAIN_CEILING||session.weight===''?'disabled':'')+'>Complete set '+(completed+1)+'</button></div></div>'+undoButton()+stop);
}
function canUndo(){return !!session&&session.date===selected&&current()&&session.sets.length>0&&['started','done'].includes(record(selected)?.status)}
function undoButton(){return canUndo()?'<button class="secondary" data-action="undo">Correct last set</button>':''}
function undoSet(){if(!canUndo())return;const last=session.sets.pop();session.step=session.ids.indexOf(last.id);session.weight=String(last.weight);session.reps=String(last.reps);session.pain=null;records[selected]={...records[selected],status:'started',sets:[...session.sets]};clearTimer();restEnds=0;remaining=0;screen='workout';render()}
function progressView(){const rows=Object.entries(records);return card('<h2>Session progress</h2><p class="muted">'+(globalThis.SAVE_URL?'Kept on this phone. Sessions also go to staff.':'Kept on this phone only.')+'</p>'+(rows.length?rows.map(([d,r])=>'<div class="divider"></div><div class="row"><b>'+fmt(d,{day:'numeric',month:'short'})+'</b><span class="badge '+(r.status==='done'?'good':'neutral')+'">'+status(d)+'</span></div><p class="small">'+(r.sets?.length||0)+' sets done</p>').join(''):'<p>No sets yet.</p>'))}
function completion(){const r=records[selected];return card('<div class="done-day"><span class="tick" aria-hidden="true"><svg viewBox="0 0 52 52"><path d="M14 27l8 8 16-18" pathLength="1"/></svg></span></div><div class="success"><h2>Session complete</h2><p>All sets done.'+(r.sets.some(x=>x.reps<exercises[x.id].reps)?' Some had fewer reps than planned, so message Alfie on WhatsApp.':'')+'</p></div><div class="divider"></div>'+session.ids.map(id=>'<h3>'+exercises[id].name+'</h3>'+r.sets.filter(x=>x.id===id).map((x,i)=>'<div class="spec"><span>Set '+(i+1)+'</span><b>'+escape(x.weight)+' kg · '+x.reps+(x.reps<exercises[id].reps?' of '+exercises[id].reps:'')+' reps</b></div>').join('')).join('<div class="divider"></div>')+'<p class="muted">Tomorrow morning, check your heel pain and stiffness. If either is worse than usual, message Alfie on WhatsApp before further loading.</p><button class="primary" data-nav="today">Back to today</button>'+undoButton()+'<p class="small">'+(globalThis.SAVE_URL?'Check the save status at the top of the screen.':'Nothing has been sent to staff. Share a session summary with staff using your agreed communication channel, if requested.')+'</p>')}
// The bottom bar gives way to the task during a check-in or session. Never hide it on any other screen.
function inSession(){return page==='today'&&current()&&(screen==='check'||(screen==='workout'&&session?.date===selected))}
function view(){const s=page==='calendar'?calendar():page==='progress'?progressView():screen==='check'?checkView():screen==='held'||screen==='urgent'?holdView(screen==='urgent'):screen==='workout'?workout():screen==='complete'?completion():dayView();return s+((page!=='today'||screen!=='day')?'':'<p class="foot">'+(globalThis.SAVE_URL?'Your answers and sets go to Performance staff. Questions? Message Alfie on WhatsApp.':'Nothing is saved yet. Message Alfie on WhatsApp after your session.')+'</p>');}
// `ready` is the next tab, already built beside this one; reusing it avoids a flash when it arrives.
let ready=null;
function render(){if(records[selected])globalThis.Sync?.save(selected,records[selected]);persist();document.getElementById('headerDate').textContent=fmt(now(),{day:'numeric',month:'short'});document.querySelectorAll('.bottom button').forEach(b=>b.setAttribute('aria-current',page===b.dataset.nav&&(page!=='today'||current())?'page':'false'));const s=view();app.removeAttribute?.('aria-busy');if(ready?.html===s)app.replaceChildren(...ready.el.childNodes);else app.innerHTML=s;document.documentElement?.classList?.toggle('focused-session',page==='today'&&['check','workout','held','urgent','complete'].includes(screen));document.documentElement?.classList?.toggle('in-session',inSession())}
// Tabs slide side by side: the next one is built beside the current one, follows the finger, then settles.
// Swiping is off during a check-in or session, and at the screen edges, which phones use for "back".
const PAGES=['today','calendar','progress'],EDGE=30,scroller=document.getElementById('scroller');
const still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
const canSlide=()=>!!scroller?.appendChild&&!!app.after&&!still();
let swipe=null,slide=null,spring=null;
// Put the page straight at once: a new day, the app going to the background, or a second finger.
function resetSlide(){swipe=null;closeSlide(false);clearTimeout(spring);app.classList?.remove('settling');if(app.style?.transform)app.style.transform=''}
// What a tab will show, without changing anything on screen.
function peek(p){const keep=[page,selected,screen];page=p;screen='day';if(p==='today')selected=now();try{return view()}finally{[page,selected,screen]=keep}}
function place(x){slide.x=x;app.style.transform='translate3d('+x+'px,0,0)';slide.el.style.transform='translate3d('+(x+slide.dir*slide.width)+'px,0,0)'}
function openSlide(to){
 const dir=PAGES.indexOf(to)>PAGES.indexOf(page)?1:-1,el=document.createElement('main'),html=peek(to),width=scroller.clientWidth;
 el.className='next-tab';el.setAttribute('aria-hidden','true');el.innerHTML=html;
 // Line the next tab up with the header as it is now, or with the top of the screen once that has scrolled away.
 const top=scroller.scrollTop,shift=Math.max(0,top-app.offsetTop);
 el.style.top=app.offsetTop+shift+'px';slide={to,dir,el,html,width,x:0,keepTop:Math.min(top,app.offsetTop)};
 app.classList.add('sliding');app.after(el);place(0);
}
function closeSlide(done){
 if(!slide)return;const s=slide;slide=null;clearTimeout(s.timer);
 if(done){ready=s;try{goto(s.to)}finally{ready=null}}
 s.el.remove();app.classList.remove('sliding','settling');app.style.transform='';
 if(done&&s.keepTop>1){app.style.minHeight=scroller.clientHeight+'px';scroller.scrollTop=s.keepTop;scroller.scrollTo({top:0,behavior:'smooth'});setTimeout(()=>{app.style.minHeight=''},450)}
}
function settle(done,speed=0){
 const s=slide,end=done?-s.dir*s.width:0,ms=Math.round(Math.min(280,Math.max(150,Math.abs(end-s.x)/Math.max(speed,1.3))));
 if(done)document.querySelectorAll('.bottom button').forEach(b=>b.setAttribute('aria-current',s.to===b.dataset.nav?'page':'false'));
 void s.el.offsetWidth;
 app.style.setProperty('--ms',ms+'ms');s.el.style.setProperty('--ms',ms+'ms');app.classList.add('settling');s.el.classList.add('settling');
 place(end);s.done=done;s.timer=setTimeout(()=>closeSlide(done),ms+20);
}
function finishSlide(){if(slide?.timer)closeSlide(slide.done)}
// Bottom-bar taps use the same movement as a swipe.
function slideTo(p){finishSlide();resetSlide();if(p===page||!canSlide()||inSession()){goto(p);return}openSlide(p);settle(true)}
function swipeStart(e,width){finishSlide();resetSlide();const t=e.touches[0];swipe=e.touches.length===1&&!inSession()&&!(globalThis.visualViewport?.scale>1.01)&&t.clientX>EDGE&&t.clientX<width-EDGE&&!e.target?.closest?.('input,select,textarea,video,iframe')?{x:t.clientX,y:t.clientY,width,moves:[[t.clientX,Date.now()]]}:null}
function swipeMove(e){
 const s=swipe,t=e.touches[0];if(!s||!t)return;
 if(e.touches.length>1){swipeCancel();return}
 let dx=t.clientX-s.x;const dy=t.clientY-s.y;
 if(!s.on){
  if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
  if(Math.abs(dx)<1.3*Math.abs(dy)){swipe=null;return}
  s.on=true;s.from=dx>0?8:-8;
 }
 if(e.cancelable)e.preventDefault();
 s.moves.push([t.clientX,Date.now()]);if(s.moves.length>6)s.moves.shift();
 dx-=s.from;
 const to=PAGES[PAGES.indexOf(page)+(dx<0?1:-1)];s.to=to;
 if(!canSlide())return;
 if(slide&&slide.to!==to)closeSlide(false);
 // Nothing further that way: give a little, then spring back.
 if(!to){app.style.transform='translate3d('+dx*.2+'px,0,0)';return}
 if(!slide)openSlide(to);place(Math.max(-s.width,Math.min(s.width,dx)));
}
function springBack(){if(!app.style?.transform)return;app.style.setProperty('--ms','180ms');app.classList.add('settling');app.style.transform='translate3d(0,0,0)';clearTimeout(spring);spring=setTimeout(resetSlide,200)}
function swipeCancel(){const s=swipe;swipe=null;if(slide)settle(false);else if(s?.on)springBack()}
function swipeEnd(e){
 const s=swipe,t=e.changedTouches[0];if(!s?.on||!t||inSession()||!s.to){swipeCancel();return}
 swipe=null;const dx=t.clientX-s.x,[x0,t0]=s.moves[0],speed=(t.clientX-x0)/Math.max(1,Date.now()-t0);
 // A short flick or a drag past a third of the screen changes tab; a drag pulled back does not.
 const forward=Math.sign(speed)===Math.sign(dx)||Math.abs(speed)<.1,go=forward&&(Math.abs(dx)>s.width/3||(Math.abs(dx)>30&&Math.abs(speed)>.35));
 if(go&&now()!==shownDay){if(slide)closeSlide(false);newDay();return}
 if(slide)settle(go,Math.abs(speed));else if(go)goto(s.to);
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){finishSlide();resetSlide()}});
if(scroller?.addEventListener){
 scroller.addEventListener('touchstart',e=>swipeStart(e,globalThis.innerWidth),{passive:true});
 scroller.addEventListener('touchmove',swipeMove,{passive:false});
 scroller.addEventListener('touchend',swipeEnd,{passive:true});scroller.addEventListener('touchcancel',swipeCancel,{passive:true});
}
// Rest is measured against the clock: phones pause timers while locked or in the background.
function restLeft(){return Math.max(0,Math.ceil((restEnds-Date.now())/1000))}
function tick(){remaining=restLeft();const el=document.getElementById('countdown');if(el)el.textContent=timeFormat(remaining);if(remaining===0){clearTimer();if(screen==='workout')render()}}
function runTimer(){clearTimer();remaining=restLeft();if(remaining>0)timer=setInterval(tick,250)}
function startRest(seconds){restEnds=Date.now()+seconds*1000;runTimer()}
function logSet(){if(!session||!current()||remaining>0||!Number.isInteger(session.pain)||session.pain>PAIN_CEILING)return;const id=session.ids[session.step],x=exercises[id],kg=Number(session.weight),reps=Number(session.reps);if(session.weight===''||session.reps===''||!Number.isFinite(kg)||kg<0||kg>500||!Number.isInteger(reps)||reps<1||reps>x.reps){alert('Enter the actual weight and repetitions completed.');return}
 session.sets.push({id,weight:kg,reps,pain:session.pain});records[selected].sets=[...session.sets];session.pain=null;
 if(session.sets.filter(s=>s.id===id).length===x.sets){if(session.step+1===session.ids.length){records[selected].status='done';screen='complete';remaining=0;render();toTop();return}session.step++;session.weight='';session.reps=String(exercises[session.ids[session.step]].reps)}
 else session.reps=String(x.reps);
 startRest(x.rest);render();toTop()
}
document.addEventListener('change',e=>{if(screen==='check'&&e.target.type==='radio'){check[e.target.name]=e.target.value;if(e.target.name==='red'&&e.target.value==='yes'){if(!confirmUrgent()){delete check.red;render();return}showHold(true,'urgent-symptoms');return}render();document.querySelector?.('input[name="'+e.target.name+'"][value="'+e.target.value+'"]')?.focus()}});
document.addEventListener('input',e=>{if(screen==='workout'&&session){if(e.target.id==='weight')session.weight=e.target.value;if(e.target.id==='reps')session.reps=e.target.value;let log=document.querySelector('[data-action="log"]');if(log)log.disabled=remaining>0||session.pain===null||session.pain>PAIN_CEILING||session.weight===''}});
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;finishSlide();if(newDay())return;if(b.dataset.nav){slideTo(b.dataset.nav);return}if(b.dataset.date&&dates.includes(b.dataset.date)){goto('today',b.dataset.date);return}
 const a=b.dataset.action;if(b.dataset.score==='pain'&&screen==='check'){check.pain=Number(b.dataset.value);render();document.querySelector?.('[data-score="pain"][data-value="'+b.dataset.value+'"]')?.focus();return}
 if(b.dataset.score==='setpain'&&screen==='workout'&&session){session.pain=Number(b.dataset.value);records[selected].stopPain=session.pain>PAIN_CEILING?session.pain:null;render();if(session.pain>PAIN_CEILING){document.querySelector?.('[data-action="stop"]')?.focus()}else{document.querySelector?.('[data-score="setpain"][data-value="'+b.dataset.value+'"]')?.focus()}return}
 if(a==='check'&&current()&&isAssigned(selected)&&!blocked(selected)&&!record(selected)){check={};checkStep=0;screen='check';render();toTop()}
 else if(a==='urgent'&&current()&&isAssigned(selected)&&['started','held'].includes(record(selected)?.status)&&!record(selected).urgent&&confirmUrgent())showHold(true,'urgent-symptoms')
 else if(a==='back'){screen='day';render()}
 else if(a==='check-prev'&&screen==='check'&&checkStep>0){checkStep--;render();app.focus?.({preventScroll:true});toTop()}
 else if(a==='check-submit'&&current()&&screen==='check'){const q=questions(),key=q[checkStep][0];if(key==='pain'?!Number.isInteger(check.pain):!check[key])return;if(key==='pain'&&check.red==='no'&&check.pain>PAIN_CEILING){showHold(false,'pain-ceiling');return}if(checkStep<q.length-1){checkStep++;render();app.focus?.({preventScroll:true});toTop();return}check.change=symptomChange(check);const result=assess(selected,check);if(result.decision==='urgent')showHold(true,result.reason);else if(result.decision==='hold')showHold(false,result.reason);else if(result.decision==='go')startSession()}
 else if(a==='resume'&&current()&&session&&session.date===selected&&record(selected)?.status==='started'){screen='workout';runTimer();render()}
 else if(a==='skip-rest'&&screen==='workout'){clearTimer();restEnds=0;remaining=0;render()}
 else if(a==='log')logSet();else if(a==='undo')undoSet();else if(a==='pain-clear'&&session){session.pain=null;records[selected].stopPain=null;render()}else if(a==='stop'&&confirmStop())showHold(false,session?.pain>PAIN_CEILING?'pain-ceiling':'manual-stop')
});
globalThis.addEventListener?.('pageshow',newDay);globalThis.addEventListener?.('focus',newDay);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!newDay()&&screen==='workout'&&page==='today'&&remaining>0)tick()});
// A different personal link starts clean.
globalThis.addEventListener?.('hashchange',()=>{if(owner()!==OWNER)globalThis.location.reload()});
if(typeof module!=='undefined')module.exports={schedule,idsFor,evaluate,exercises};
restore();
render();

