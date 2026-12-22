import fs from 'node:fs';
fs.mkdirSync('assets',{recursive:true});
for(const f of ['performance.css','player.css','npc.png','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png','programme.js'])fs.copyFileSync('../assets/'+f,'assets/'+f);
