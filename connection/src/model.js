/* Shared deterministic rules. No credentials, real records or clinical decisions outside explicit rules. */
(function(root){
  const dates=['2026-12-22','2026-12-25','2026-12-28','2027-01-01','2027-01-07','2027-01-11','2027-01-19','2027-01-21','2027-01-27'];
  const names={standing:'Standing calf raise',seated:'Seated calf raise'};
  const dateOK=d=>dates.includes(d);
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function seed(){
    const plan={};
    dates.forEach((d,i)=>plan[d]={version:1,approved:i<3,sets:i===8?4:3,reps:i<3?15:i<6?12:i<8?10:8,rest:150,effort:'7–8/10',tempo:'3 sec up · 3 sec down'});
    return {revision:0,plan,records:{},seen:[],audit:[]};
  }
  function clone(x){return JSON.parse(JSON.stringify(x))}
  function assert(ok,error){if(!ok)throw new Error(error)}
  function integer(v,a,b){return Number.isInteger(v)&&v>=a&&v<=b}
  function assess(c,recoveryRequired){
    if(c?.red==='yes')return 'urgent';
    if(c?.red==='no'&&integer(c.pain,0,10)&&c.pain>5)return 'pain-ceiling';
    if(c?.red!=='no'||!integer(c.pain,0,10)||!['same','worse','walking-pain','unsure'].includes(c.change))return 'incomplete';
    if(c.change!=='same')return 'symptom-change';
    if(recoveryRequired&&!['yes','no','unsure','missed'].includes(c.recovery))return 'incomplete';
    if(recoveryRequired&&!['yes','missed'].includes(c.recovery))return 'recovery';
    return 'go';
  }
  function nextSet(record){
    if(!record||record.status!=='started')return null;
    const p=record.prescription, n=record.sets.length;
    return n>=p.sets*2?null:{exercise:n<p.sets?'standing':'seated',number:n%p.sets+1};
  }
  function apply(state,event,role,clock){
    assert(event&&typeof event==='object'&&typeof event.id==='string'&&/^[a-zA-Z0-9_-]{20,80}$/.test(event.id),'Invalid event');
    if(state.seen.includes(event.id))return state;
    const {type,date}=event;
    assert(dateOK(date),'This is not a programme date');
    assert(Number.isFinite(event.at)&&Math.abs(event.at-clock.now)<=172800000,'Event time is outside the sync window');
    assert(state.revision===event.revision,'Newer data exists. Refresh and resolve this change.');
    const s=clone(state), p=s.plan[date], r=s.records[date];
    if(type==='publish'){
      assert(role==='staff','Staff permission required');
      assert(date>=clock.today&&!r,'An ongoing or past session cannot be edited');
      assert(event.confirmed===true,'Explicit practitioner review required');
      assert(integer(event.sets,1,6)&&integer(event.reps,1,30)&&integer(event.rest,60,300),'Invalid prescription');
      assert(['6–7/10','7–8/10'].includes(event.effort),'Select an agreed effort');
      s.plan[date]={...p,version:p.version+1,approved:true,sets:event.sets,reps:event.reps,rest:event.rest,effort:event.effort};
    }else{
      assert(role==='player','Player permission required');
      assert(date===clock.today||clock.allowPrevious===true&&date===clock.previous,'Session is not assigned for this date');
      assert(p.approved,'Not assigned');
      if(type==='check'){
        assert(!r,'Session already started or paused');
        assert(event.version===p.version,'Programme updated. Reopen the session before loading.');
        const needs=dates.some(d=>d<date&&s.plan[d].approved);
        const decision=assess(event.check,needs);
        assert(decision!=='incomplete','Complete the required check-in');
        const c=event.check;
        s.records[date]={date,status:decision==='go'?'started':'held',reason:decision,check:{red:c.red,pain:integer(c.pain,0,10)?c.pain:null,change:c.change||null,recovery:c.recovery||null},prescription:clone(p),sets:[],lastAt:event.at};
      }else if(type==='log'){
        assert(r&&r.status==='started','Session is not open for loading');
        const n=nextSet(r);
        assert(n&&event.exercise===n.exercise,'Exercise is out of sequence');
        assert(integer(event.reps,1,r.prescription.reps)&&Number.isFinite(event.weight)&&event.weight>=0&&event.weight<=500,'Invalid reps or weight');
        assert(integer(event.pain,0,5),'Pain exceeds agreed ceiling. Pause the session.');
        assert(event.at>=r.lastAt+(r.sets.length?r.prescription.rest*1000:0),'Rest is not complete');
        r.sets.push({exercise:n.exercise,set:n.number,reps:event.reps,weight:event.weight,pain:event.pain,at:event.at});
        r.lastAt=event.at;
        if(!nextSet(r))r.status='done';
      }else if(type==='hold'){
        assert(r&&r.status==='started','No active session to pause');
        assert(event.reason==='manual-stop'||integer(event.pain,6,10),'Invalid reason');
        r.status='held';r.reason=event.reason==='manual-stop'?'manual-stop':'pain-ceiling';r.reportedPain=integer(event.pain,6,10)?event.pain:null;r.lastAt=event.at;
      }else throw new Error('Unsupported action');
    }
    s.revision++;
    s.seen.push(event.id);
    // One small audit entry per accepted event. Immutable IDs make retries idempotent.
    s.audit.push({date,type,version:s.plan[date].version,at:event.at,receivedAt:clock.now,role});
    assert(JSON.stringify(s).length<=45000,'Store limit reached; contact administrator');
    return s;
  }
  function playerView(s){
    const c=clone(s);
    for(const d of dates)if(!c.plan[d].approved)c.plan[d]={approved:false,version:c.plan[d].version};
    c.audit=[];return c;
  }
  const api={dates,names,seed,apply,assess,nextSet,playerView};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PilotModel=api;
})(globalThis);
