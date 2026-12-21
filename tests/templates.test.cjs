const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const lib=require('../staff/templates.js');
const p=require('../assets/programme.js');
test('template versions and evidence links are explicit; templates cannot be directly assigned',()=>{
 for(const t of Object.values(lib.templates)){
  assert.equal(t.assignable,false);
  assert.match(t.version,/draft/);
  assert.equal(t.sourceChecked,lib.sourceChecked);
  assert.equal(t.phases.length,4);
  assert(t.evidence.includes('barcelona'));
  for(const key of t.evidence){const s=lib.sources[key];assert(s);assert.match(s.url,/^https:\/\//);assert(s.keyFinding&&s.limitation);}
  assert(Object.isFrozen(t));assert(Object.isFrozen(t.phases));
 }
 const i=lib.templates.insertional,m=lib.templates.midportion;
 assert.notEqual(i.id,m.id);assert.notEqual(i.range,m.range);
 assert(i.evidence.includes('pringels'));assert(m.evidence.includes('cpg'));
 assert(!m.evidence.includes('pringels'));assert.match(i.range,/dorsiflexion/);
});
test('review data matches the player programme and cannot alter approvals',()=>{
 const rows=lib.assignmentRows(p);
 assert.equal(rows.length,9);assert.equal(rows.filter(r=>r.approved).length,3);assert.equal(rows.filter(r=>!r.approved).length,6);
 assert.equal(rows.find(r=>r.date==='2027-01-11').md,'MD+1');
 assert.match(rows.find(r=>r.date==='2026-12-28').context,/no duplication/);
 assert.equal(rows.find(r=>r.date==='2027-01-27').exercises[0].sets,4);
 assert.equal(rows.find(r=>r.date==='2027-01-27').exercises[0].reps,8);
 assert.deepEqual(p.idsFor('2027-01-27'),[]);
});
test('staff preview is neither a player dependency nor an offline-cached page',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');
 assert.doesNotMatch(html,/staff\/|templates\.js/);
 assert.doesNotMatch(sw,/staff\/|templates\.js/);
});
