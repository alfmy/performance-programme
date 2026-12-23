import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url);
const media=require(join(root,'assets','media.js'));
const mediaPaths=media.cachedLocalPaths();
// Keep first-load offline caching bounded. Larger approved clips can remain online-only.
const fileSizes=mediaPaths.map(p=>statSync(join(root,p)).size);
if(fileSizes.some(n=>n>8*1024*1024)||fileSizes.reduce((a,b)=>a+b,0)>24*1024*1024)
 throw new Error('Offline video exceeds the per-file or total cache budget');
const paths=[
 'assets/apple-touch-icon.png','assets/icon-192.png','assets/icon-512.png',
 'assets/icon-maskable-512.png','assets/npc.webp','assets/offline.js',
 'assets/performance.css','assets/player.css','assets/player.js',
 'assets/programme.js','assets/config.js','assets/sync.js','assets/media.js','assets/media.css','index.html','manifest.json',...mediaPaths
].sort();
const template=readFileSync(join(root,'scripts','offline-sw.template.js'),'utf8');
const hash=createHash('sha256').update(template);
for(const p of paths)hash.update(p+'\0').update(readFileSync(join(root,p)));
const release=hash.digest('hex').slice(0,16);
writeFileSync(join(root,'sw.js'),template.replace('__RELEASE__',release).replace('__PATHS__',JSON.stringify(paths)));
console.log('Offline release '+release+' — '+paths.length+' files precached');
