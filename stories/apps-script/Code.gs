/**
 * Parent Possible family stories: Google Sheet backend.
 *
 * Paste this whole file into Extensions > Apps Script in the stories Google
 * Sheet, then deploy it as a web app (see stories/README.md).
 *
 * It does three things:
 *  1. doGet() serves the published stories as JSON for the stories page.
 *     Only rows with show = yes AND consent = yes ever leave the Sheet.
 *  2. A "Stories" menu in the Sheet with setup, a problem check, and a
 *     "publish now" button.
 *  3. Clears the cached feed whenever someone edits the Sheet, so changes
 *     show on the page within a few seconds.
 */

var SHEET_NAME = 'Stories';
var HEADERS = ['show', 'role', 'name', 'description', 'quote', 'story', 'photo_url',
               'program', 'county', 'language', 'consent', 'date'];
var ROLES = ['Parent', 'Home visitor', 'Site supervisor', 'Partner'];
var PROGRAMS = ['PAT', 'HIPPY', 'Vroom'];
var CACHE_KEY = 'stories-feed';
var CACHE_SECONDS = 300; // the page sees edits within 5 minutes even if the edit trigger misses

// ---- Web app -----------------------------------------------------------------

function doGet() {
  var cache = CacheService.getScriptCache();
  var json = cache.get(CACHE_KEY);
  if (!json) {
    json = JSON.stringify(buildFeed_());
    try { cache.put(CACHE_KEY, json, CACHE_SECONDS); } catch (err) { /* over 100 KB: skip caching */ }
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function buildFeed_() {
  var sheet = getSheet_();
  var values = sheet.getDataRange().getValues();
  var col = columnIndex_(values[0]);
  var tz = Session.getScriptTimeZone();
  var stories = [];

  for (var i = 1; i < values.length; i++) {
    var v = values[i];
    var get = function (name) { return col[name] === undefined ? '' : v[col[name]]; };
    if (String(get('show')).trim().toLowerCase() !== 'yes') continue;
    if (String(get('consent')).trim().toLowerCase() !== 'yes') continue;
    if (!get('name') || !get('quote') || !get('role')) continue;

    var date = get('date');
    if (date instanceof Date) date = Utilities.formatDate(date, tz, 'yyyy-MM-dd');

    stories.push({
      row: i + 1,
      role: String(get('role')).trim(),
      name: String(get('name')).trim(),
      description: String(get('description')).trim(),
      quote: String(get('quote')).trim(),
      story: String(get('story')).trim(),
      photo_url: photoUrl_(String(get('photo_url')).trim()),
      program: String(get('program')).trim(),
      county: String(get('county')).trim(),
      language: String(get('language')).trim() || 'English',
      date: String(date || '').trim()
    });
  }
  return { updated: new Date().toISOString(), stories: stories };
}

// A Google Drive share link becomes a direct image link. The file itself must be
// shared as "Anyone with the link can view". Other https links pass through.
function photoUrl_(url) {
  if (!url) return '';
  var m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=view&)?id=)([\w-]+)/);
  if (m) return 'https://lh3.googleusercontent.com/d/' + m[1];
  return /^https:\/\//i.test(url) ? url : '';
}

function columnIndex_(headerRow) {
  var col = {};
  headerRow.forEach(function (h, i) { col[String(h).trim().toLowerCase().replace(/\s+/g, '_')] = i; });
  return col;
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
}

// ---- Sheet menu ----------------------------------------------------------------

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Stories')
    .addItem('Check for problems', 'checkRows')
    .addItem('Publish changes now', 'publishNow')
    .addSeparator()
    .addItem('Set up this sheet (headers and dropdowns)', 'setupSheet')
    .addToUi();
}

// Simple trigger: any edit clears the cached feed so the page picks it up quickly.
function onEdit() {
  CacheService.getScriptCache().remove(CACHE_KEY);
}

function publishNow() {
  CacheService.getScriptCache().remove(CACHE_KEY);
  var n = buildFeed_().stories.length;
  SpreadsheetApp.getUi().alert(n + ' stories are live. Refresh the stories page to see them.');
}

function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) { sheet = ss.getSheets()[0]; sheet.setName(SHEET_NAME); }

  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setBackground('#e3f1f2');
  sheet.setFrozenRows(1);

  var rows = Math.max(sheet.getMaxRows() - 1, 200);
  var dropdown = function (name, list, strict) {
    var c = HEADERS.indexOf(name) + 1;
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(list, true)
      .setAllowInvalid(!strict).build();
    sheet.getRange(2, c, rows, 1).setDataValidation(rule);
  };
  dropdown('show', ['yes', 'no'], true);
  dropdown('consent', ['yes', 'pending', 'no'], true);
  dropdown('role', ROLES, true);
  dropdown('program', PROGRAMS, true);
  dropdown('language', ['English', 'Spanish', 'English, Spanish'], false);

  var dc = HEADERS.indexOf('date') + 1;
  sheet.getRange(2, dc, rows, 1).setNumberFormat('yyyy-mm-dd');

  var widths = { show: 60, role: 120, name: 140, description: 260, quote: 300, story: 420,
                 photo_url: 200, program: 80, county: 110, language: 110, consent: 80, date: 100 };
  HEADERS.forEach(function (h, i) { sheet.setColumnWidth(i + 1, widths[h]); });
  sheet.getRange(2, 1, rows, HEADERS.length).setWrap(true).setVerticalAlignment('top');

  SpreadsheetApp.getUi().alert('The Stories sheet is set up.');
}

// Highlights rows marked show = yes that won't appear, and says why.
function checkRows() {
  var sheet = getSheet_();
  var values = sheet.getDataRange().getValues();
  var col = columnIndex_(values[0]);
  var missing = HEADERS.filter(function (h) { return col[h] === undefined; });
  var ui = SpreadsheetApp.getUi();
  if (missing.length) { ui.alert('Missing columns: ' + missing.join(', ') + '. Run Stories > Set up this sheet.'); return; }

  var problems = [];
  for (var i = 1; i < values.length; i++) {
    var v = values[i], why = [];
    var cell = function (h) { return String(v[col[h]]).trim(); };
    if (cell('show').toLowerCase() !== 'yes') { sheet.getRange(i + 1, 1, 1, HEADERS.length).setBackground(null); continue; }
    if (cell('consent').toLowerCase() !== 'yes') why.push('consent is not yes');
    if (!cell('name')) why.push('no name');
    if (!cell('quote')) why.push('no quote');
    if (ROLES.map(function (r) { return r.toLowerCase(); }).indexOf(cell('role').toLowerCase()) < 0) why.push('role is not one of the choices');
    if (cell('photo_url') && !/^https:\/\//i.test(cell('photo_url'))) why.push('photo_url is not an https link');
    if (cell('quote').length > 220) why.push('quote is long (keep it to one or two sentences)');
    sheet.getRange(i + 1, 1, 1, HEADERS.length).setBackground(why.length ? '#fdebe4' : null);
    if (why.length) problems.push('Row ' + (i + 1) + ': ' + why.join(', '));
  }
  ui.alert(problems.length ? 'Rows to check (highlighted):\n\n' + problems.join('\n') : 'No problems found.');
}
