/** @OnlyCurrentDoc */
// performOS programme saving. Bound to the private Player Programme Data sheet.
// Write-only: the player app can add sessions but can never read the sheet.
var SESSION_HEAD = ['Session ID','Player','Date','Status','Reason','Pain before','Symptoms','Next-morning recovery','Pain when stopped','Sets done','Top weight kg','Total kg lifted','Max set pain','Updated','Revision'];
var SET_HEAD = ['Session ID','Player','Date','Exercise','Set','Weight kg','Reps','Pain'];
// Personal link = APP + code. Names and codes live only in the private Players tab.
var APP = 'https://alfmy.github.io/performance-programme/#k=';

// Run from the editor. Creates the tabs; an old layout without a Player column is rebuilt.
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName('Players')) {
    var n = ss.insertSheet('Players'); n.appendRow(['Name','Code','Personal link']); n.setFrozenRows(1);
  }
  var s = ss.getSheetByName('Sessions');
  if (s && s.getRange('B1').getValue() === 'Player') return;
  ['Progress','Sets','Sessions'].forEach(function (name) { var x = ss.getSheetByName(name); if (x) ss.deleteSheet(x); });
  s = ss.insertSheet('Sessions'); s.appendRow(SESSION_HEAD); s.setFrozenRows(1);
  var t = ss.insertSheet('Sets'); t.appendRow(SET_HEAD); t.setFrozenRows(1);
  s.getRange('C:C').setNumberFormat('@'); t.getRange('C:C').setNumberFormat('@');
  var p = ss.insertSheet('Progress');
  p.getRange('A1').setValue('Player');
  p.getRange('B1').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInRange(ss.getSheetByName('Players').getRange('A2:A100'), true).build());
  p.getRange('A2:D2').setValues([['Date','Max pain','Top weight kg','Total kg lifted']]);
  p.getRange('A3').setFormula('=IFERROR(SORT(CHOOSECOLS(FILTER(Sessions!A2:O, Sessions!B2:B=B1, (Sessions!J2:J>0)+(Sessions!I2:I<>"")), 3, 13, 11, 12), 1, TRUE), "")');
  p.getRange('A3:A200').setNumberFormat('d mmm');
  [['Pain (max per session)', 'B2:B200', 1], ['Top weight (kg)', 'C2:C200', 19], ['Total kg lifted', 'D2:D200', 37]].forEach(function (c) {
    p.insertChart(p.newChart().asLineChart().addRange(p.getRange('A2:A200')).addRange(p.getRange(c[1]))
      .setNumHeaders(1).setOption('title', c[0]).setOption('pointSize', 6).setPosition(c[2], 6, 0, 0).build());
  });
  // The single shared code from the first version stops working.
  PropertiesService.getScriptProperties().deleteProperty('KEY_HASH');
}

// Type names in the Players tab, then run this. It adds a link to every name without one.
// To cancel a link, clear that player's Code cell and run this again.
function makeLinks() {
  var p = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
  var rows = p.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][0] || rows[i][1]) continue;
    var code = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
    p.getRange(i + 1, 2, 1, 2).setValues([[code, APP + code]]);
  }
}

function playerFor_(code) {
  if (typeof code !== 'string' || !/^[a-z0-9]{20}$/.test(code)) return '';
  var rows = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players').getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) if (rows[i][1] === code) return String(rows[i][0]);
  return '';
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
    var player = playerFor_(d.key);
    if (!player) return reply_({ error: 'bad-key' });
    var r = d.session;
    if (!/^[a-z0-9-]{8,40}$/.test(r.id) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || !(r.rev > 0) || !Array.isArray(r.sets) || r.sets.length > 30) return reply_({ error: 'invalid' });
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    var stopped;
    try { stopped = save_(r, player); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
    // The session is already saved, so a mail problem never loses it.
    if (stopped) try { alert_(r, player); } catch (mailErr) { console.error('Alert not sent: ' + mailErr); }
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ error: 'failed' });
  }
}

// Emails the sheet owner once when a session is stopped. Staff still check the sheet.
function alert_(r, player) {
  var urgent = word_(r.reason) === 'urgent-symptoms';
  var pain = num_(r.stopPain, 10) !== '' ? r.stopPain : (r.check ? num_(r.check.pain, 10) : '');
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
    (urgent ? 'URGENT: ' : '') + 'performOS session stopped - ' + player,
    player + '\nSession date: ' + r.date + '\nReason: ' + (word_(r.reason) || 'not given').replace(/-/g, ' ') +
    (pain === '' ? '' : '\nPain: ' + pain + '/10') + '\n\nSheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
}

// Run once from the editor: it asks for permission to send mail and sends a test.
function testAlert() {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'performOS test alert', 'Alerts are working. No player data in this message.');
}

// One row per session, replaced on each update, so retries and corrections never duplicate.
function save_(r, player) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName('Sessions'), t = ss.getSheetByName('Sets');
  var rows = s.getDataRange().getValues(), at = -1;
  for (var i = 1; i < rows.length; i++) if (rows[i][0] === r.id && rows[i][1] === player) at = i;
  if (at > 0 && rows[at][14] >= r.rev) return false;
  var wasHeld = at > 0 && rows[at][3] === 'held';
  var sets = r.sets.map(function (x, i) { return [r.id, player, r.date, word_(x.id), i + 1, num_(x.weight, 500), num_(x.reps, 50), num_(x.pain, 10)]; });
  var c = r.check || {};
  var row = [r.id, player, r.date, word_(r.status), word_(r.reason), num_(c.pain, 10), word_(c.change), word_(c.recovery), num_(r.stopPain, 10), sets.length,
    sets.length ? Math.max.apply(null, sets.map(function (x) { return Number(x[5]) || 0; })) : '',
    sets.reduce(function (a, x) { return a + (Number(x[5]) || 0) * (Number(x[6]) || 0); }, 0),
    sets.length || r.stopPain >= 0 ? Math.max.apply(null, [num_(r.stopPain, 10) || 0].concat(sets.map(function (x) { return Number(x[7]) || 0; }))) : '',
    new Date(), r.rev];
  if (at > 0) s.getRange(at + 1, 1, 1, row.length).setValues([row]); else s.appendRow(row);
  var old = t.getDataRange().getValues();
  for (var j = old.length - 1; j > 0; j--) if (old[j][0] === r.id && old[j][1] === player) t.deleteRow(j + 1);
  sets.forEach(function (x) { t.appendRow(x); });
  return !wasHeld && r.status === 'held';
}
