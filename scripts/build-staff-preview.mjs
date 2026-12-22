// Build owner-only generic review output. Never include these files in the public player release.
import {cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=resolve(process.argv[2]||join(root,'staff-preview-dist'));
if(output===root||root.startsWith(output+'/')||!output.endsWith('/dist')&&!output.endsWith('/staff-preview-dist'))throw new Error('Use a dedicated dist directory');
if(existsSync(output))rmSync(output,{recursive:true});
mkdirSync(output,{recursive:true});
cpSync(join(root,'assets'),join(output,'assets'),{recursive:true});
cpSync(join(root,'staff'),join(output,'staff'),{recursive:true});
const staff=readFileSync(join(root,'staff/index.html'),'utf8')
 .replace('data-preview-url="../index.html"','data-preview-mode="staff" data-preview-url="player/index.html"')
 .replaceAll('../assets/','assets/')
 .replace('href="staff.css"','href="staff/staff.css"')
 .replace('src="templates.js"','src="staff/templates.js"')
 .replace('src="media-candidates.js"','src="staff/media-candidates.js"')
 .replace('src="staff.js"','src="staff/staff.js"')
 .replace('href="../index.html"','href="player/index.html"');
writeFileSync(join(output,'index.html'),staff);
writeFileSync(join(output,'staff/index.html'),readFileSync(join(root,'staff/index.html'),'utf8').replace('data-preview-url="../index.html"','data-preview-mode="staff" data-preview-url="../player/index.html"').replace('href="../index.html"','href="../player/index.html"'));
// Staff-only fictional preview clock. The actual player app continues to use the real date.
// No install manifest or service worker registration on this private review copy.
mkdirSync(join(output,'player'));
cpSync(join(root,'assets'),join(output,'player/assets'),{recursive:true});
const player=readFileSync(join(root,'index.html'),'utf8')
 .replace(/<link rel="manifest"[^>]+>/,'')
 .replace(/<meta name="apple-mobile-web-app-capable"[^>]+>/,'')
 .replace('Performance OS · My programme','Performance OS · Player preview')
 .replace('Checking offline access…','Staff test · fictional entries only')
 .replace('<script src="assets/programme.js"></script>','<script src="assets/programme.js"></script><script src="preview-clock.js"></script>')
 .replace('<script src="assets/offline.js"></script>','')
 .replace('<main id="app"','<div class="preview-strip" style="text-align:center;padding:8px 12px 35px;background:var(--warn-wash);color:var(--warn-ink);font-size:.84rem">Player view · Test date <strong id="previewDate"></strong> · <a href="../" style="color:inherit">Back to staff</a></div><main id="app"');
writeFileSync(join(output,'player/index.html'),player);
writeFileSync(join(output,'player/preview-clock.js'),"'use strict';\n(()=>{const p=globalThis.Programme;const candidate=new URLSearchParams(location.search).get('date');const date=p.dates.includes(candidate)?candidate:p.APPROVED_DATES[0];globalThis.Programme=Object.freeze({...p,dateNow:()=>date});document.getElementById('previewDate').textContent=p.fmt(date,{day:'numeric',month:'short'});})();\n");
console.log('Built private staff and fictional player review in '+output);
