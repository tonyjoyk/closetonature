/**
 * Close to Nature: Flag for review endpoint.
 *
 * A Google Apps Script web app, bound to a Google Sheet. The site posts one JSON object as
 * text/plain. This script adds one row to the sheet named "Flags":
 *   Time, Animal, Section, Reason, Note, Email, Page, Data version, Status ("new").
 *
 * It drops a post when the hidden "website" field is filled (a bot), when the note is empty or
 * longer than 1,000 characters, and once 200 rows have been added in one day.
 * Setup steps are in README.md.
 */

var SHEET_NAME = 'Flags';
var HEADERS = ['Time', 'Animal', 'Section', 'Reason', 'Note', 'Email', 'Page', 'Data version', 'Status'];
var MAX_NOTE = 1000;
var MAX_PER_DAY = 200;

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (err) {
    return reply_({ ok: false, error: 'busy' });
  }
  try {
    var body;
    try {
      body = JSON.parse((e && e.postData && e.postData.contents) || '');
    } catch (err) {
      return reply_({ ok: false, error: 'bad_request' });
    }
    if (!body || typeof body !== 'object') return reply_({ ok: false, error: 'bad_request' });

    // Honeypot: real visitors never see this field. Say "ok" so a bot learns nothing.
    if (String(body.website || '').trim() !== '') return reply_({ ok: true });

    var note = String(body.note || '').trim();
    if (note === '') return reply_({ ok: false, error: 'empty_note' });
    if (note.length > MAX_NOTE) return reply_({ ok: false, error: 'note_too_long' });

    var props = PropertiesService.getScriptProperties();
    var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    var key = 'day:' + today;
    var count = Number(props.getProperty(key) || 0);
    if (count >= MAX_PER_DAY) return reply_({ ok: false, error: 'daily_limit' });

    var sheet = getSheet_();
    if (!sheet) return reply_({ ok: false, error: 'no_sheet' });
    sheet.appendRow([
      new Date(),
      clean_(body.animal, 80),
      clean_(body.section, 40),
      clean_(body.reason, 100),
      clean_(note, MAX_NOTE),
      clean_(body.email, 200),
      clean_(body.page, 300),
      clean_(body.dataVersion, 40),
      'new',
    ]);

    // Keep only today's counter.
    props.getKeys().forEach(function (k) {
      if (k.indexOf('day:') === 0 && k !== key) props.deleteProperty(k);
    });
    props.setProperty(key, String(count + 1));
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: 'server_error' });
  } finally {
    lock.releaseLock();
  }
}

// Opening the web app address in a browser shows this line, so you can check the deployment.
function doGet() {
  return ContentService.createTextOutput('The Close to Nature flag endpoint is working.');
}

function getSheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) return null;
  var sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Text only, cut to a length. A leading = + - or @ would be read as a formula, so it gets a quote in front.
function clean_(value, max) {
  var s = String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (s.length > max) s = s.slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
