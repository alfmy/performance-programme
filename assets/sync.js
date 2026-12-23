'use strict';
// Sends session snapshots to the private sheet. Unsent ones wait on this phone.
(function(){
const url=globalThis.SAVE_URL;
if(!url)return;
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let key=read('pp-key',''),queue=read('pp-queue',{}),busy=false,again=false,rejected=false,retry=null,wait=15000;
const ids={},last={};
// "Saved for staff" is shown only once the sheet has confirmed a session for this link.
let confirmed=read('pp-saved','');
// Codes the sheet has accepted from this phone.
const known=read('pp-known',confirmed?[confirmed]:[]);
// Another open tab may have added sessions: change only our own entry.
function store(id,item){const q=read('pp-queue',{});if(item)q[id]=item;else delete q[id];write('pp-queue',q)}
// Sessions confirmed before this marker existed: they carry an id and have left the queue.
function sentBefore(){const d=read('pp-day',null);return !!key&&d?.owner===key&&Object.values(d.records||{}).some(r=>r?.id&&!queue[r.id])}
function confirm(k){confirmed=k;write('pp-saved',k);if(!known.includes(k)){known.push(k);write('pp-known',known)}}
function label(){
 const el=document.getElementById('saveStatus');if(!el)return;
 const n=Object.keys(queue).length;
 el.textContent=!key?'Not saving: enter your code':rejected?'Code not accepted: message Alfie':n?(busy?'Sending to staff…':'Waiting to send to staff'):confirmed===key?'Saved for staff':'Nothing to send yet';
 document.getElementById('saveForm').hidden=!!key&&!rejected;
}
async function send(){
 // Anything saved while a send is under way goes straight after it.
 if(busy)again=true;
 if(busy||!key)return label();
 busy=true;again=false;clearTimeout(retry);label();
 try{
  for(const id of Object.keys(queue)){
   const item=queue[id],{k,...session}=item,used=k||key;
   // A request that never answers is abandoned, otherwise it would block every later save.
   const stop=new AbortController(),limit=setTimeout(()=>stop.abort(),30000);
   let out;
   try{const res=await fetch(url,{method:'POST',signal:stop.signal,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({key:used,session})});
   out=await res.json()}finally{clearTimeout(limit)}
   // A cancelled link's leftovers are dropped so they never block the current one.
   const stale=out.error==='bad-key'&&used!==key;
   // A code that never worked was mistyped, so its session belongs to the code entered since.
   if(stale&&!known.includes(used)){if(queue[id]===item){queue[id]={...item,k:key};store(id,queue[id]);again=true}continue}
   rejected=out.error==='bad-key'&&!stale;
   if(!out.ok&&!stale)break;
   if(out.ok&&used===key)confirm(key);
   if(queue[id]===item){delete queue[id];store(id)}
  }
 }catch{}
 busy=false;
 if(again)return send();
 // Anything still unsent is tried again while the app stays open.
 if(Object.keys(queue).length&&!rejected){retry=setTimeout(send,wait);wait=Math.min(wait*2,120000)}else wait=15000;
 label();
}
globalThis.Sync={save(date,r){
 const body=JSON.stringify([r.status,r.reason,r.check,r.stopPain,r.sets]);
 if(last[date]===body)return;
 last[date]=body;
 const id=r.id||ids[date]||(ids[date]=date+'-'+Math.random().toString(36).slice(2,10));
 r.id=id;
 queue[id]={k:key||undefined,id,date,rev:Date.now(),status:r.status,reason:r.reason||'',check:r.check||{},stopPain:r.stopPain??null,sets:r.sets||[]};
 store(id,queue[id]);send();
}};
document.addEventListener('submit',e=>{
 if(e.target.id!=='saveForm')return;
 e.preventDefault();
 key=document.getElementById('saveKey').value.trim();rejected=false;write('pp-key',key);send();
});
window.addEventListener('online',send);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')send()});
// A personal link ends in #k=CODE. The part after # is never sent to the web server.
function fromLink(){
 const m=/[#&]k=([A-Za-z0-9]{8,64})(?:&|$)/.exec(globalThis.location?.hash||'');
 if(!m)return;
 key=m[1];rejected=false;write('pp-key',key);
}
window.addEventListener('hashchange',()=>{fromLink();send()});
fromLink();
if(confirmed!==key&&sentBefore())confirm(key);
document.getElementById('savePanel').hidden=false;
send();
})();
