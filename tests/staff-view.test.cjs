const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const lib=require('../staff/templates.js');
const programme=require('../assets/programme.js');
const media=require('../assets/media.js');
const candidates=require('../staff/media-candidates.js');
const source=fs.readFileSync(require.resolve('../staff/staff.js'),'utf8');
function app(){
 const handlers={},root={innerHTML:'',querySelector:()=>({focus(){}})};
 const navs=['library','review','media'].map(view=>({dataset:{view},setAttribute(){}}));
 const sandbox={TemplateLibrary:lib,Programme:{...programme,dateNow:()=> '2026-12-22'},ExerciseMedia:media,MediaCandidates:candidates,document:{
  getElementById:id=>id==='view'?root:null,querySelectorAll:()=>navs,addEventListener:(name,fn)=>handlers[name]=fn
 },FormData:class{constructor(form){this.values=form.values}get(k){return this.values[k]}},window:{confirm:()=>true}};
 vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const click=(type,value='')=>{let b={dataset:{[type]:value}};handlers.click({target:{closest:selector=>selector==='button'||selector==='button[data-'+type+']'?b:null}})};
 return {root,click,handlers};
}
test('calendar is first and shows only selected session dose, with fixture and draft status',()=>{
 const {root,click}=app();
 assert.match(root.innerHTML,/December 2026/);assert.match(root.innerHTML,/Tuesday 22 December/);
 assert.equal((root.innerHTML.match(/class="exercise-row"/g)||[]).length,2);
 assert.match(root.innerHTML,/3 approved/);assert.match(root.innerHTML,/6 to review/);
 assert.match(root.innerHTML,/Prepare correction/);assert.doesNotMatch(root.innerHTML,/>Approve</);
 click('review');
 assert.match(root.innerHTML,/January 2027/);assert.match(root.innerHTML,/Friday 1 January/);
 assert.match(root.innerHTML,/data-edit/);assert.match(root.innerHTML,/Draft · not assigned/);
 for(const d of programme.MATCHES.filter(d=>d.startsWith('2027-01')))assert.match(root.innerHTML,new RegExp('data-date="'+d+'"[^>]*Match day'));
 click('date','2027-01-05');assert.match(root.innerHTML,/Match day/);assert.doesNotMatch(root.innerHTML,/class="exercise-row"/);
 click('date','2027-01-27');assert.match(root.innerHTML,/4 × 8/);
});
test('draft edit only changes the selected local copy, never approval or player dose',()=>{
 const {root,click,handlers}=app();click('review');click('edit');
 assert.match(root.innerHTML,/id="draftForm"/);
 const original=programme.proposedIdsFor('2027-01-01').map(id=>programme.exercises[id].reps);
 handlers.submit({preventDefault(){},target:{id:'draftForm',reportValidity:()=>true,values:Object.fromEntries([0,1].flatMap(i=>[[i+'-sets','4'],[i+'-reps','10'],[i+'-rest','150'],[i+'-intensity','Effort 7–8/10'],[i+'-tempo','3 sec up · 3 sec down']]))}});
 assert.match(root.innerHTML,/4 × 10/);assert.match(root.innerHTML,/Draft saved for this preview only/);
 assert.deepEqual(programme.idsFor('2027-01-01'),[]);
 assert.deepEqual(programme.proposedIdsFor('2027-01-01').map(id=>programme.exercises[id].reps),original);
 click('date','2027-01-07');assert.match(root.innerHTML,/3 × 12/);
 click('date','2027-01-01');assert.match(root.innerHTML,/4 × 10/);
 click('reset');assert.match(root.innerHTML,/3 × 12/);
});
test('template evidence is progressively disclosed, media remains staff-only',()=>{
 const {root,click}=app();click('view','library');
 assert.match(root.innerHTML,/<h2>Insertional Achilles<\/h2>/);assert.match(root.innerHTML,/Pringels et al\./);
 assert.match(root.innerHTML,/<details class="fold"><summary><span>Evidence &amp; rationale/);
 click('template','midportion');assert.match(root.innerHTML,/<h2>Midportion Achilles<\/h2>/);assert.match(root.innerHTML,/Chimenti et al\./);assert.doesNotMatch(root.innerHTML,/Pringels et al\./);
 click('view','media');assert.match(root.innerHTML,/Exercise library/);assert.equal((root.innerHTML.match(/Play demonstration/g)||[]).length,2);assert.doesNotMatch(root.innerHTML,/<iframe|<video/);
 click('view','library');assert.match(root.innerHTML,/<h2>Midportion Achilles<\/h2>/);
});

test('a correction to an approved session is a copy, not a live publication',()=>{
 const {root,click,handlers}=app();click('edit');
 handlers.submit({preventDefault(){},target:{id:'draftForm',reportValidity:()=>true,values:Object.fromEntries([0,1].flatMap(i=>[[i+'-sets','4'],[i+'-reps','10'],[i+'-rest','150'],[i+'-intensity','Effort 7–8/10'],[i+'-tempo','3 sec up · 3 sec down']]))}});
 assert.match(root.innerHTML,/Original approved · correction pending/);
 assert.match(root.innerHTML,/Currently published prescription/);
 assert.match(root.innerHTML,/Copy proposed changes/);
 assert.match(root.innerHTML,/2026-12-22 \(correction to assigned session\)/);
 assert.equal(programme.exercises[programme.idsFor('2026-12-22')[0]].reps,15);
});
