const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const m=require('../assets/media.js');
const p=require('../assets/programme.js');
const candidates=require('../staff/media-candidates.js');

test('exercise variants share stable media identifiers independently from prescription',()=>{
 for(const id of ['standing','standing12','standing10','standing8','squad'])assert.equal(p.exercises[id].mediaId,'calf-standing-floor');
 for(const id of ['seated','seated12','seated10','seated8'])assert.equal(p.exercises[id].mediaId,'calf-seated-floor');
 assert.deepEqual(p.APPROVED_DATES,['2026-12-22','2026-12-25','2026-12-28']);
 assert.equal(p.PAIN_CEILING,5);
});

test('unapproved videos are staff-only and no third-party player or thumbnail loads automatically',()=>{
 assert.equal(m.renderApproved('calf-standing-floor','<img alt="setup">'),'<img alt="setup">');
 for(const c of candidates){
  assert.equal(c.review,'pending');assert.equal(m.validate(c),false);assert.equal(m.validate(c,true),true);
  const html=m.renderPreview(c,m.art('standing','../'),'../');
  assert.match(html,/Play demonstration/);assert.doesNotMatch(html,/<iframe|<video|youtube\.com|youtube-nocookie\.com/);
 }
 assert.deepEqual(m.cachedLocalPaths(),[]);
 assert.doesNotMatch(fs.readFileSync(require.resolve('../sw.js'),'utf8'),/staff\/|youtube|media-candidates/);
 assert.doesNotMatch(fs.readFileSync(require.resolve('../assets/media.js'),'utf8'),/M5j_CfIobHE|yZdaBOrwCOg/);
});
test('source validation and offline eligibility reject unknown or online-only media',()=>{
 const y={kind:'youtube',id:'yZdaBOrwCOg',title:'Demo',review:'approved'};
 const local={kind:'video',path:'assets/media/calf-demo.mp4',title:'Demo',review:'approved',offline:true};
 const animation={...local,kind:'animation',path:'assets/media/calf-loop.webm'};
 assert(m.validate(y));assert(m.validate(local));assert(m.validate(animation));
 assert.equal(m.sourceURL('youtube',y.id),'https://www.youtube-nocookie.com/embed/yZdaBOrwCOg?playsinline=1&autoplay=1&rel=0');
 assert.equal(m.sourceURL('video',local.path),'assets/media/calf-demo.mp4');
 assert.equal(m.sourceURL('video',local.path,'../'),'../assets/media/calf-demo.mp4');
 assert.equal(m.sourceURL('youtube','abc<script>'),null);assert.equal(m.sourceURL('video','https://example.com/a.mp4'),null);
 assert.equal(m.sourceURL('video','assets/media/../private.mp4'),null);assert.equal(m.sourceURL('video',local.path,'https://evil.example/'),null);
 assert.deepEqual(m.cachedLocalPaths({a:{video:y},b:{video:local},c:{video:animation},d:{video:{...local,review:'pending'}},e:{video:{...local,offline:false}}}),['assets/media/calf-demo.mp4','assets/media/calf-loop.webm']);
});
function harness(kind='youtube',online=true){
 let click;const handlers={};
 const elem=tag=>({tagName:tag.toUpperCase(),hidden:false,dataset:{},attributes:{},children:[],textContent:'',setAttribute(k,v){this.attributes[k]=v},addEventListener(){},replaceChildren(...args){this.children=args},append(x){this.children.push(x)},querySelector(sel){return sel==='video'?this.children.find(x=>x.tagName==='VIDEO'):null},focus(){this.focused=true},play(){return Promise.resolve()},pause(){this.paused=true}});
 const fallback=elem('div'),slot=elem('div'),play=elem('button'),message=elem('div');slot.hidden=true;
 const map={'.media-fallback':fallback,'.media-player':slot,'.media-play':play,'.media-message':message};
 const root={dataset:{kind,source:kind==='youtube'?'yZdaBOrwCOg':'assets/media/calf.mp4',base:'',title:'Demo',offline:kind==='youtube'?'false':'true'},querySelector:s=>map[s]};
 const doc={addEventListener(n,f){handlers[n]=f},createElement:elem,querySelectorAll(){return [root]}};
 const nav={onLine:online},win={addEventListener(n,f){handlers[n]=f}};
 m.setup(doc,nav,win);
 click=action=>handlers.click({target:{closest:()=>({dataset:{mediaAction:action},closest:()=>root})}});
 return {root,slot,play,fallback,message,nav,handlers,click};
}
test('tap-to-load YouTube, close restores fallback; offline does not create remote player',()=>{
 const h=harness();assert.equal(h.slot.children.length,0);
 h.click('play');assert.equal(h.slot.children[0].tagName,'IFRAME');
 assert.match(h.slot.children[0].src,/youtube-nocookie/);assert.equal(h.slot.children[0].attributes.referrerpolicy,'strict-origin-when-cross-origin');
 assert(h.fallback.hidden);assert(!h.slot.hidden);
 h.click('close');assert(h.slot.hidden);assert(!h.fallback.hidden);assert.equal(h.slot.children.length,0);
 h.nav.onLine=false;h.click('play');assert.match(h.message.textContent,/internet connection/);assert.equal(h.slot.children.length,0);
 h.nav.onLine=true;h.click('play');h.handlers.offline();assert(h.slot.hidden);assert.match(h.message.textContent,/Offline/);
});
test('local offline-enabled video uses native inline player',()=>{
 const h=harness('video',false);h.click('play');
 assert.equal(h.slot.children[0].tagName,'VIDEO');assert.equal(h.slot.children[0].src,'assets/media/calf.mp4');assert.equal(h.slot.children[0].playsInline,true);
 h.click('close');assert(!h.fallback.hidden);
});
