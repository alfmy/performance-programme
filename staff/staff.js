'use strict';
(function(){
  const lib=globalThis.TemplateLibrary, programme=globalThis.Programme;
  const root=document.getElementById('view');
  if(!lib||!programme||!root)return;
  const {dates,fmt,md,proposedSchedule,home,PAIN_CEILING}=programme;
  const rows=lib.assignmentRows(programme),byDate=new Map(rows.map(r=>[r.date,r]));
  const months=['2026-12','2027-01'];
  const actual=programme.dateNow();
  let active='review',chosen='insertional',selected=dates.includes(actual)?actual:programme.APPROVED_DATES[0],month=selected.slice(0,7),editing=false,dirty=false,feedback='';
  const drafts=new Map();
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const panel=(name,body)=>'<section class="panel"><h3>'+esc(name)+'</h3>'+body+'</section>';
  const list=a=>'<ul class="plain-list">'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
  const fold=(name,body,sub='')=>'<details class="fold"><summary><span>'+esc(name)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></summary><div class="fold-body">'+body+'</div></details>';
  function evidence(t){
    return t.evidence.map(id=>{
      const s=lib.sources[id];
      return '<details class="source"><summary><span>'+esc(s.authors)+' · '+s.year+'<small>'+esc(s.type)+'</small></span></summary><div class="source-body"><p><strong>'+esc(s.title)+'</strong></p><p>'+esc(s.keyFinding)+'</p><p class="muted"><b>Limitation:</b> '+esc(s.limitation)+'</p>'+(s.locator?'<p class="muted">'+esc(s.locator)+'</p>':'')+'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">Read source (opens new tab)</a></div></details>';
    }).join('');
  }
  function rules(t){
    return '<dl class="rule-list"><dt>Progress</dt><dd>'+esc(t.progress)+'</dd><dt>Hold or regress</dt><dd>'+esc(t.regress)+'</dd><dt>Urgent assessment</dt><dd>'+esc(t.escalation)+'</dd><dt>Isometrics</dt><dd>'+esc(t.isometric)+'</dd></dl>';
  }
  function libraryView(){
    const t=lib.templates[chosen];
    const rail='<aside class="rail" aria-label="Achilles templates"><h2>Achilles tendinopathy</h2>'+Object.entries(lib.templates).map(([k,x])=>'<button type="button" class="variant" data-template="'+k+'" aria-pressed="'+(k===chosen)+'">'+esc(x.title)+'</button>').join('')+'</aside>';
    return '<div class="workspace">'+rail+'<article class="panel template-detail"><div class="topline"><h2>'+esc(t.title)+'</h2><span class="status draft">Draft template</span></div><p class="muted">'+esc(t.target)+' · v'+esc(t.version)+'</p><p>'+esc(t.rationale)+'</p><div class="range"><strong>Range and compression</strong><p>'+esc(t.range)+'</p></div><div class="folds">'+
      fold('Loading options',t.options.map(o=>'<p><strong>'+esc(o.name)+'</strong><br>'+esc(o.why)+'</p>').join('')+'<p class="muted">'+esc(t.loadingNote)+'</p>',t.options.length+' exercises')+
      fold('Progression and regression',(t.coreRules?list(t.coreRules):'')+rules(t))+
      fold('Rehabilitation phases','<p class="muted">Clinical milestones, not automatic week-based progression.</p><ol class="phase-list">'+t.phases.map(p=>'<li><b>'+esc(p.name)+'</b><p>'+esc(p.aim)+'</p><p class="muted">'+esc(p.review)+'</p></li>').join('')+'</ol>',t.phases.length+' phases')+
      fold('Measures to review',list(t.measures))+
      fold('Evidence & rationale','<p class="muted">Sources checked '+esc(t.sourceChecked)+'. Practitioner sign-off pending.</p>'+evidence(t),t.evidence.length+' sources')+
      '</div></article></div>';
  }
  function classify(d){
    const row=byDate.get(d),[type,title]=proposedSchedule(d);
    const club=type==='team'||type==='run'?'Home':type==='club'?'Team':type==='match'?'Match':type==='rest'?'Rest':type==='pending'?'TBC':'';
    return {row,type,title,club,label:row?(row.approved?'Calf':'Draft'):club,kind:row?(row.approved?'approved':'proposed'):type==='match'?'match':type==='pending'?'pending':'club'};
  }
  function calendarView(){
    const days=dates.filter(d=>d.startsWith(month)), first=days[0],last=days[days.length-1];
    // Monday-aligned complete calendar weeks; days outside the programme are not selectable.
    const empty=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7;
    const slots=Array.from({length:empty},()=>'<div class="calendar-empty" aria-hidden="true"></div>');
    for(const d of days){
      const c=classify(d);const details=[fmt(d,{weekday:'long',day:'numeric',month:'long'}),c.row?(c.row.approved?'Approved calf session':'Draft calf session'):c.title,md(d),c.row&&c.club?c.club+' training':''].filter(Boolean).join(', ');
      slots.push('<button type="button" class="calendar-day '+c.kind+(d===selected?' selected':'')+'" data-date="'+d+'" aria-label="'+esc(details)+'" aria-pressed="'+(d===selected)+'" '+(d===actual?'aria-current="date"':'')+'><span class="cal-date">'+Number(d.slice(-2))+(d===actual?'<span class="today-dot" aria-hidden="true"></span>':'')+'</span><span class="cal-event '+c.kind+'">'+esc(c.label)+'</span>'+(c.row&&c.club?'<span class="cal-club">'+esc(c.club)+'</span>':'')+(md(d)?'<small class="cal-md">'+esc(md(d))+'</small>':'')+'</button>');
    }
    while(slots.length%7)slots.push('<div class="calendar-empty" aria-hidden="true"></div>');
    return '<section class="panel calendar-panel"><div class="calendar-top"><div><h2>'+fmt(first,{month:'long',year:'numeric'})+'</h2><span class="muted">'+fmt(first,{day:'numeric',month:'short'})+' – '+fmt(last,{day:'numeric',month:'short'})+'</span></div><div class="calendar-controls"><button class="icon-btn" type="button" data-month="prev" aria-label="Previous month" '+(month===months[0]?'disabled':'')+'>‹</button><button class="today-btn" type="button" data-today>Today</button><button class="icon-btn" type="button" data-month="next" aria-label="Next month" '+(month===months[1]?'disabled':'')+'>›</button></div></div><div class="calendar-grid" aria-label="Programme calendar">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(w=>'<div class="weekday">'+w+'</div>').join('')+slots.join('')+'</div><div class="calendar-legend"><span><i class="legend approved"></i>Calf · approved</span><span><i class="legend proposed"></i>Draft · not assigned</span><span><i class="legend match"></i>Match</span></div></section>';
  }
  function exerciseRows(exercises){
    return exercises.map(x=>'<div class="exercise-row"><div class="exercise-name"><strong>'+esc(x.name)+'</strong><small>'+esc(x.intensity)+'</small></div><strong class="dose-value">'+x.sets+' × '+x.reps+'</strong><div class="dose-detail">'+esc(x.tempo)+' · Rest '+x.rest+' s</div></div>').join('');
  }
  function field(name,value,label,min,max){
    const numeric=min!==undefined;
    return '<label class="draft-field">'+esc(label)+'<input name="'+esc(name)+'" '+(numeric?'type="number" min="'+min+'" max="'+max+'" step="1" inputmode="numeric"':'type="text" maxlength="80"')+' required value="'+esc(value)+'"></label>';
  }
  function editor(row,xs){
    return '<form id="draftForm" class="draft-form"><p class="muted">Prepare a proposed correction. Saving does not change the live player programme.</p>'+xs.map((x,i)=>'<fieldset><legend>'+esc(x.name)+'</legend><div class="edit-grid">'+field(i+'-sets',x.sets,'Sets',1,12)+field(i+'-reps',x.reps,'Reps',1,50)+field(i+'-rest',x.rest,'Rest (s)',0,600)+field(i+'-intensity',x.intensity,'Effort / load')+'<div class="full">'+field(i+'-tempo',x.tempo,'Tempo')+'</div></div></fieldset>').join('')+'<div class="draft-actions"><button class="staff-primary" type="submit">Save draft</button><button class="staff-secondary" type="button" data-cancel>Cancel</button></div></form>';
  }
  function detailView(){
    const c=classify(selected),row=c.row,xs=drafts.get(selected)||row?.exercises||[];
    const context=[md(selected),c.club?proposedSchedule(selected)[1]:null].filter(Boolean).join(' · ');
    const date=fmt(selected,{weekday:'long',day:'numeric',month:'long'});
    let body;
    if(row){
      body='<div class="session-label"><h3>Calf strength</h3><span class="status '+(row.approved&&!drafts.has(selected)?'approved':'')+'">'+(row.approved?(drafts.has(selected)?'Original approved · correction pending':'Approved'):'Draft · not assigned')+'</span></div>'+
      (editing?editor(row,xs):'<div class="exercise-list">'+exerciseRows(xs)+'</div><p class="session-context">'+esc(row.context)+'</p>'+
      ('<button class="staff-primary" type="button" data-edit>'+(row.approved?'Prepare correction':'Edit draft')+'</button>'+(drafts.has(selected)?'<button class="staff-secondary reset-draft" type="button" data-reset>Restore original '+(row.approved?'prescription':'draft')+'</button>':''))+
      (drafts.has(selected)?'<p class="muted">Local draft changes · not published</p>'+ (row.approved?fold('Currently published prescription',exerciseRows(row.exercises)):''):''));
    }else{
      body='<div class="empty-session"><h3>'+esc(c.title)+'</h3><p>'+esc(proposedSchedule(selected)[2])+'</p></div>';
    }
    const team=home[selected]?fold('Club winter programme',home[selected].map(([a,b])=>'<p><strong>'+esc(a)+'</strong><br>'+esc(b)+'</p>').join('')):'';
    return '<section class="panel session-panel" aria-label="Selected session"><div class="detail-title"><h2 tabindex="-1" id="selectedDate">'+esc(date)+'</h2>'+(context?'<p class="muted">'+esc(context)+'</p>':'')+'</div><div class="session-body">'+body+'</div><div class="folds">'+team+fold('Programme rules','<p><strong>Agreed pain ceiling: '+PAIN_CEILING+'/10</strong></p>'+list(lib.templates.insertional.coreRules)+'<p class="muted">Individual limit, not a medical clearance test. No staff alert is sent.</p>'+rules(lib.templates.insertional),PAIN_CEILING+'/10 · clinical review')+fold('Four-stage progression','<ol class="phase-list">'+lib.templates.insertional.phases.map(p=>'<li><b>'+esc(p.name)+'</b><p>'+esc(p.aim)+'</p><p class="muted">'+esc(p.review)+'</p></li>').join('')+'</ol>','Stage 2 · current plan')+fold('Clinical rationale & evidence','<p>'+esc(lib.templates.insertional.range)+'</p>'+evidence(lib.templates.insertional),'4 sources')+'</div><p class="feedback" role="status">'+esc(feedback)+'</p></section>';
  }
  function revisionText(){
 return 'Performance OS — insertional Achilles: proposed programme changes (not yet published)\n'+[...drafts.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([date,xs])=>date+' ('+(byDate.get(date).approved?'correction to assigned session':'proposed session')+')\n'+xs.map(x=>x.name+': '+x.sets+' × '+x.reps+'; '+x.intensity+'; '+x.tempo+'; rest '+x.rest+' s').join('\n')).join('\n\n')+'\n\nPlease review and publish only clinician-approved changes.';
}
function reviewView(){
    const approved=rows.filter(r=>r.approved).length,pending=rows.length-approved;
    return '<div class="programme-bar"><div><h2>Insertional Achilles</h2><p class="muted">Individual programme · 21 Dec – 31 Jan</p></div><div class="programme-actions"><span class="approved-count">'+approved+' approved</span><button class="review-button" type="button" data-review>'+pending+' to review</button></div></div>'+
      '<div class="calendar-layout">'+calendarView()+detailView()+'</div>'+(drafts.size?'<section class="panel changes-panel"><h3>Proposed corrections ('+drafts.size+')</h3><p class="muted">Copy these changes into our chat for review and release to the same player link. No changes are published from this preview.</p><textarea id="changeSummary" readonly rows="5" aria-label="Proposed programme corrections">'+esc(revisionText())+'</textarea><button type="button" class="staff-secondary" data-copy>Copy proposed changes</button><p class="feedback" id="copyFeedback" role="status"></p></section>':'');
  }
  function mediaView(){
    const m=globalThis.ExerciseMedia,candidates=globalThis.MediaCandidates||[];
    if(!m)return panel('Exercises','<p>Media library unavailable.</p>');
    return '<div class="programme-bar"><div><h2>Exercise library</h2><p class="muted">2 demonstrations awaiting review</p></div></div><div class="media-grid">'+candidates.map(c=>{
      const e=m.forExercise(c.exercise);
      return '<section class="panel media-review"><div class="topline"><h3>'+esc(e.title)+'</h3><span class="status">Approval pending</span></div><p class="muted">'+esc(c.publisher)+'</p>'+m.renderPreview(c,m.art(e.art,'../'),'../')+fold('Review details','<p>'+esc(c.note)+'</p><p>Player media: current illustration. Confirm equipment, range and movement quality before approval. YouTube requires internet access.</p>')+'</section>';
    }).join('')+'</div>';
  }
  function render(focus){
    document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-current',x.dataset.view===active?'page':'false'));
    root.removeAttribute?.('aria-busy');
    const preview=document.getElementById('athletePreview');const url=document.documentElement?.dataset?.previewUrl;if(preview&&url)preview.href=url+(document.documentElement.dataset.previewMode==='staff'?'?date='+selected:'');
    root.innerHTML=active==='library'?libraryView():active==='review'?reviewView():mediaView();
    if(focus){root.querySelector(focus)?.focus();}
  }
  function mayLeave(){return !editing||!dirty||window.confirm('Discard unsaved draft edits?');}
  function select(d){if(!mayLeave())return;selected=d;month=d.slice(0,7);editing=false;dirty=false;feedback='';render(typeof matchMedia==='function'&&matchMedia('(max-width:850px)').matches?'#selectedDate':'[data-date="'+d+'"]');}
  document.addEventListener('click',e=>{
    const nav=e.target.closest('button[data-view]'),template=e.target.closest('button[data-template]'),b=e.target.closest('button');
    if(nav&&['library','review','media'].includes(nav.dataset.view)){if(!mayLeave())return;dirty=false;active=nav.dataset.view;editing=false;feedback='';render();return;}
    if(template&&Object.hasOwn(lib.templates,template.dataset.template)){active='library';chosen=template.dataset.template;render('[data-template="'+chosen+'"]');return;}
    if(!b||b.disabled)return;
    const ds=b.dataset;
    if(ds.date&&dates.includes(ds.date)){select(ds.date);return;}
    if(ds.month){const m=months[months.indexOf(month)+(ds.month==='next'?1:-1)];if(m)select(dates.find(d=>d.startsWith(m)));return;}
    if('today' in ds){select(dates.includes(actual)?actual:programme.APPROVED_DATES[0]);return;}
    if('review' in ds){const pending=rows.filter(r=>!r.approved);const next=pending.find(r=>r.date>selected)||pending[0];if(next)select(next.date);return;}
    if('edit' in ds&&byDate.has(selected)){editing=true;dirty=false;feedback='';render('#draftForm input');return;}
    if('cancel' in ds){if(!mayLeave())return;editing=false;dirty=false;render('[data-edit]');return;}
    if('copy' in ds){const field=document.getElementById('changeSummary'),msg=document.getElementById('copyFeedback');if(navigator.clipboard?.writeText){navigator.clipboard.writeText(revisionText()).then(()=>{msg.textContent='Copied. Paste into our chat to request publication.'}).catch(()=>{field.focus();field.select();msg.textContent='Select and copy the text manually.'})}else{field.focus();field.select();msg.textContent='Select and copy the text manually.'}return;}
    if('reset' in ds){drafts.delete(selected);dirty=false;editing=false;feedback='Original draft restored.';render('[data-edit]');}
  });
  document.addEventListener('input',e=>{if(editing&&e.target.closest?.('#draftForm'))dirty=true;});
  document.addEventListener('submit',e=>{
    if(e.target.id!=='draftForm')return;e.preventDefault();
    let row=byDate.get(selected);if(!row||!editing)return;
    if(!e.target.reportValidity())return;
    const data=new FormData(e.target);
    const xs=row.exercises.map((x,i)=>({...x,sets:Number(data.get(i+'-sets')),reps:Number(data.get(i+'-reps')),rest:Number(data.get(i+'-rest')),intensity:String(data.get(i+'-intensity')).trim(),tempo:String(data.get(i+'-tempo')).trim()}));
    if(xs.some(x=>!Number.isInteger(x.sets)||x.sets<1||x.sets>12||!Number.isInteger(x.reps)||x.reps<1||x.reps>50||!Number.isInteger(x.rest)||x.rest<0||x.rest>600||!x.intensity||!x.tempo)){feedback='Check the prescription fields.';const message=root.querySelector('.feedback');if(message)message.textContent=feedback;return;}
    drafts.set(selected,xs);editing=false;dirty=false;feedback='Draft saved for this preview only.';render('[data-edit]');
  });
  render();
})();
