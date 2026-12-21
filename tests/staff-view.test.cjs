const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const lib=require('../staff/templates.js');
const programme=require('../assets/programme.js');
const source=fs.readFileSync(require.resolve('../staff/staff.js'),'utf8');
test('staff preview switches subtypes, shows evidence and review without write controls',()=>{
 let handler;let focusCount=0;
 const root={innerHTML:'',querySelector:()=>({focus:()=>focusCount++})};
 const navs=['library','review'].map(view=>({dataset:{view},setAttribute(){}}));
 const sandbox={TemplateLibrary:lib,Programme:programme,document:{
  getElementById:()=>root,querySelectorAll:()=>navs,addEventListener:(name,fn)=>{if(name==='click')handler=fn}
 }};
 vm.createContext(sandbox);vm.runInContext(source,sandbox);
 assert.match(root.innerHTML,/<h2>Insertional Achilles<\/h2>/);
 assert.match(root.innerHTML,/Pringels et al\./);
 const click=(type,value)=>handler({target:{closest:selector=>selector==='button[data-'+type+']'?{dataset:{[type]:value}}:null}});
 click('template','midportion');
 assert.match(root.innerHTML,/<h2>Midportion Achilles<\/h2>/);
 assert.match(root.innerHTML,/Chimenti et al\./);
 assert.doesNotMatch(root.innerHTML,/Pringels et al\./);
 assert.equal(focusCount,1);
 click('view','review');
 assert.equal((root.innerHTML.match(/class="assignment"/g)||[]).length,9);
 assert.equal((root.innerHTML.match(/class="status approved"/g)||[]).length,3);
 assert.match(root.innerHTML,/MD\+1/);
 assert.doesNotMatch(root.innerHTML,/<button[^>]*>Approve/);
 click('view','library');
 assert.match(root.innerHTML,/<h2>Midportion Achilles<\/h2>/);
});
