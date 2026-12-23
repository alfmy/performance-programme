const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const p=require('../assets/programme.js');
const media=require('../assets/media.js');
const src=fs.readFileSync(require.resolve('../assets/player.js'),'utf8');
function app(today) {
 const root={innerHTML:''},header={textContent:''};
 const sandbox={
  Programme:{...p,dateNow:()=>today},ExerciseMedia:media,
  document:{getElementById:id=>id==='app'?root:header,querySelectorAll:()=>[],addEventListener(){}},
  window:{scrollTo(){}}, console, setInterval,clearInterval
 };
 vm.createContext(sandbox);vm.runInContext(src,sandbox);
 return {root,run:expr=>vm.runInContext(expr,sandbox)};
}
test('today is actionable only on a fixed approved loading date',()=>{
 const day=app('2026-12-24');
 assert.match(day.root.innerHTML,/Start check-in/);
 assert.match(day.root.innerHTML,/3 × 15/);
 day.run("goto('today','2026-12-28')");
 assert.doesNotMatch(day.root.innerHTML,/Start check-in/);
 assert.match(day.root.innerHTML,/Preview/);
 const rest=app('2026-12-25');
 assert.doesNotMatch(rest.root.innerHTML,/Start check-in/);
 const review=app('2027-01-07');
 assert.match(review.root.innerHTML,/staff confirmation/i);
 assert.doesNotMatch(review.root.innerHTML,/Start check-in/);
 assert.doesNotMatch(review.root.innerHTML,/3 × 12/);
});
test('urgent hold remains visible when returning to Today, without exercise dose',()=>{
 const day=app('2026-12-24');
 day.run("showHold(true)");
 assert.match(day.root.innerHTML,/prompt assessment/);
 day.run("goto('today')");
 assert.match(day.root.innerHTML,/prompt assessment/);
 assert.doesNotMatch(day.root.innerHTML,/Start check-in/);
 assert.doesNotMatch(day.root.innerHTML,/3 × 15/);
});
test('during a set an elevated pain score shows only the stop decision or mistaken-input correction',()=>{
 const day=app('2026-12-24');
 day.run("startSession();session.pain=6;render()");
 assert.match(day.root.innerHTML,/Pain 6\/10 is above your 5\/10 limit/);
 assert.match(day.root.innerHTML,/Stop session/);
 assert.doesNotMatch(day.root.innerHTML,/data-action="log"/);
 assert.doesNotMatch(day.root.innerHTML,/Set 1 of 3/);
 day.run("showHold(false,'pain-ceiling')");
 assert.match(day.root.innerHTML,/exceeds your agreed 5\/10 limit/);
});
test('initial skeleton has accessible status and is not retained after rendering',()=>{
 const fs=require('node:fs');
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const css=fs.readFileSync(require.resolve('../assets/player.css'),'utf8');
 assert.match(html,/aria-busy="true"/);
 assert.match(html,/role="status" aria-label="Loading your programme"/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 const day=app('2026-12-21');
 assert.doesNotMatch(day.root.innerHTML,/skeleton/);
 assert.match(day.root.innerHTML,/Rest/);
});

test('player sees static illustrations until a video is explicitly approved',()=>{
 const day=app('2026-12-22');
 assert.match(day.root.innerHTML,/assets\/npc\.png/);
 assert.doesNotMatch(day.root.innerHTML,/Play demonstration|<iframe|youtube/);
});

test('guided check-in reveals one question, urgent symptoms first; full clinical decision unchanged',()=>{
 const day=app('2026-12-24');
 day.run("check={};checkStep=0;screen='check';render()");
 assert.match(day.root.innerHTML,/Question 1 of 5/);
 assert.match(day.root.innerHTML,/sudden severe pain/);
 assert.doesNotMatch(day.root.innerHTML,/Achilles pain right now/);
 day.run("check.red='no';checkStep=1;render()");
 assert.match(day.root.innerHTML,/Achilles pain right now/);
 assert.doesNotMatch(day.root.innerHTML,/How are walking/);
});
test('workout displays current exercise, set, prescription and mandatory rest',()=>{
 const day=app('2026-12-22');
 day.run("startSession()");
 assert.match(day.root.innerHTML,/Standing calf raise/);
 assert.doesNotMatch(day.root.innerHTML,/Seated calf raise/);
 assert.match(day.root.innerHTML,/Complete set 1/);
 assert.match(day.root.innerHTML,/3 sec up · 3 sec down/);
 assert.match(day.root.innerHTML,/2:30/);
 day.run("remaining=150;render()");
 assert.match(day.root.innerHTML,/Next: Standing calf raise, set 1 of 3/);
 assert.doesNotMatch(day.root.innerHTML,/Skip rest|data-action="log"/);
});

test('insertional stage 2 and agreed safety rules are visible before loading',()=>{
 const day=app('2026-12-22');
 assert.match(day.root.innerHTML,/Pain 5\/10 at most/);
 assert.match(day.root.innerHTML,/Flat floor/);
 assert.match(day.root.innerHTML,/No heel drops or calf stretching/);
 assert.match(day.root.innerHTML,/Stop and message Performance on WhatsApp/);
 day.run("goto('today','2026-12-28')");
 assert.match(day.root.innerHTML,/Staff need to clear you first/);
 day.run("goto('today')");
 day.run("startSession();session.pain=6;render()");
 assert.match(day.root.innerHTML,/Pain 6\/10 is above your 5\/10 limit/);
 assert.doesNotMatch(day.root.innerHTML,/data-action="log"/);
});

test('walking and morning answers map onto the unchanged hold rules',()=>{
 const day=app('2026-12-24');
 const run=c=>p.evaluate('2026-12-24',{red:'no',pain:2,recovery:'yes',change:day.run('symptomChange('+JSON.stringify(c)+')')});
 assert.equal(run({walk:'no',morning:'no'}),'go');
 for(const c of [{walk:'yes',morning:'no'},{walk:'no',morning:'yes'},{walk:'no',morning:'unsure'}])assert.equal(run(c),'hold');
 assert.equal(run({walk:'no'}),'incomplete');
});

function phone(store,today='2026-12-22'){
 const root={innerHTML:''},header={textContent:''};
 const sandbox={Programme:{...p,dateNow:()=>today},ExerciseMedia:media,
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}},
  document:{getElementById:id=>id==='app'?root:header,querySelectorAll:()=>[],addEventListener(){}},
  window:{scrollTo(){}},console,setInterval,clearInterval,alert(){}};
 vm.createContext(sandbox);vm.runInContext(src,sandbox);
 return {root,run:e=>vm.runInContext(e,sandbox)};
}
const finish="startSession();while(records[selected].status!=='done'){session.weight='20';session.pain=2;logSet();clearTimer();remaining=0}";
test('a finished day shows the tick and stays closed after the app is reopened',()=>{
 const store={};phone(store).run(finish);
 const again=phone(store);
 assert.match(again.root.innerHTML,/All done for today/);
 assert.doesNotMatch(again.root.innerHTML,/Start check-in/);
 assert.doesNotMatch(phone(store,'2026-12-25').root.innerHTML,/All done for today/);
});
test('a stopped day stays stopped and an unfinished one resumes after reopening',()=>{
 const stopped={};phone(stopped).run("startSession();session.pain=7;showHold(false,'pain-ceiling')");
 assert.doesNotMatch(phone(stopped).root.innerHTML,/Start check-in|Continue session/);
 const open={};phone(open).run("startSession();session.weight='20';session.pain=2;logSet();clearTimer()");
 const back=phone(open);
 assert.match(back.root.innerHTML,/Continue session/);
 assert.strictEqual(back.run('session.sets.length'),1);
});
test('another personal link does not inherit the day',()=>{
 const store={'pp-key':'"one"'};phone(store).run(finish);
 store['pp-key']='"two"';
 assert.match(phone(store).root.innerHTML,/Start check-in/);
});

test('28 December cannot be started until staff clear the player',()=>{
 const day=app('2026-12-28');
 assert.match(day.root.innerHTML,/Staff need to clear you first/);
 assert.match(day.root.innerHTML,/3 × 15/);
 assert.doesNotMatch(day.root.innerHTML,/Start check-in/);
 day.run("startSession()");
 assert.equal(day.run('session'),null);
 assert.equal(day.run("record('2026-12-28')"),null);
 assert.match(day.run("cell('2026-12-28')"),/Calf if OK/);
 for(const date of ['2026-12-22','2026-12-24','2026-12-26'])assert.match(app(date).root.innerHTML,/Start check-in/);
});
test('once cleared, 28 December starts like any other session',()=>{
 const root={innerHTML:''},header={textContent:''};
 const sandbox={Programme:{...p,dateNow:()=>'2026-12-28',needsClearance:d=>p.needsClearance(d,['2026-12-28'])},ExerciseMedia:media,
  document:{getElementById:id=>id==='app'?root:header,querySelectorAll:()=>[],addEventListener(){}},window:{scrollTo(){}},console,setInterval,clearInterval};
 vm.createContext(sandbox);vm.runInContext(src,sandbox);
 assert.match(root.innerHTML,/Start check-in/);
 assert.doesNotMatch(root.innerHTML,/clear you first/);
});
test('the bottom bar sits outside the only scrolling area',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const css=fs.readFileSync(require.resolve('../assets/player.css'),'utf8');
 assert.match(html,/<div id="scroller">[\s\S]*<main id="app"[\s\S]*<\/main>\s*<\/div><\/div>\s*<nav class="bottom"/);
 assert.match(css,/html\.pl body\{position:fixed;inset:0/);
 assert.doesNotMatch(src,/window\.scrollTo/);
});
test('the bottom bar gives way only during a check-in or session, which can always be left and resumed',()=>{
 const day=app('2026-12-24');
 assert.equal(day.run('inSession()'),false);
 day.run("check={};checkStep=0;screen='check';render()");
 assert.equal(day.run('inSession()'),true);
 assert.match(day.root.innerHTML,/>Cancel</);
 day.run("startSession()");
 assert.equal(day.run('inSession()'),true);
 assert.match(day.root.innerHTML,/class="dock"><button class="primary" data-action="log"/);
 assert.match(day.root.innerHTML,/data-nav="today"[^>]*>‹ Today/);
 day.run("session.weight='20';session.pain=2;logSet()");
 assert.match(day.root.innerHTML,/<h2>Rest<\/h2>/);
 assert.match(day.root.innerHTML,/‹ Today/);
 day.run("goto('today')");
 assert.equal(day.run('inSession()'),false);
 assert.match(day.root.innerHTML,/Continue session/);
 assert.equal(day.run('session.sets.length'),1);
 day.run("screen='workout';runTimer();render();clearTimer();session.pain=7;remaining=0;render()");
 assert.doesNotMatch(day.root.innerHTML,/‹ Today/);
 day.run("showHold(false,'pain-ceiling')");
 assert.equal(day.run('inSession()'),false);
 day.run("goto('calendar')");
 assert.equal(day.run('inSession()'),false);
});
test('every instruction to make contact says to message Performance on WhatsApp',()=>{
 for(const f of ['player','sync'])assert.doesNotMatch(fs.readFileSync(require.resolve('../assets/'+f+'.js'),'utf8'),/(contact|ask|tell|message) (staff|your practitioner|a member)/i);
 const day=app('2026-12-24');
 day.run("showHold(false,'manual-stop')");
 assert.match(day.root.innerHTML,/Message Performance on WhatsApp/);
});
test('the where-answers-go note shows on Today only',()=>{
 const day=app('2026-12-23');
 assert.match(day.root.innerHTML,/class="foot"/);
 for(const page of ['calendar','progress']){day.run("goto('"+page+"')");assert.doesNotMatch(day.root.innerHTML,/class="foot"/)}
});
