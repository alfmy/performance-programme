const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const code=fs.readFileSync(require.resolve('../assets/sync.js'),'utf8');
const A='a'.repeat(20),B='b'.repeat(20);
function phone(store,reply,hash='#k='+A){
 const els={saveStatus:{},saveForm:{},savePanel:{}};
 const box={SAVE_URL:'https://save.example',location:{hash},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}},
  document:{getElementById:id=>els[id],addEventListener(){}},window:{addEventListener(){}},AbortController,setTimeout:()=>0,clearTimeout(){},
  fetch:async(u,o)=>({json:async()=>reply(JSON.parse(o.body))})};
 vm.createContext(box);vm.runInContext(code,box);
 return {status:()=>els.saveStatus.textContent,save:r=>box.Sync.save('2026-12-24',r),els};
}
const settle=()=>new Promise(r=>setImmediate(()=>setImmediate(r)));
const done=()=>({status:'done',sets:[{id:'standing',weight:20,reps:15,pain:2}]});
test('nothing is called saved before the sheet has confirmed a session',async()=>{
 const store={},p=phone(store,()=>({ok:true}));
 await settle();
 assert.equal(p.status(),'Nothing to send yet');
 p.save(done());assert.equal(p.status(),'Sending to staff…');
 await settle();assert.equal(p.status(),'Saved for staff');
 const again=phone(store,()=>({ok:true}));await settle();
 assert.equal(again.status(),'Saved for staff');
});
test('a failed save keeps waiting and a wrong code says so; neither is called saved',async()=>{
 const down=phone({},()=>{throw Error('offline')});down.save(done());await settle();
 assert.equal(down.status(),'Waiting to send to staff');
 const wrong=phone({},()=>({error:'bad-key'}));wrong.save(done());await settle();
 assert.equal(wrong.status(),'Code not accepted: message Alfie');
 assert.equal(wrong.els.saveForm.hidden,false);
});
test('another link does not inherit the saved status',async()=>{
 const store={},first=phone(store,()=>({ok:true}));first.save(done());await settle();
 const other=phone(store,()=>({ok:true}),'#k='+B);await settle();
 assert.equal(other.status(),'Nothing to send yet');
});
test('sessions confirmed before this version still show as saved, unsent ones do not',async()=>{
 const day=JSON.stringify({owner:A,records:{'2026-12-22':{id:'2026-12-22-abcdefgh',status:'done'}}});
 const sent=phone({'pp-day':day},()=>({ok:true}));await settle();
 assert.equal(sent.status(),'Saved for staff');
 const unsent=phone({'pp-day':day,'pp-queue':JSON.stringify({'2026-12-22-abcdefgh':{k:A,id:'2026-12-22-abcdefgh'}})},()=>{throw Error('offline')});await settle();
 assert.equal(unsent.status(),'Waiting to send to staff');
});
test('a session saved under a mistyped code is sent once the right code is entered',async()=>{
 const store={},got=[];
 const reply=m=>m.key===B?(got.push(m.session.status),{ok:true}):{error:'bad-key'};
 phone(store,reply,'#k='+A).save({status:'held',reason:'urgent-symptoms',sets:[]});await settle();
 const right=phone(store,reply,'#k='+B);await settle();await settle();
 assert.deepEqual(got,['held']);assert.equal(right.status(),'Saved for staff');
});
test('a cancelled link that once worked never passes its sessions to the next link',async()=>{
 const store={'pp-known':JSON.stringify([A]),'pp-queue':JSON.stringify({'2026-12-22-abcdefgh':{k:A,id:'2026-12-22-abcdefgh',status:'done'}})},got=[];
 phone(store,m=>m.key===B?(got.push(1),{ok:true}):{error:'bad-key'},'#k='+B);await settle();await settle();
 assert.equal(got.length,0);
});
