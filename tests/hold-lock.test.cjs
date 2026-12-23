const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const p=require('../assets/programme.js');
const media=require('../assets/media.js');
const src=fs.readFileSync(require.resolve('../assets/player.js'),'utf8');
// Same phone storage across "reopenings", with a chosen date each time.
function phone(){
 const store={};
 const open=(today,released)=>{
  const root={innerHTML:''},header={textContent:''},on={};
  const box={Programme:{...p,dateNow:()=>today,holdBefore:(d,r)=>p.holdBefore(d,r,released||[])},ExerciseMedia:media,
   localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},
   document:{getElementById:id=>id==='app'?root:id==='headerDate'?header:null,querySelectorAll:()=>[],addEventListener:(t,f)=>{on[t]=f}},
   Sync:{save:(d,r)=>{r.id=r.id||d+'-'+(box.tag||'a')}},window:{scrollTo(){}},console,setTimeout,clearTimeout,setInterval,clearInterval,confirm:()=>true};
  vm.createContext(box);vm.runInContext(src,box);
  const click=data=>on.click({target:{closest:()=>({dataset:data})}});
  return {root,run:e=>vm.runInContext(e,box),click,change:t=>on.change({target:t})};
 };
 open.store=store;return open;
}
const startable=a=>/data-action="check"/.test(a.root.innerHTML);
test('an urgent answer locks later sessions after reopening',()=>{
 const open=phone();open('2026-12-22').run("showHold(true,'urgent-symptoms')");
 const next=open('2026-12-24');
 assert.equal(startable(next),false);
 next.click({action:'check'});next.run('startSession()');
 assert.equal(next.run('screen'),'day');
 assert.equal(next.run("records['2026-12-24']"),undefined);
 assert.equal(startable(open('2026-12-26')),false);
});
for(const [name,stop] of [
 ['manual stop',"startSession();showHold(false,'manual-stop')"],
 ['check-in hold',"showHold(false,'walking-pain')"],
 ['over-limit pain without Stop',"startSession();session.pain=7;records[selected].stopPain=7;render()"],
]) test(name+' leaves the next session open, with a calm note, and its check-in still decides',()=>{
 const open=phone();open('2026-12-22').run(stop);
 const next=open('2026-12-24');
 assert.equal(startable(next),true);
 assert.match(next.root.innerHTML,/You stopped early last time/);
 assert.doesNotMatch(next.root.innerHTML,/Locked|class="stop"/);
 next.run("check={red:'no',pain:6,walk:'no',morning:'no',recovery:'yes'}");
 assert.equal(next.run("assess('2026-12-24',{...check,change:symptomChange(check)}).decision"),'hold');
});
test('the note goes after a completed session, and today\'s stop still closes today',()=>{
 const open=phone();open('2026-12-22').run("showHold(false,'manual-stop')");
 const a=open('2026-12-24');a.run("records['2026-12-24']={status:'done',sets:[]};render()");
 assert.doesNotMatch(open('2026-12-26').root.innerHTML,/stopped early/);
 const b=open('2026-12-26');b.run("showHold(false,'manual-stop');goto('today')");
 assert.equal(startable(b),false);assert.match(b.root.innerHTML,/message Alfie/i);
});
test('past ordinary stops read "Stopped early"; urgent ones still ask for contact',()=>{
 const open=phone();open('2026-12-22').run("showHold(false,'manual-stop')");
 const a=open('2026-12-23');a.run("goto('progress')");assert.match(a.root.innerHTML,/Stopped early/);assert.doesNotMatch(a.root.innerHTML,/message Alfie/);
 const other=phone();other('2026-12-22').run("showHold(true,'urgent-symptoms')");
 const u=other('2026-12-23');u.run("goto('progress')");assert.match(u.root.innerHTML,/message Alfie/);
});
test('swiping moves one tab, ignores edges, scrolling and check-ins',()=>{
 const a=phone()('2026-12-24');
 const go=(x1,x2,y2=300)=>{a.run(`swipeStart({touches:[{clientX:${x1},clientY:300}]},390);swipeMove({touches:[{clientX:${x2},clientY:${y2}}]});swipeEnd({changedTouches:[{clientX:${x2},clientY:${y2}}]})`);return a.run('page')};
 assert.equal(go(100,300),'today');assert.equal(go(300,100),'calendar');assert.equal(go(300,100),'progress');assert.equal(go(300,100),'progress');
 assert.equal(go(100,300),'calendar');assert.equal(go(10,300),'calendar');assert.equal(go(100,118),'calendar');assert.equal(go(100,200,500),'calendar');
 assert.equal(go(100,300),'today');a.click({action:'check'});assert.equal(go(300,100),'today');assert.equal(a.run('screen'),'check');
});
test('a corrected mis-tap does not lock',()=>{
 const open=phone(),a=open('2026-12-22');a.run('startSession()');a.click({score:'setpain',value:'7'});a.click({action:'pain-clear'});
 assert.equal(startable(open('2026-12-24')),true);
});
test('a normal or unfinished session does not lock',()=>{
 const open=phone();open('2026-12-22').run('startSession();render()');
 assert.equal(startable(open('2026-12-24')),true);
});
test('staff release unlocks, and a later stop locks again',()=>{
 const open=phone();open('2026-12-22').run("showHold(true,'urgent-symptoms')");
 const a=open('2026-12-24',['2026-12-22-a']);assert.equal(startable(a),true);
 a.run("showHold(true,'urgent-symptoms')");
 assert.equal(startable(open('2026-12-26',['2026-12-22-a'])),false);
});
test('urgent lock tells the player to get assessed',()=>{
 const open=phone();open('2026-12-22').run("showHold(true,'urgent-symptoms')");
 assert.match(open('2026-12-24').root.innerHTML,/medical assessment/);
});

test('a release for another player\'s session on the same date does not unlock',()=>{
 const open=phone();open('2026-12-24').run("showHold(true,'urgent-symptoms')");
 assert.equal(startable(open('2026-12-26',['2026-12-24-other'])),false);
});
test('a second open tab cannot erase the lock',()=>{
 const open=phone(),a=open('2026-12-24'),b=open('2026-12-24');
 b.run("showHold(true,'urgent-symptoms')");a.run("goto('calendar');goto('today')");
 assert.equal(startable(a),false);assert.equal(startable(open('2026-12-26')),false);
});
test('entering or changing the personal code keeps the lock',()=>{
 const open=phone();open('2026-12-24').run("showHold(true,'urgent-symptoms')");
 open.store['pp-key']=JSON.stringify('bbbbbbbbbbbbbbbbbbbb');
 assert.equal(startable(open('2026-12-24')),false);assert.equal(startable(open('2026-12-26')),false);
});
test('rest, running and home-session days show the lock, not training instructions',()=>{
 const open=phone();open('2026-12-22').run("showHold(true,'urgent-symptoms')");
 for(const d of ['2026-12-23','2026-12-28','2026-12-29']){const h=open(d).root.innerHTML;assert.match(h,/medical assessment/,d);assert.doesNotMatch(h,/Team home session|club-issued/,d)}
});

test('a pop during a session can be reported from every stop screen and locks later sessions',()=>{
 for(const before of ["startSession();showHold(false,'manual-stop')","startSession();showHold(false,'manual-stop');goto('today')","startSession();session.pain=8;render()"]){
  const open=phone(),a=open('2026-12-22');a.run("check={red:'no',pain:2}");a.run(before);
  assert.match(a.root.innerHTML,/data-action="urgent"/);a.click({action:'urgent'});
  assert.equal(a.run("records['2026-12-22'].urgent"),true);assert.equal(a.run("records['2026-12-22'].check.pain"),2);
  assert.equal(startable(open('2026-12-24')),false);
 }
});
test('a mis-tapped urgent answer can be declined and leaves nothing locked',()=>{
 const open=phone(),a=open('2026-12-22');a.click({action:'check'});a.run('confirm=()=>false');
 a.change({name:'red',type:'radio',value:'yes'});
 assert.equal(a.run('screen'),'check');assert.equal(a.run('check.red'),undefined);assert.equal(startable(open('2026-12-24')),true);
});
test('once staff release an urgent stop, its old warning goes too',()=>{
 const open=phone();open('2026-12-22').run("showHold(true,'urgent-symptoms')");
 const a=open('2026-12-24',['2026-12-22-a']);a.run("goto('progress')");assert.match(a.root.innerHTML,/Stopped early/);
 a.run("goto('today','2026-12-22')");assert.doesNotMatch(a.root.innerHTML,/class="stop"/);
});
