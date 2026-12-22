'use strict';
(function(){
  // General clinical reference information only. No person-specific health information.
  const sourceChecked='2026-12-21';
  const sources={
    barcelona:{
      authors:'Cook et al. (eds.)',year:2021,title:'Tendon injuries in football players: FC Barcelona tendon guide',type:'Expert guide · football context',
      url:'https://sportdoctorlondon.com/wp-content/uploads/2023/10/FCB-Tendon-Guide-2021.pdf',
      keyFinding:'Integrate progressive tendon loading with football exposure, symptom response and recovery. Achilles chapter discusses both slow resistance and energy-storage loading.',
      limitation:'Expert synthesis, not a trial of this exact programme in elite football. Clinical experience is used where evidence is limited.',
      locator:'Load management and Achilles chapters (PDF pp. 32–33, 53–59).'
    },
    beyer:{
      authors:'Beyer et al.',year:2015,title:'Heavy slow resistance versus eccentric training as treatment for Achilles tendinopathy',type:'Randomised trial · midportion',
      url:'https://pubmed.ncbi.nlm.nih.gov/26018970/',doi:'10.1177/0363546515584760',
      keyFinding:'In 58 people with chronic midportion tendinopathy, both 12-week resistance approaches improved pain and function; improvements persisted at 52 weeks.',
      limitation:'Not an insertional-specific study or an elite-football protocol. It does not validate our individual dates, effort target or modified repetition progression.'
    },
    pringels:{
      authors:'Pringels et al.',year:2025,title:'Effectiveness of reducing tendon compression in the rehabilitation of insertional Achilles tendinopathy',type:'Randomised trial · insertional',
      url:'https://pubmed.ncbi.nlm.nih.gov/40011018/',doi:'10.1136/bjsports-2024-109138',
      keyFinding:'42 sport-active adults were randomised. At 12 and 24 weeks, compression-limited rehabilitation produced greater VISA-A improvements (between-group differences 12.9 and 10.4 points).',
      limitation:'Small sample, mainly middle-aged sport-active adults rather than elite footballers. The intervention combined multiple components; no isolated component or specific player load is proven by this trial.'
    },
    cpg:{
      authors:'Chimenti et al.',year:2024,title:'Achilles pain, stiffness, and muscle power deficits: midportion Achilles tendinopathy revision',type:'Clinical practice guideline · midportion',
      url:'https://pubmed.ncbi.nlm.nih.gov/39611662/',doi:'10.2519/jospt.2024.0302',
      keyFinding:'Supports appropriately tolerated tendon-loading exercise for midportion tendinopathy and individualised clinical management.',
      limitation:'Scope is midportion Achilles. Do not apply range recommendations to insertional symptoms without clinical judgement.'
    },
    isometrics:{
      authors:'van der Vlist et al.',year:2020,title:'Isometric exercises do not provide immediate pain relief in Achilles tendinopathy',type:'Quasi-randomised trial · midportion',
      url:'https://pubmed.ncbi.nlm.nih.gov/32474979/',doi:'10.1111/sms.13728',
      keyFinding:'No immediate analgesic advantage was detected after isometric exercise compared with isotonic exercise or rest in this study.',
      limitation:'Examined immediate response in chronic midportion tendinopathy. It does not rule out using isometrics as a clinically selected loading exercise.'
    }
  };
  const sharedPhases=[
    {name:'Symptom management',aim:'Identify tolerable loading and monitor response alongside football exposure.',review:'Clinician confirms irritability, diagnosis, range and safe starting load.'},
    {name:'Strength capacity',aim:'Progress controlled resistance according to the agreed range and individual capacity.',review:'Review performed load, repetitions, symptoms and next-morning response; not elapsed days alone.'},
    {name:'Energy storage',aim:'Develop tolerance for faster stretch-shortening demands when clinically appropriate.',review:'Staff review strength, function and previous response before exposing the athlete to additional hops or plyometrics.'},
    {name:'Football exposure',aim:'Integrate capacity with running, acceleration, deceleration and match demands.',review:'Staff assess symptoms, capacity, current football exposure and performance together. No automatic return-to-play clearance.'}
  ];
  const commons={
    version:'0.1.0-draft',status:'Draft · practitioner review required',assignable:false,sourceChecked,
    phases:sharedPhases,
    progress:'The clinician decides whether to maintain, progress or regress based on symptoms, functional capacity, execution, next-morning response and total football load.',
    regress:'Worsening symptoms, uncertain recovery or pain above the individual agreed ceiling trigger a hold and staff review; no automatic exercise substitution.',
    escalation:'Sudden severe pain, a pop or new loss of push-off strength requires stopping and prompt assessment.',
    isometric:'An isometric exercise is an option only if individually prescribed. It is not guaranteed to reduce Achilles pain.',
    measures:['VISA-A at appropriate review intervals','Morning pain/stiffness and loading response','Calf strength and endurance with standardised methods','Football exposure (minutes, running, accelerations/decelerations)']
  };
  const templates={
    insertional:{...commons,version:'0.2.0-draft',id:'achilles-insertional',
      coreRules:['Flat floor for calf raises throughout active loading; never drop the heel below floor level.','Avoid static calf stretching and deep ankle dorsiflexion during active rehabilitation.','Keep discomfort tolerable; 5/10 is the agreed individual upper ceiling, not a target. Stop and review if above it or symptoms worsen. Morning heel pain or stiffness must be no worse the following day.','Restore range only in Stage 4 with explicit staff approval.'],
      phases:[
        {name:'Pain relief & isometrics',aim:'If irritable or walking is painful: double-leg mid-range calf raise hold on flat floor. 5 × 30–45 s, 2 min rest, daily or before field work if individually assigned.',review:'Advance when walking pain settles and morning stiffness improves; confirm with staff. Isometrics are not guaranteed analgesia.'},
        {name:'Heavy slow resistance (HSR)',aim:'Flat-floor straight-knee and seated or slight (~15°) knee-bend raises. 3 s up, 3 s down; no bouncing. Aim for 3 sessions per week, at least 48 h apart, subject to football load.',review:'Progress 3–4 sets from double-leg bodyweight 12–15 reps to single-leg bodyweight 12–15 reps, then external load toward 6–8 reps. Advance only after single-leg heavy sets have minimal next-day response and staff review.'},
        {name:'Energy storage & plyometrics',aim:'If staff approve: 2 sessions per week alongside HSR, 3–4 × 10–20 contacts. Double-leg pogos → single-leg pogos → low-level multidirectional hops and deceleration; flat ground and quiet landings.',review:'Progress only if next-day tendon symptoms do not flare and football exposure has been reviewed.'},
        {name:'Return to sport & full range',aim:'Gradually reintroduce sprints, cutting and sport-specific drills. Later, restore functional dorsiflexion gradually (incline or slight step-edge only when symptoms settle and staff approve).',review:'Clinician-led review of symptoms, strength, capacity and football load; no automatic return-to-play clearance.'}
      ],title:'Insertional Achilles',target:'Achilles insertion at the calcaneus',
      rationale:'Develop tensile loading capacity while managing compression at the tendon attachment, integrating football exposure.',
      range:'Use flat-floor calf raises and do not drop the heel below floor level. Avoid static calf stretching and deep ankle dorsiflexion during active rehab. Restore range only in Stage 4 with staff approval; review footwear and heel lifts with staff.',
      options:[{name:'Standing calf raise',why:'Controlled loading with the knee more extended; use clinician-agreed flat range.'},{name:'Seated calf raise',why:'Controlled plantar-flexor loading with the knee bent; use clinician-agreed flat range.'}],
      evidence:['barcelona','pringels','beyer','isometrics'],
      loadingNote:'The three December HSR sessions retain the agreed 3 × 15 prescription. The 4-stage framework and 5/10 ceiling are the club-approved individual plan, not an exact replication of the insertional trial. January sessions and stage transitions require staff approval.'},
    midportion:{...commons,id:'achilles-midportion',title:'Midportion Achilles',target:'Achilles tendon above its insertion',
      rationale:'Develop calf and tendon capacity using appropriately tolerated progressive loading; adapt the volume and range to presentation and football demands.',
      range:'Use the clinician-agreed starting range and expand as tolerated. Do not automatically transfer insertional range restrictions, or prescribe maximal range from the outset.',
      options:[{name:'Standing calf raise',why:'A controlled calf-loading option with the knee more extended; select load and range individually.'},{name:'Seated calf raise',why:'A complementary controlled plantar-flexor loading option with the knee bent.'}],
      evidence:['barcelona','beyer','cpg','isometrics'],
      loadingNote:'HSR is one evidence-supported approach, not the only option. The midportion template does not inherit the current insertional player prescription.'}
  };
  function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o;}
  function assignmentRows(programme){
    return programme.dates
      .filter(d=>programme.proposedIdsFor(d).length)
      .map(date=>{
        const exercises=programme.proposedIdsFor(date).map(id=>{
          const x=programme.exercises[id];return {name:x.name,sets:x.sets,reps:x.reps,tempo:x.tempo,rest:x.rest,intensity:x.intensity};
        });
        const status=programme.isAssigned(date)?'Approved for this generic programme':'Review required';
        const md=programme.md(date);
        const context=programme.proposedSchedule(date)[0]==='team'?'Replaces team calf raises; no duplication.':md==='MD+1'?'Review match minutes, symptoms and recovery before assigning.':md?'Review football load and recovery.':'Review overall loading.';
        return {date,md,status,approved:programme.isAssigned(date),context,exercises};
      });
  }
  const api=freeze({sourceChecked,sources,templates,assignmentRows});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else globalThis.TemplateLibrary=api;
})();
