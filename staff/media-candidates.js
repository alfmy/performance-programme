'use strict';
(function(){
 // Public media references only; review candidates are never bundled in the player app.
 // Titles/descriptions were checked. Full playback and clinical sign-off are still pending.
 const candidates=Object.freeze([
  Object.freeze({exercise:'calf-standing-floor',kind:'youtube',id:'yZdaBOrwCOg',title:'Double leg calf raise from floor',publisher:'TrackActive',review:'pending',note:'Candidate for floor-based setup only. Check that the demonstration matches the prescribed loading, tempo and insertional range.'}),
  Object.freeze({exercise:'calf-seated-floor',kind:'youtube',id:'M5j_CfIobHE',title:'Seated heel raise',publisher:'Northamptonshire Healthcare NHS Foundation Trust',review:'pending',note:'Candidate for seated setup only. Confirm the demonstrated range and whether the staff-agreed loaded variation is represented.'})
 ]);
 if(typeof module!=='undefined'&&module.exports)module.exports=candidates;
 else globalThis.MediaCandidates=candidates;
})();
