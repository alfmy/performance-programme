const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const code=fs.readFileSync(require.resolve('../backend/Code.gs'),'utf8');
test('a save that fails part-way is redone in full by the retry',()=>{
 let fail=true;
 const tab=(name)=>{const rows=[[name]];return{rows,getDataRange:()=>({getValues:()=>rows.map(r=>[...r])}),appendRow:r=>{if(fail&&name==='Sets')throw Error('quota');rows.push(r)},deleteRow:i=>rows.splice(i-1,1),getRange:i=>({setValues:v=>{rows[i-1]=v[0]}})}};
 const tabs={Sessions:tab('Sessions'),Sets:tab('Sets'),Players:{getDataRange:()=>({getValues:()=>[['n'],['Test','a'.repeat(20)]]})}};
 const sheet={SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>tabs[n]}),flush(){}},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},ContentService:{createTextOutput:x=>({setMimeType:()=>JSON.parse(x)}),MimeType:{}}};
 vm.createContext(sheet);vm.runInContext(code,sheet);
 const post={postData:{contents:JSON.stringify({key:'a'.repeat(20),session:{id:'2026-12-22-abcdefgh',date:'2026-12-22',rev:5,status:'done',sets:[{id:'standing',weight:15,reps:15,pain:2}]}})}};
 assert.equal(sheet.doPost(post).error,'failed');
 fail=false;
 assert.equal(sheet.doPost(post).ok,true);
 assert.equal(tabs.Sets.rows.length,2);
 assert.equal(tabs.Sessions.rows.length,2);
});
