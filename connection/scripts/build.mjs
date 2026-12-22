import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const files=['index.html','src/model.js','src/pilot.js','src/pilot.css','assets/programme.js','assets/performance.css','assets/player.css','assets/npc.png','assets/apple-touch-icon.png','assets/icon-192.png','assets/icon-512.png','manifest.json'];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.json':'application/json'};
const staticFiles={};const hasher=crypto.createHash('sha256');
for(const f of files){const b=fs.readFileSync(f);hasher.update(b);staticFiles['/'+f]={body:b.toString('base64'),mime:mime[path.extname(f)]}}
const paths=Object.keys(staticFiles);
const hash=hasher.digest('hex').slice(0,16);
const service=fs.readFileSync('src/sw-template.js','utf8').replace('__VERSION__',hash).replace('__FILES__',JSON.stringify(paths));
staticFiles['/sw.js']={body:Buffer.from(service).toString('base64'),mime:mime['.js']};
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.cpSync('drizzle','dist/drizzle',{recursive:true});
fs.writeFileSync('dist/server/index.js',fs.readFileSync('src/model.js','utf8')+'\nconst STATIC='+JSON.stringify(staticFiles)+';\n'+fs.readFileSync('worker/handler.js','utf8'));
console.log('Built private Worker, static shell '+hash);
