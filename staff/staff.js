'use strict';
(function(){
  const lib=globalThis.TemplateLibrary, programme=globalThis.Programme;
  const root=document.getElementById('view');
  if(!lib||!programme||!root)return;
  let active=document.documentElement?.dataset?.initialView==='media'?'media':'library',chosen='insertional';
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const panel=(name,body)=>'<section class="panel"><h3>'+esc(name)+'</h3>'+body+'</section>';
  const list=a=>'<ul class="plain-list">'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
  function evidence(t){
    return t.evidence.map(id=>{
      const s=lib.sources[id];
      return '<details class="source"><summary><span>'+esc(s.authors)+' · '+s.year+'<small>'+esc(s.type)+'</small></span></summary><div class="source-body"><p><strong>'+esc(s.title)+'</strong></p><p>'+esc(s.keyFinding)+'</p><p class="muted"><b>Limitation:</b> '+esc(s.limitation)+'</p>'+(s.locator?'<p class="muted">'+esc(s.locator)+'</p>':'')+'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">Read source (opens new tab)</a></div></details>';
    }).join('');
  }
  function libraryView(){
    const t=lib.templates[chosen];
    const rail='<aside class="rail" aria-label="Achilles templates"><h2>Achilles tendinopathy</h2>'+Object.entries(lib.templates).map(([k,x])=>'<button type="button" class="variant" data-template="'+k+'" aria-pressed="'+(k===chosen)+'">'+esc(x.title)+'<small>Evidence-informed draft</small></button>').join('')+'</aside>';
    return '<div class="workspace">'+rail+'<article><section class="panel"><div class="topline"><h2>'+esc(t.title)+'</h2><span class="status draft">Draft template</span></div><p class="muted">'+esc(t.target)+' · v'+esc(t.version)+'</p><p>'+esc(t.rationale)+'</p><div class="range"><strong>Range and compression</strong><p>'+esc(t.range)+'</p></div></section>'+
      panel('Loading options',t.options.map(o=>'<p><strong>'+esc(o.name)+'</strong><br>'+esc(o.why)+'</p>').join('')+'<p class="muted note">'+esc(t.loadingNote)+'</p>')+
      panel('Progression and regression','<dl class="rule-list"><dt>Progress</dt><dd>'+esc(t.progress)+'</dd><dt>Hold or regress</dt><dd>'+esc(t.regress)+'</dd><dt>Urgent assessment</dt><dd>'+esc(t.escalation)+'</dd><dt>Isometrics</dt><dd>'+esc(t.isometric)+'</dd></dl>')+
      panel('Evidence &amp; rationale','<p class="muted">Sources checked '+esc(t.sourceChecked)+'. Practitioner sign-off pending. Open a reference for its application and limitations.</p>'+evidence(t))+
      panel('Rehabilitation phases','<p class="muted">Clinical milestones, not automatic week-based progression.</p><ol class="phase-list">'+t.phases.map(p=>'<li><b>'+esc(p.name)+'</b><p>'+esc(p.aim)+'</p><p class="muted">'+esc(p.review)+'</p></li>').join('')+'</ol>')+
      panel('Measures to review',list(t.measures))+'</article></div>';
  }
  function assignmentCard(rows,title,desc){
    return panel(title,'<p class="muted">'+esc(desc)+'</p><ul class="assignment-list">'+rows.map(r=>{
      const dose=r.exercises.map(x=>x.name+' · '+x.sets+' × '+x.reps).join('; ');
      const shared=r.exercises[0];
      return '<li class="assignment"><div class="date"><strong>'+esc(programme.fmt(r.date,{day:'numeric',month:'short'}))+'</strong><span>'+esc(r.md||'Recovery / break')+'</span></div><div><p class="dose"><strong>'+esc(dose)+'</strong></p><p class="context">'+esc(shared.intensity+' · '+shared.tempo+' · '+shared.rest+' s rest')+'</p><p class="context">'+esc(r.context)+'</p></div><span class="status '+(r.approved?'approved':'')+'">'+esc(r.approved?'Approved':'Review required')+'</span></li>';
    }).join('')+'</ul>');
  }
  function reviewView(){
    const rows=lib.assignmentRows(programme),approved=rows.filter(r=>r.approved),drafts=rows.filter(r=>!r.approved);
    return '<section class="panel"><div class="topline"><h2>Insertional Achilles · current plan</h2><span class="status draft">Read-only review</span></div><p>Approved December assignments are separated from proposed January blocks. Approval here refers to the generic prescription; it is not medical clearance.</p><div class="summary-grid"><div class="metric"><b>'+approved.length+'</b><span>Approved sessions</span></div><div class="metric"><b>'+drafts.length+'</b><span>Awaiting review</span></div><div class="metric"><b>'+programme.PAIN_CEILING+'/10</b><span>Agreed pain ceiling</span></div></div><p class="muted">This is the local agreed ceiling for the current programme, not a universal threshold or a readiness test. No staff alert is sent. Dates and doses cannot be approved from this preview.</p></section>'+
    '<div class="review-cols">'+assignmentCard(approved,'December · approved','Fixed dates. Individual HSR replaces club calf work on 28 December.')+assignmentCard(drafts,'January · review required','Staff must review individual dates, progressions and match load before assigning. These are not available to the player.')+'</div>'+
    panel('Confirmed fixtures',list(programme.MATCHES.filter(d=>d.startsWith('2027-01')).map(d=>programme.fmt(d,{weekday:'short',day:'numeric',month:'short'}))));
  }
  function mediaView(){
    const m=globalThis.ExerciseMedia,candidates=globalThis.MediaCandidates||[];
    if(!m)return panel('Exercise media','<p>Media library unavailable.</p>');
    return '<section class="panel"><div class="topline"><h2>Exercise media</h2><span class="status draft">Staff review</span></div><p>Preview external demonstrations without assigning them to a player. The player app uses the current illustrations until a video is explicitly approved.</p><p class="muted">Confirm exercise variation, equipment, range and movement quality. Videos are not prescriptions. YouTube requires an internet connection; it is loaded only when you tap play.</p></section><div class="media-grid">'+candidates.map(c=>{
      const e=m.forExercise(c.exercise);
      return '<section class="panel media-review"><div class="topline"><h3>'+esc(e.title)+'</h3><span class="status">Approval pending</span></div><p class="muted">'+esc(c.publisher)+' · '+esc(c.title)+'</p>'+m.renderPreview(c,m.art(e.art,'../'),'../')+'<p class="muted">'+esc(c.note)+'</p><p class="note"><strong>Player media:</strong> Current illustration</p></section>';
    }).join('')+'</div><section class="panel"><h3>Future club video</h3><p>Use a short clinician-reviewed MP4 or WebM, filmed with permission. The library supports local video and animation, with optional offline caching. Nothing can be uploaded or approved in this read-only preview.</p></section>';
  }
  function render(focus){
    document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-current',x.dataset.view===active?'page':'false'));
    root.innerHTML=active==='library'?libraryView():active==='review'?reviewView():mediaView();
    if(focus){const target=root.querySelector('[data-template="'+chosen+'"]');if(target)target.focus();}
  }
  document.addEventListener('click',e=>{
    const nav=e.target.closest('button[data-view]'),template=e.target.closest('button[data-template]');
    if(nav&&['library','review','media'].includes(nav.dataset.view)){active=nav.dataset.view;render();}
    if(template&&Object.hasOwn(lib.templates,template.dataset.template)){active='library';chosen=template.dataset.template;render(true);}
  });
  render();
})();
