(() => {
  'use strict';
  const status=document.getElementById('offlineStatus');
  const update=document.getElementById('updateProgramme');
  if(!status||!update)return;
  let registration=null,ready=false,checking=false,updating=false,cachedRelease=null,forced=false;
  function paint(){
    if(!navigator.onLine){status.textContent=ready?'Offline · saved programme. Reconnect to check for changes.':'Offline · programme not fully downloaded.'}
    else if(registration?.waiting){status.textContent='Programme update ready.'}
    else if(ready){status.textContent='Available offline'}
    else if(checking){status.textContent='Preparing offline access…'}
    else{status.textContent='Online · offline access not ready'}
    status.hidden=navigator.onLine&&!updating&&!registration?.waiting;
    update.hidden=!(registration?.waiting&&navigator.onLine);
    // Apply by itself, but never once a check-in or session has begun.
    if(!updating&&registration?.waiting&&navigator.onLine&&window.canAutoUpdate?.())apply();
  }
  function apply(){
    updating=true;update.disabled=true;status.textContent='Updating programme…';
    registration.waiting.postMessage({type:'APPLY_UPDATE'});
  }
  function check(worker,repair){
    if(!worker){ready=false;checking=false;paint();return}
    const channel=new MessageChannel();
    checking=true;paint();
    const timeout=setTimeout(()=>{channel.port1.close();checking=false;paint()},10000);
    channel.port1.onmessage=e=>{
      clearTimeout(timeout);channel.port1.close();
      ready=e.data?.ready===true;cachedRelease=e.data?.release||null;
      checking=false;paint();
    };
    worker.postMessage({type:'CHECK_OFFLINE',repair},[channel.port2]);
  }
  function refresh(){
    if(!registration){paint();return}
    check(navigator.serviceWorker.controller||registration.active,navigator.onLine);
    if(navigator.onLine)registration.update().catch(()=>{});
  }
  function watch(r) {
    r.addEventListener('updatefound',()=>{
      const worker=r.installing;
      if(worker)worker.addEventListener('statechange',()=>{paint();if(worker.state==='activated')refresh()});
    });
  }
  window.addEventListener('online',refresh);
  window.addEventListener('offline',()=>{paint();if(registration)check(navigator.serviceWorker.controller||registration.active,false)});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});
  update.addEventListener('click',()=>{
    if(!registration?.waiting||!navigator.onLine)return;
    if(!window.confirm('Update the programme now? This reloads the app and clears entries from the open session. Finish your session first if needed.'))return;
    forced=true;
    apply();
  });
  if(!('serviceWorker' in navigator)){
    status.textContent='Offline access not supported on this browser.';return;
  }
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(updating&&(forced||(window.canAutoUpdate?.()??true))){window.location.reload();return}
    refresh();
  });
  checking=true;paint();
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(r=>{
    registration=r;watch(r);paint();
    if(r.active)refresh();
    else navigator.serviceWorker.ready.then(active=>{registration=active;refresh()});
  }).catch(()=>{checking=false;paint()});
})();
