import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const source=readFileSync('sw.js','utf8');
const handlers={},cachesMap=new Map(),scope='https://test.example/';
let online=true,claims=0,skip=0,networkCalls=0;
const self={registration:{scope},location:{origin:'https://test.example'},clients:{claim:async()=>claims++},skipWaiting:async()=>skip++,addEventListener:(type,fn)=>handlers[type]=fn};
function cache(name){if(!cachesMap.has(name))cachesMap.set(name,new Map());const m=cachesMap.get(name);return{addAll:async reqs=>{if(!online)throw Error('offline');for(const r of reqs){const pathname=new URL(r.url).pathname;assert(existsSync('.'+pathname));m.set(r.url,'cached '+pathname);}},match:async url=>m.get(typeof url==='string'?url:url.url)}}
const caches={open:async n=>cache(n),keys:async()=>[...cachesMap.keys()],delete:async n=>cachesMap.delete(n)};
const fetch=async req=>{networkCalls++;if(!online)throw Error('offline');return{ok:true,text:async()=>source}};
const sandbox={self,caches,fetch,URL,Request,Response,console};vm.createContext(sandbox);vm.runInContext(source,sandbox);
const event=(type,props={})=>{let p;handlers[type]({...props,waitUntil:x=>p=x,respondWith:x=>p=x});return p};
await event('install');assert.equal(cachesMap.size,1);
await cache('unrelated');await cache('performance-player-shell-old');
await event('activate');assert.equal(claims,1);assert(cachesMap.has('unrelated'));assert(!cachesMap.has('performance-player-shell-old'));
online=false;
assert.equal(await event('fetch',{request:{method:'GET',mode:'navigate',url:scope}}),'cached /index.html');
assert.equal(await event('fetch',{request:{method:'GET',mode:'navigate',url:scope+'?q=not-cached'}}),'cached /index.html');
for(const path of ['assets/player.js','assets/programme.js','assets/media.js','assets/media.css','assets/offline.js','assets/player.css','assets/performance.css','assets/npc.webp','manifest.json'])assert.equal(await event('fetch',{request:{method:'GET',mode:'cors',url:scope+path}}),'cached /'+path);
assert.equal(networkCalls,0);
assert.equal(event('fetch',{request:{method:'POST',url:scope+'symptoms'}}),undefined);
assert.equal(event('fetch',{request:{method:'GET',url:scope+'symptoms?pain=5'}}),undefined);
assert.equal(event('fetch',{request:{method:'GET',url:'https://other.example/asset'}}),undefined);
let status;
await event('message',{data:{type:'CHECK_OFFLINE',repair:false},ports:[{postMessage:x=>status=x}]});assert.equal(status.ready,true);
await event('message',{data:{type:'APPLY_UPDATE'},ports:[]});assert.equal(skip,1);
console.log('PASS: offline navigation, all key assets, privacy boundaries, cache readiness, update activation and scoped cleanup.');

// Test byte-serving logic independently; no clinical video is registered yet.
const rangeFn=vm.runInContext('mediaRange',sandbox);
const sample=()=>new Response(Uint8Array.from([0,1,2,3,4,5,6,7]),{headers:{'Content-Type':'video/mp4'}});
const partial=await rangeFn(sample(),'bytes=2-5','/assets/media/test.mp4');
assert.equal(partial.status,206);assert.equal(partial.headers.get('content-range'),'bytes 2-5/8');assert.deepEqual([...new Uint8Array(await partial.arrayBuffer())],[2,3,4,5]);
const tail=await rangeFn(sample(),'bytes=-3','/assets/media/test.mp4');assert.equal(tail.headers.get('content-range'),'bytes 5-7/8');
assert.equal((await rangeFn(sample(),'bytes=8-9','/assets/media/test.mp4')).status,416);
console.log('PASS: cached local media supports valid byte ranges and rejects invalid ranges.');
