/* Private fictional pilot: platform access boundary plus owner-specific records.
   Never receives real player data. Both UI modes simulate the roles of the same owner. */
const M=globalThis.PilotModel;
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function read(db,user){const row=await db.prepare('SELECT revision,payload FROM rehearsal_state WHERE owner_id=?').bind(user).first();return row?JSON.parse(row.payload):M.seed()}
async function mutate(db,user,event,role,day){
  const old=await read(db,user);
  const next=M.apply(old,event,role,{today:day,now:Date.now()});
  if(next===old)return next;
  let r;
  if(old.revision===0)r=await db.prepare('INSERT OR IGNORE INTO rehearsal_state(owner_id,revision,payload) VALUES(?,?,?)').bind(user,next.revision,JSON.stringify(next)).run();
  else r=await db.prepare('UPDATE rehearsal_state SET revision=?,payload=? WHERE owner_id=? AND revision=?').bind(next.revision,JSON.stringify(next),user,old.revision).run();
  if(!r.meta.changes)throw new Error('Newer data exists. Refresh and resolve this change.');
  return next;
}
export default {async fetch(req,env){
  const u=new URL(req.url);
  // Trust only the hosted private site's platform-provided authenticated identity.
  const owner=req.headers.get('oai-authenticated-user-id');
  if(u.pathname.startsWith('/api/')){
    if(!owner)return json({error:'Sign in to the private pilot first.'},401);
    if(u.pathname==='/api/state'&&req.method==='GET'){
      return json({state:await read(env.DB,owner)});
    }
    if(u.pathname==='/api/event'&&req.method==='POST'){
      if(req.headers.get('origin')!==u.origin)return json({error:'Same-origin requests only'},403);
      try{
        const str=await req.text();if(str.length>4096)return json({error:'Request too large'},413);
        const b=JSON.parse(str);if(!M.dates.includes(b.day)||!['staff','player'].includes(b.role))return json({error:'Invalid test context'},400);
        return json({state:await mutate(env.DB,owner,b.event,b.role,b.day)});
      }catch(e){return json({error:/newer data/i.test(e.message)?'Newer data exists. Refresh and resolve this change.':String(e.message).slice(0,200)},409)}
    }
    return json({error:'Not found'},404);
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405});
  const item=STATIC[u.pathname==='/'?'/index.html':u.pathname];
  if(!item)return new Response('Not found',{status:404});
  // Static shell only; never cache API responses.
  return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(item.body),c=>c.charCodeAt(0)),{headers:{'Content-Type':item.mime,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}};
