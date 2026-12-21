const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const p=require('../assets/programme.js');
const src=fs.readFileSync(require.resolve('../assets/player.js'),'utf8');
function app(today) {
 const root={innerHTML:''},header={textContent:''};
 const sandbox={
  Programme:{...p,dateNow:()=>today},
  document:{getElementById:id=>id==='app'?root:header,querySelectorAll:()=>[],addEventListener(){}},
  window:{scrollTo(){}}, console, setInterval,clearInterval
 };
 vm.createContext(sandbox);vm.runInContext(src,sandbox);
 return {root,run:expr=>vm.runInContext(expr,sandbox)};
}
test('today is actionable only on a fixed approved loading date',()=>{
 const day=app('2026-12-25');
 assert.match(day.root.innerHTML,/Start check-in/);
 assert.match(day.root.innerHTML,/3 × 15/);
 day.run("goto('today','2026-12-28')");
 assert.doesNotMatch(day.root.innerHTML,/Start check-in/);
 assert.match(day.root.innerHTML,/Preview/);
 const rest=app('2026-12-26');
 assert.doesNotMatch(rest.root.innerHTML,/Start check-in/);
 const review=app('2027-01-07');
 assert.match(review.root.innerHTML,/staff confirmation/i);
 assert.doesNotMatch(review.root.innerHTML,/Start check-in/);
 assert.doesNotMatch(review.root.innerHTML,/3 × 12/);
});
test('urgent hold remains visible when returning to Today, without exercise dose',()=>{
 const day=app('2026-12-25');
 day.run("showHold(true)");
 assert.match(day.root.innerHTML,/prompt assessment/);
 day.run("goto('today')");
 assert.match(day.root.innerHTML,/prompt assessment/);
 assert.doesNotMatch(day.root.innerHTML,/Start check-in/);
 assert.doesNotMatch(day.root.innerHTML,/3 × 15/);
});
