const test=require('node:test');
const assert=require('node:assert/strict');
const p=require('../assets/programme.js');
const good={pain:5,change:'same',red:'no',recovery:'yes'};
test('approved December assignments and fixed days',()=>{
 assert.deepEqual(p.dates.filter(p.isAssigned),['2026-12-22','2026-12-24','2026-12-26','2026-12-28']);
 for(const date of p.APPROVED_DATES){
  assert.deepEqual(p.idsFor(date),['standing','seated']);
  for(const id of p.idsFor(date)){
   let x=p.exercises[id];assert.equal(x.sets,3);assert.equal(x.reps,15);assert.equal(x.rest,150);
   assert.equal(x.tempo,'3 sec up · 3 sec down');
  }
 }
 for(const date of ['2026-12-21','2026-12-25','2026-12-29','2027-01-01'])assert.equal(p.isAssigned(date),false);
 assert(p.home['2026-12-28'].some(([a,b])=>a==='Team calf raises'&&b.includes('Skip')));
});
test('January fixtures preserved; proposed sessions are locked pending approval',()=>{
 assert.deepEqual(p.MATCHES,['2026-12-20','2027-01-05','2027-01-10','2027-01-14','2027-01-17','2027-01-24','2027-01-30']);
 for(const date of p.MATCHES.slice(1))assert.equal(p.schedule(date)[0],'match');
 for(const date of ['2027-01-07','2027-01-11','2027-01-19','2027-01-21','2027-01-27']){
  assert.equal(p.schedule(date)[0],'review');
  assert.equal(p.proposedIdsFor(date).length,2);
  assert.deepEqual(p.idsFor(date),[]);
  assert.equal(p.evaluate(date,good),'incomplete');
 }
});
test('rules: 5 is within agreed ceiling, 6 holds; worsening and uncertain hold',()=>{
 assert.equal(p.evaluate('2026-12-24',good),'go');
 for(const c of [{pain:6},{change:'worse'},{change:'unsure'},{change:'walking-pain'},{recovery:'no'},{recovery:'unsure'}])
  assert.equal(p.evaluate('2026-12-24',{...good,...c}),'hold');
 assert.equal(p.evaluate('2026-12-24',{...good,red:'yes'}),'urgent');
 for(const c of [{pain:11},{pain:-1},{pain:4.5},{change:'unexpected'},{red:'unknown'},{recovery:'unknown'}])
  assert.equal(p.evaluate('2026-12-24',{...good,...c}),'incomplete');
 assert.equal(p.evaluate('2026-12-22',{pain:3,change:'same',red:'no'}),'go');
 assert.equal(p.evaluate('2026-12-29',good),'incomplete');
});
test('adaptive reasons are explicit and urgent signs take precedence',()=>{
 const date='2026-12-24';
 assert.deepEqual(p.assess(date,{...good,pain:6}),{decision:'hold',reason:'pain-ceiling'});
 assert.deepEqual(p.assess(date,{...good,change:'worse'}),{decision:'hold',reason:'symptom-change'});
 assert.deepEqual(p.assess(date,{...good,recovery:'no'}),{decision:'hold',reason:'recovery'});
 assert.deepEqual(p.assess(date,{red:'yes'}),{decision:'urgent',reason:'urgent-symptoms'});
 assert.equal(p.assess('2026-12-25',good).reason,'unassigned');
});
test('a session awaiting clearance never evaluates to go',()=>{
 assert.equal(p.needsClearance('2026-12-28'),true);
 assert.equal(p.needsClearance('2026-12-28',['2026-12-28']),false);
 for(const date of ['2026-12-22','2026-12-24','2026-12-26'])assert.equal(p.needsClearance(date),false);
 assert.deepEqual(p.assess('2026-12-28',good),{decision:'incomplete',reason:'needs-clearance'});
});
