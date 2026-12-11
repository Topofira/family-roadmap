/**
 * Theodore's log: receives entries from the family-roadmap site and keeps them
 * in this Google Sheet, where Claude can read them.
 *
 * Setup (once, on a computer):
 * 1. Open the "Theodore log" Google Sheet > Extensions > Apps Script.
 * 2. Replace everything in Code.gs with this file and save.
 * 3. Project Settings (gear) > Script properties > Add: PASSCODE = a family passcode you choose.
 * 4. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone.
 *    Copy the web app URL that ends in /exec.
 * 5. On the site, open "Logging settings" and paste the URL and passcode.
 *
 * "Anyone" only means the site can reach the script without a Google sign-in.
 * Nothing can be read or written without the passcode, which is never stored in the repo.
 */

const SHEET_NAME = 'Log';
const HEADERS = ['id', 'time', 'local time', 'type', 'detail', 'note', 'who', 'received'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function checkKey_(key) {
  const pass = PropertiesService.getScriptProperties().getProperty('PASSCODE');
  return pass && key && String(key) === String(pass);
}

function clean_(v, max) {
  // Keep cells as plain text: strip a leading = + - @ so nothing becomes a formula.
  return String(v == null ? '' : v).slice(0, max || 2000).replace(/^[=+\-@]/, "'$&");
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'Bad request' }); }
  if (!checkKey_(body.key)) return out_({ ok: false, error: 'Wrong passcode' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    if (body.action === 'append') {
      const existing = new Set(sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().map(r => String(r[0])));
      const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
      const rows = (body.entries || []).slice(0, 200)
        .filter(x => x && x.id && !existing.has(String(x.id)))
        .map(x => {
          const d = new Date(x.t);
          return [clean_(x.id, 40), d.toISOString(), Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm'),
                  clean_(x.type, 30), clean_(x.detail, 300), clean_(x.note), clean_(x.who, 30), new Date().toISOString()];
        });
      if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
      return out_({ ok: true, added: rows.length });
    }
    if (body.action === 'delete') {
      const ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
      for (let i = ids.length - 1; i >= 1; i--) {
        if (String(ids[i][0]) === String(body.id)) { sh.deleteRow(i + 1); break; }
      }
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'Unknown action' });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const p = e.parameter || {};
  if (!checkKey_(p.key)) return out_({ ok: false, error: 'Wrong passcode' });
  if (p.action !== 'recent') return out_({ ok: true });
  const days = Math.min(Number(p.days) || 7, 120);
  const since = Date.now() - days * 86400000;
  sheet_();
  // New entries live in "Log"; older history imported from Huckleberry lives in "Huckleberry".
  const entries = [];
  ['Log', 'Huckleberry'].forEach(name => {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return;
    sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues()
      .filter(r => r[0] && new Date(r[1]).getTime() >= since)
      .forEach(r => entries.push({ id: String(r[0]), t: new Date(r[1]).toISOString(), type: r[3], detail: r[4], note: r[5], who: r[6] }));
  });
  return out_({ ok: true, entries });
}
