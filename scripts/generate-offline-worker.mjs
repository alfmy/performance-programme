import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const paths=[
 'assets/apple-touch-icon.png','assets/icon-192.png','assets/icon-512.png',
 'assets/icon-maskable-512.png','assets/npc.png','assets/offline.js',
 'assets/performance.css','assets/player.css','assets/player.js',
 'assets/programme.js','index.html','manifest.json'
].sort();
const template=readFileSync(join(root,'scripts','offline-sw.template.js'),'utf8');
const hash=createHash('sha256').update(template);
for(const p of paths)hash.update(p+'\0').update(readFileSync(join(root,p)));
const release=hash.digest('hex').slice(0,16);
writeFileSync(join(root,'sw.js'),template.replace('__RELEASE__',release).replace('__PATHS__',JSON.stringify(paths)));
console.log('Offline release '+release+' — '+paths.length+' files precached');
