'use strict';
(function(){
  // Exercise media is versionable reference data, independent of sets, reps and calendar.
  // Never publish an unreviewed demonstration, even if a public video is available.
  const registry=Object.freeze({
    'calf-standing-floor':Object.freeze({title:'Standing calf raise',art:'standing',video:null}),
    'calf-seated-floor':Object.freeze({title:'Seated calf raise',art:'seated',video:null})
  });
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const validID=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{11}$/.test(x);
  const localPath=x=>typeof x==='string'&&/^assets\/media\/[A-Za-z0-9_-]+\.(mp4|webm)$/.test(x);
  function validate(v,allowDraft=false){
    if(!v||(!allowDraft&&v.review!=='approved')||!v.title)return false;
    if(v.kind==='youtube')return validID(v.id);
    if(v.kind==='video'||v.kind==='animation')return localPath(v.path);
    return false;
  }
  function forExercise(id){return Object.hasOwn(registry,id)?registry[id]:null;}
  function cachedLocalPaths(entries=registry){
    const paths=Object.values(entries).map(e=>e.video).filter(v=>validate(v)&&v.kind!=='youtube'&&v.offline===true).map(v=>v.path);
    return [...new Set(paths)].sort();
  }
  function art(variant,base=''){
    const a=variant==='seated'?'seated':'standing';
    return '<div class="exercise-still '+a+'" role="img" aria-label="Illustrative exercise setup; not a movement demonstration"><img src="'+esc(base)+'assets/npc.webp" alt=""></div>';
  }
  function render(v,fallback,{preview=false,base=''}={}){
    if(!validate(v,preview))return fallback;
    // Do not put an iframe, external image, video src or remote thumbnail in the document
    // until the user expressly presses Play. The local setup remains available.
    const src=v.kind==='youtube'?v.id:v.path;
    const external=v.kind==='youtube';
    return '<div class="exercise-media" data-kind="'+esc(v.kind)+'" data-source="'+esc(src)+'" data-base="'+esc(base)+'" data-title="'+esc(v.title)+'" data-offline="'+(!external&&v.offline===true)+'"><div class="media-fallback">'+fallback+'</div><button type="button" class="media-play" data-media-action="play"><span class="media-play-mark" aria-hidden="true">▶</span> Play demonstration</button><div class="media-player" hidden></div><div class="media-message" role="status" aria-live="polite"></div></div>';
  }
  function renderApproved(mediaId,fallback,base=''){
    const e=forExercise(mediaId);
    return render(e?.video,fallback,{base});
  }
  function renderPreview(v,fallback,base=''){
    return render(v,fallback,{preview:true,base});
  }
  function sourceURL(kind,source,base=''){
    if(kind==='youtube'&&validID(source))return 'https://www.youtube-nocookie.com/embed/'+source+'?playsinline=1&autoplay=1&rel=0';
    if((kind==='video'||kind==='animation')&&localPath(source)&&['','../'].includes(base))return base+source;
    return null;
  }
  function setup(doc,nav,win){
    if(!doc||typeof doc.addEventListener!=='function')return;
    const offline=()=>nav&&nav.onLine===false;
    function elements(root){return {fallback:root.querySelector('.media-fallback'),slot:root.querySelector('.media-player'),play:root.querySelector('.media-play'),message:root.querySelector('.media-message')};}
    function stop(root,message='',focus=false){
      const e=elements(root);
      e.slot.querySelector('video')?.pause();
      e.slot.replaceChildren();e.slot.hidden=true;e.fallback.hidden=false;e.play.hidden=false;e.message.textContent=message;
      if(focus)e.play.focus();
    }
    function play(root){
      const e=elements(root),d=root.dataset,url=sourceURL(d.kind,d.source,d.base);
      if(!url){stop(root,'This demonstration is unavailable. Use the illustration and staff instructions.');return;}
      if(offline()&&(d.kind==='youtube'||d.offline!=='true')){
        stop(root,'Video needs an internet connection. Use the illustration and prescribed instructions.');return;
      }
      // Only one demonstration plays at a time; stop any other open demonstration.
      doc.querySelectorAll('.exercise-media').forEach(r=>{if(r!==root&&!r.querySelector('.media-player').hidden)stop(r);});
      const media=doc.createElement(d.kind==='youtube'?'iframe':'video');
      media.className='media-frame';
      if(d.kind==='youtube'){
        media.title=d.title+' — YouTube demonstration';
        media.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');
        media.setAttribute('allowfullscreen','');
        media.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
      }else{
        media.controls=true;media.playsInline=true;media.preload='metadata';
        media.setAttribute('playsinline','');
        media.setAttribute('aria-label',d.title+' demonstration');
        media.muted=d.kind==='animation';
        if(d.kind==='animation')media.loop=true;
        media.addEventListener('error',()=>stop(root,'Video could not play. Use the illustration and staff instructions.'));
      }
      const close=doc.createElement('button');close.type='button';close.className='media-close';close.dataset.mediaAction='close';close.textContent='Close video';
      e.slot.replaceChildren(media,close);
      if(d.kind==='youtube'){
        // A cross-origin blocked embed cannot be reliably detected from iframe events.
        // Leave an explicit user-controlled alternative directly below the player.
        const link=doc.createElement('a');link.className='media-external';link.href='https://www.youtube.com/watch?v='+d.source;link.target='_blank';link.rel='noopener';link.referrerPolicy='strict-origin-when-cross-origin';link.textContent='Open on YouTube if playback fails';e.slot.append(link);
        e.message.textContent='YouTube opens an external service. Follow your prescribed exercise details, not any video recommendations.';
      }else e.message.textContent='';
      e.fallback.hidden=true;e.play.hidden=true;e.slot.hidden=false;
      media.src=url;
      if(d.kind!=='youtube')Promise.resolve(media.play()).catch(()=>{e.message.textContent='Tap play on the video to start.';});
      close.focus();
    }
    doc.addEventListener('click',ev=>{
      const b=ev.target.closest?.('[data-media-action]');if(!b)return;
      const root=b.closest('.exercise-media');if(!root)return;
      if(b.dataset.mediaAction==='play')play(root);
      else if(b.dataset.mediaAction==='close')stop(root,'',true);
    });
    doc.addEventListener('toggle',ev=>{if(ev.target.tagName==='DETAILS'&&!ev.target.open)ev.target.querySelectorAll('.exercise-media').forEach(r=>stop(r));},true);
    win?.addEventListener('offline',()=>doc.querySelectorAll('.exercise-media').forEach(r=>{
      if(r.dataset.kind==='youtube'||r.dataset.offline!=='true')stop(r,'Offline — use the exercise illustration and instructions.');
    }));
    doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='hidden')doc.querySelectorAll('.exercise-media').forEach(r=>stop(r));});
  }
  const api=Object.freeze({registry,forExercise,validate,cachedLocalPaths,art,renderApproved,renderPreview,sourceURL,setup});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else{globalThis.ExerciseMedia=api;setup(globalThis.document,globalThis.navigator,globalThis.window);}
})();
