'use strict';
(function(){
const PAIN_CEILING=5;
const ACTIVE_STAGE=2;
const STAGE_NAMES=Object.freeze(["Pain relief & isometrics","Heavy slow resistance","Energy storage & plyometrics","Return to sport & range"]);
const start='2026-12-21', end='2027-01-31', clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}),dateNow=()=>clock.format(new Date());
const offset=(d,n)=>{let x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
// Building a formatter is slow; the calendar needs dozens of dates, so each kind is built once.
const formats={};
const fmt=(d,o)=>(formats[JSON.stringify(o)]??=new Intl.DateTimeFormat('en-GB',{...o,timeZone:'UTC'})).format(new Date(d+'T12:00:00Z'));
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
day('rest','Rest','No individual Achilles work today.','2026-12-21','2026-12-23','2026-12-25','2026-12-27','2026-12-30','2027-01-06','2027-01-15','2027-01-18','2027-01-25','2027-01-26');
day('rest','Recovery and review','No individual Achilles work. Staff will review how you are.','2027-01-01');
day('hsr','Calf strength','Standing and seated calf raises.','2026-12-22','2026-12-24','2026-12-26');
day('hsr12','Calf strength','Standing and seated calf raises.','2027-01-07','2027-01-11');
day('hsr10','Calf strength','Standing and seated calf raises.','2027-01-19','2027-01-21');
day('hsr8','Calf strength','Standing and seated calf raises.','2027-01-27');
day('team','Home training 1 + calf raises','Your own calf raises replace the team calf raises today.','2026-12-28');
day('run','Winter running 1','No individual calf work today.','2026-12-29');
day('run','Winter running 2','No individual calf work today.','2026-12-31');
day('club','Team day','No individual calf work. Follow staff instructions.','2027-01-02','2027-01-03','2027-01-04','2027-01-08','2027-01-09','2027-01-12','2027-01-13','2027-01-16','2027-01-20','2027-01-22','2027-01-23','2027-01-28','2027-01-29');
day('match','Match day','No individual calf work.','2027-01-05','2027-01-10','2027-01-14','2027-01-17','2027-01-24','2027-01-30');
// The public link integrates the existing club plan without reproducing
// separate staff-issued team exercise doses or unapproved changes.
const home={
 '2026-12-28':[['Team winter programme','Complete your separate club-issued home session as agreed.'],['Team calf raises','Skip: your individual calf raises replace the team calf raises. Do them once only.']],
 '2026-12-29':[['Team winter programme','Follow the club-issued session as agreed with staff. No extra individual Achilles loading.']],
 '2026-12-31':[['Team winter programme','Follow the club-issued session as agreed with staff. No extra individual Achilles loading.']]
};
// Proposed later sessions remain visible to staff in this data model, never executable
// by the player until the clinician explicitly approves their date and prescription.
const APPROVED_DATES=Object.freeze(['2026-12-22','2026-12-24','2026-12-26','2026-12-28']);
// Approved sessions that stay locked until staff clear the player.
// To clear one, add its date to CLEARED_DATES. Every personal link shares this plan.
const CLEARANCE_DATES=Object.freeze(['2026-12-28']);
const CLEARED_DATES=Object.freeze([]);
const needsClearance=(d,cleared=CLEARED_DATES)=>CLEARANCE_DATES.includes(d)&&!cleared.includes(d);
// Only an urgent answer (sudden severe pain, a pop, loss of push-off) locks later sessions on that phone.
// After any other stop the next check-in decides: practitioner decision, 23 December 2026.
// To release one, add that session's ID here (Session ID column in the private sheet).
// IDs are random, so a release affects only that player's session.
const RELEASED_HOLDS=Object.freeze([]);
const isHold=r=>r?.status==='held'&&!!r.urgent;
const stoppedEarly=r=>!!r&&!r.urgent&&(r.status==='held'||r.stopPain>PAIN_CEILING);
// holds: {sessionId:{date,urgent}}. Returns the earliest unreleased one up to and including date d.
function holdBefore(d,holds,released=RELEASED_HOLDS){
 return Object.entries(holds||{}).filter(([id,h])=>h.date<=d&&!released.includes(id)).map(([id,h])=>({id,...h})).sort((a,b)=>a.date<b.date?-1:1)[0]||null;
}
const proposedSchedule=d=>plan[d]||['pending','Awaiting schedule','Staff will confirm your next dates. No additional Achilles session is assigned.'];
const proposedIdsFor=d=>BLOCKS[proposedSchedule(d)[0]]||[];
const schedule=d=>proposedIdsFor(d).length&&!APPROVED_DATES.includes(d)
 ?['review','Staff review','Your next individual calf session needs staff confirmation. No individual loading is assigned today.']
 :proposedSchedule(d);
const exercises={
 standing:{name:'Standing calf raise',sets:3,reps:15,intensity:'Effort 7–8/10',tempo:'3 sec up · 3 sec down',rest:150,art:'standing',mediaId:'calf-standing-floor',cue:'Stand on a flat floor. Rise smoothly, as high as staff have agreed. Lower your heels to the floor, no lower.'},
 seated:{name:'Seated calf raise',sets:3,reps:15,intensity:'Effort 7–8/10',tempo:'3 sec up · 3 sec down',rest:150,art:'seated',mediaId:'calf-seated-floor',cue:'Feet on a flat support, knees bent. Raise your heels smoothly. Lower them level with your toes, no lower.'},
 squad:{name:'DB calf raises',sets:3,reps:6,intensity:'70% · club-agreed load',tempo:'3 sec down · 1 sec up',rest:90,art:'standing',mediaId:'calf-standing-floor',cue:'Complete the club calf raises once only, on a flat surface. Use the load and range agreed by staff.'}
};
const BLOCKS={hsr:['standing','seated'],hsr12:['standing12','seated12'],hsr10:['standing10','seated10'],hsr8:['standing8','seated8'],team:['standing','seated']};
for(const [n,sets,reps] of [['12',3,12],['10',3,10],['8',4,8]])for(const k of ['standing','seated'])exercises[k+n]={...exercises[k],sets,reps};
const idsFor=d=>APPROVED_DATES.includes(d)?proposedIdsFor(d):[];
const isAssigned=d=>idsFor(d).length>0;
// Deterministic clinical decision, with a specific player-facing reason.
function assess(d,c){
 const older=dates.some(x=>x<d&&isAssigned(x));
 if(!isAssigned(d))return {decision:'incomplete',reason:'unassigned'};
 if(needsClearance(d))return {decision:'incomplete',reason:'needs-clearance'};
 if(c.red==='yes')return {decision:'urgent',reason:'urgent-symptoms'};
 if(!Number.isInteger(c.pain)||c.pain<0||c.pain>10||
 !['same','worse','unsure','walking-pain'].includes(c.change)||c.red!=='no'||
 (older&&!['yes','no','unsure','missed'].includes(c.recovery)))return {decision:'incomplete',reason:'missing-inputs'};
 if(c.pain>PAIN_CEILING)return {decision:'hold',reason:'pain-ceiling'};
 if(c.change==='walking-pain')return {decision:'hold',reason:'walking-pain'};
 if(c.change!=='same')return {decision:'hold',reason:'symptom-change'};
 if(older&&!['yes','missed'].includes(c.recovery))return {decision:'hold',reason:'recovery'};
 return {decision:'go',reason:'within-agreed-response'};
}
function evaluate(d,c){return assess(d,c).decision;}

for(const x of Object.values(exercises))Object.freeze(x);
for(const value of Object.values(plan))Object.freeze(value);
for(const value of Object.values(BLOCKS))Object.freeze(value);
const api=Object.freeze({PAIN_CEILING,ACTIVE_STAGE,STAGE_NAMES,start,end,dateNow,dates:Object.freeze(dates),fmt,md,home:Object.freeze(home),
schedule,proposedSchedule,proposedIdsFor,exercises:Object.freeze(exercises),idsFor,isAssigned,needsClearance,isHold,stoppedEarly,holdBefore,assess,evaluate,APPROVED_DATES,MATCHES:Object.freeze(MATCHES)});
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else globalThis.Programme=api;
})();
