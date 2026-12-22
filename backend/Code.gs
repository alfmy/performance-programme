// Performance OS programme saving. Paste into Extensions > Apps Script of a NEW, private Google Sheet.
// Write-only: the player app can add sessions but can never read the sheet.
var SESSION_HEAD = ['Session ID','Date','Status','Reason','Pain before','Symptoms','Next-morning recovery','Pain when stopped','Sets done','Top weight kg','Total kg lifted','Max set pain','Updated','Revision'];
var SET_HEAD = ['Session ID','Date','Exercise','Set','Weight kg','Reps','Pain'];

// Run once from the editor. The player's code appears in the log.
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss.getSheetByName('Sessions')) throw new Error('Already set up');
  var s = ss.insertSheet('Sessions'); s.appendRow(SESSION_HEAD); s.setFrozenRows(1);
  var t = ss.insertSheet('Sets'); t.appendRow(SET_HEAD); t.setFrozenRows(1);
  s.getRange('B:B').setNumberFormat('@'); t.getRange('B:B').setNumberFormat('@');
  var p = ss.insertSheet('Progress');
  [['Pain (max per session)', 'L1:L500', 2], ['Top weight (kg)', 'J1:J500', 20], ['Total kg lifted', 'K1:K500', 38]].forEach(function (c) {
    p.insertChart(p.newChart().asLineChart().addRange(s.getRange('B1:B500')).addRange(s.getRange(c[1]))
      .setNumHeaders(1).setOption('title', c[0]).setOption('pointSize', 6).setPosition(c[2], 1, 0, 0).build());
  });
  newKey();
}

// Run again at any time to cancel the old code and issue a new one.
function newKey() {
  var key = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
  PropertiesService.getScriptProperties().setProperty('KEY_HASH', hash_(key));
  Logger.log('PLAYER CODE (send privately): ' + key);
}

function hash_(text) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
}
function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function num_(v, max) { return typeof v === 'number' && v >= 0 && v <= max ? v : ''; }
function word_(v) { return typeof v === 'string' && /^[a-z0-9-]{0,30}$/.test(v) ? v : ''; }

function doPost(e) {
  try {
    var raw = e.postData.contents;
    if (raw.length > 10000) return reply_({ error: 'too-large' });
    var d = JSON.parse(raw);
    var stored = PropertiesService.getScriptProperties().getProperty('KEY_HASH');
    if (!stored || typeof d.key !== 'string' || hash_(d.key) !== stored) return reply_({ error: 'bad-key' });
    var r = d.session;
    if (!/^[a-z0-9-]{8,40}$/.test(r.id) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || !(r.rev > 0) || !Array.isArray(r.sets) || r.sets.length > 30) return reply_({ error: 'invalid' });
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    try { save_(r); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ error: 'failed' });
  }
}

// One row per session, replaced on each update, so retries and corrections never duplicate.
function save_(r) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName('Sessions'), t = ss.getSheetByName('Sets');
  var rows = s.getDataRange().getValues(), at = -1;
  for (var i = 1; i < rows.length; i++) if (rows[i][0] === r.id) at = i;
  if (at > 0 && rows[at][13] >= r.rev) return;
  var sets = r.sets.map(function (x, i) { return [r.id, r.date, word_(x.id), i + 1, num_(x.weight, 500), num_(x.reps, 50), num_(x.pain, 10)]; });
  var c = r.check || {};
  var row = [r.id, r.date, word_(r.status), word_(r.reason), num_(c.pain, 10), word_(c.change), word_(c.recovery), num_(r.stopPain, 10), sets.length,
    sets.length ? Math.max.apply(null, sets.map(function (x) { return Number(x[4]) || 0; })) : '',
    sets.reduce(function (a, x) { return a + (Number(x[4]) || 0) * (Number(x[5]) || 0); }, 0),
    sets.length || r.stopPain >= 0 ? Math.max.apply(null, [num_(r.stopPain, 10) || 0].concat(sets.map(function (x) { return Number(x[6]) || 0; }))) : '',
    new Date(), r.rev];
  if (at > 0) s.getRange(at + 1, 1, 1, row.length).setValues([row]); else s.appendRow(row);
  var old = t.getDataRange().getValues();
  for (var j = old.length - 1; j > 0; j--) if (old[j][0] === r.id) t.deleteRow(j + 1);
  sets.forEach(function (x) { t.appendRow(x); });
}
