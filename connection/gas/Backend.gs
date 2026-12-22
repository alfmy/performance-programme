/*
 * Isolated Apps Script adapter — SINGLE athlete pilot.
 * Deploy only from a new, club-approved project and a dedicated private Sheet.
 * No credentials or spreadsheet IDs belong in source control.
 * Never point this at the existing wellness/RPE spreadsheet.
 */
function doGet(){return ContentService.createTextOutput('Programme API. POST with an authorised access key.');}
function out_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function properties_(){return PropertiesService.getScriptProperties();}
function digest_(key){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,key,Utilities.Charset.UTF_8).map(function(b){return ('0'+(b&255).toString(16)).slice(-2);}).join('');}
function same_(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;var diff=0;for(var i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
function role_(key){
 // Random 256-bit base64url access keys provisioned separately. Rotate hashes to revoke.
 if(typeof key!=='string'||!(/^[A-Za-z0-9_-]{43}$/).test(key))return null;
 var h=digest_(key),p=properties_(),staff=p.getProperty('STAFF_KEY_SHA256'),player=p.getProperty('PLAYER_KEY_SHA256');
 if(!staff||!player||staff===player)return null;
 return same_(h,staff)?'staff':same_(h,player)?'player':null;
}
function sheet_(){
 var id=properties_().getProperty('PROGRAMME_SHEET_ID');if(!id)throw new Error('Backend not configured');
 var sh=SpreadsheetApp.openById(id).getSheetByName('ProgrammeState');
 if(!sh||sh.getRange(1,1).getValue()!=='PERFORMANCE_PROGRAMME_ISOLATED_V1')throw new Error('Dedicated programme storage not initialised');
 return sh;
}
// Run manually once in the Apps Script editor by the approved owner.
// Reject a nonempty sheet or obvious wellness/RPE storage instead of reusing it.
function setupProgramme_(){
 var id=properties_().getProperty('PROGRAMME_SHEET_ID');if(!id)throw new Error('Set PROGRAMME_SHEET_ID to a new dedicated sheet');
 var ss=SpreadsheetApp.openById(id);
 if(ss.getSheets().some(function(s){return ['Players','Wellbeing','RPE','Daily Overview','Historical Trends'].indexOf(s.getName())>=0;}))throw new Error('Refusing to initialise in a wellness/RPE spreadsheet');
 if(ss.getSheetByName('ProgrammeState'))throw new Error('Already initialised');
 if(ss.getSheets().some(function(s){return s.getLastRow()>0;}))throw new Error('Use an empty, dedicated spreadsheet');
 var sh=ss.insertSheet('ProgrammeState');sh.getRange(1,1).setValue('PERFORMANCE_PROGRAMME_ISOLATED_V1');sh.getRange(2,1,1,2).setValues([['Revision','Programme state JSON']]);sh.getRange(3,1,1,2).setValues([[0,JSON.stringify(PilotModel.seed())]]);
}
function currentClock_(){
 var now=new Date(),today=Utilities.formatDate(now,'Europe/Amsterdam','yyyy-MM-dd'),previous=Utilities.formatDate(new Date(now.getTime()-86400000),'Europe/Amsterdam','yyyy-MM-dd');
 return {today:today,previous:previous,allowPrevious:false,now:now.getTime()};
}
function doPost(e){
 try{
   var raw=e&&e.postData&&e.postData.contents;
   if(!raw||raw.length>8192)return out_({error:'Invalid request'});
   var input=JSON.parse(raw),role=role_(input.accessKey);if(!role)return out_({error:'Not authorised'});
   // Deliberate off switch. Real use requires privacy/security sign-off, separate storage,
   // role/credential provisioning and deployment acceptance testing.
   if(properties_().getProperty('ENABLE_PROGRAMME_API')!=='YES')return out_({error:'Programme API disabled'});
   if(input.op!=='get'&&input.op!=='event')return out_({error:'Unknown operation'});
   var lock=LockService.getScriptLock();
   if(!lock.tryLock(10000))return out_({error:'Busy. Please retry.'});
   try{
     var sheet=sheet_(),pair=sheet.getRange(3,1,1,2).getValues()[0],state=JSON.parse(pair[1]);
     if(pair[0]!==state.revision)throw new Error('Storage revision mismatch');
     if(input.op==='event'){
       // Never trust a client-supplied role or demo clock.
       var next=PilotModel.apply(state,input.event,role,currentClock_());
       if(next!==state){sheet.getRange(3,1,1,2).setValues([[next.revision,JSON.stringify(next)]]);SpreadsheetApp.flush();state=next;}
     }
     return out_({state:role==='player'?PilotModel.playerView(state):state});
   }finally{lock.releaseLock();}
 }catch(err){
   // Do not log request content, tokens or health information.
   var message=String(err&&err.message||'Unable to process request');
   if(message.indexOf('Newer data exists')>=0)return out_({error:'Newer data exists. Refresh and resolve this change.'});
   return out_({error:'Request not accepted. Review connection, programme date and prescription.'});
 }
}
