/* Generated from the current public, static programme. No athlete inputs are cached. */
const RELEASE = '4b7a0c1389df2dbc';
const CACHE_PREFIX = 'performance-player-shell-';
const CACHE = CACHE_PREFIX + RELEASE;
const PATHS = ["assets/apple-touch-icon.png","assets/config.js","assets/icon-192.png","assets/icon-512.png","assets/icon-maskable-512.png","assets/media.css","assets/media.js","assets/npc.webp","assets/offline.js","assets/performance.css","assets/player.css","assets/player.js","assets/programme.js","assets/sync.js","index.html","manifest.json"];
const urls = PATHS.map(p => new URL(p, self.registration.scope).href);
const entry = new URL('index.html', self.registration.scope).href;
const root = new URL(self.registration.scope).pathname;

async function precache() {
  const cache = await caches.open(CACHE);
  await cache.addAll(urls.map(url => new Request(url, {cache:'reload', credentials:'same-origin'})));
}
async function complete() {
  const cache = await caches.open(CACHE);
  const hits = await Promise.all(urls.map(url => cache.match(url)));
  return hits.every(Boolean);
}

// Safari and other browsers may request only a byte range of a cached local video.
// The cached object is still a complete, public asset; never cache partial responses.
async function mediaRange(response,range,path){
  const body=await response.arrayBuffer(),size=body.byteLength;
  const type=response.headers.get('content-type')||(path.endsWith('.webm')?'video/webm':'video/mp4');
  const match=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  let start,end;
  const headers={'Accept-Ranges':'bytes','Content-Type':type};
  const invalid=()=>new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+size}});
  if(!match||(!match[1]&&!match[2])||size===0)return invalid();
  if(!match[1]){
    const length=Number(match[2]);if(!Number.isSafeInteger(length)||length<=0)return invalid();
    start=Math.max(0,size-length);end=size-1;
  }else{
    start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),size-1):size-1;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return invalid();
  }
  return new Response(body.slice(start,end+1),{status:206,headers:{...headers,'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+size}});
}
self.addEventListener('install', event => {
  // A new release only installs after the entire shell and its illustrations are cached.
  event.waitUntil(precache());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Only serve the generic fixed app shell; do not cache arbitrary URL parameters,
  // responses, form submissions, symptoms, loads or completion data.
  if (req.mode === 'navigate' && (url.pathname === root || url.pathname === root+'index.html')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(entry)) || fetch(req);
    })());
  } else if (urls.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached=await cache.match(url.href);
      if(!cached)return fetch(req);
      const range=req.headers?.get('range');
      return range&&/\.(mp4|webm)$/i.test(url.pathname)?mediaRange(cached,range,url.pathname):cached;
    })());
  }
});
self.addEventListener('message', event => {
  if (event.data?.type === 'APPLY_UPDATE') {
    // Only the explicit update action activates a waiting worker while the app is open.
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (event.data?.type === 'CHECK_OFFLINE' && event.ports[0]) {
    const port = event.ports[0];
    event.waitUntil((async () => {
      let ready = false;
      try {
        ready = await complete();
        // Recover an evicted cache online only when the server still serves this release.
        if (!ready && event.data.repair) {
          const response = await fetch(new URL('sw.js', self.registration.scope), {cache:'no-store'});
          if (response.ok && (await response.text()).includes("const RELEASE = '__RELEASE__';")) {
            await precache();
            ready = await complete();
          }
        }
      } catch (_) {}
      port.postMessage({ready,release:RELEASE});
    })());
  }
});

