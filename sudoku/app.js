/* ArtLikeUs Sudoku — app shell: board, input, timer, saves, stats. */
(function () {
'use strict';

var $ = function (id) { return document.getElementById(id); };
var DIFFS = [
  { key: 'easy',   name: 'Test Shoot',  blurb: 'Warm-up frames' },
  { key: 'medium', name: 'Editorial',   blurb: 'The working day' },
  { key: 'hard',   name: 'Red Carpet',  blurb: 'Crowded, fast, loud' },
  { key: 'expert', name: 'Cover Story', blurb: 'One shot to get it' }
];
var NAME_OF = {};
DIFFS.forEach(function (d) { NAME_OF[d.key] = d.name; });

var KEY_GAME = 'alu-sudoku:game', KEY_STATS = 'alu-sudoku:stats', KEY_PREFS = 'alu-sudoku:prefs';

/* ---------- storage helpers (private mode / full disk safe) ---------- */
function load(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) { return fallback; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
}

/* ---------- state ---------- */
var S = null;                       // current game
var prefs = load(KEY_PREFS, { darkroom: null, autoReview: true });
var stats = load(KEY_STATS, { byDiff: {}, daily: { streak: 0, best: 0, last: null, solved: {} } });
var cells = [], padKeys = [], tick = null;

function todayKey() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/* ---------- board construction ---------- */
function buildBoard() {
  var board = $('board');
  var frag = document.createDocumentFragment();
  for (var i = 0; i < 81; i++) {
    var cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.i = i;
    cell.setAttribute('role', 'gridcell');
    cell.tabIndex = -1;
    var v = document.createElement('span');
    v.className = 'v';
    var n = document.createElement('span');
    n.className = 'notes';
    for (var d = 1; d <= 9; d++) {
      var m = document.createElement('i');
      m.textContent = d;
      n.appendChild(m);
    }
    cell.appendChild(v);
    cell.appendChild(n);
    frag.appendChild(cell);
    cells.push(cell);
  }
  board.appendChild(frag);
  board.addEventListener('click', function (e) {
    var cell = e.target.closest('.cell');
    if (cell) select(+cell.dataset.i);
  });

  var pad = $('pad');
  for (var k = 1; k <= 9; k++) {
    var b = document.createElement('button');
    b.dataset.d = k;
    b.setAttribute('aria-label', 'Enter ' + k);
    b.innerHTML = '<span>' + k + '</span><small>9</small>';
    pad.appendChild(b);
    padKeys.push(b);
  }
  pad.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) input(+b.dataset.d);
  });
}

/* ---------- game lifecycle ---------- */
function newGame(difficulty, opts) {
  opts = opts || {};
  var puz = Sudoku.generate({ difficulty: difficulty, seed: opts.seed });
  S = {
    difficulty: difficulty,
    daily: opts.daily || null,
    puzzle: puz.puzzle,
    solution: puz.solution,
    grid: puz.puzzle.slice(),
    notes: new Array(81).fill(0),
    given: puz.puzzle.map(function (v) { return !!v; }),
    selected: null,
    notesMode: false,
    mistakes: 0,
    assists: 0,
    elapsed: 0,
    running: true,
    done: false,
    undo: [],
    seed: puz.seed,
    started: Date.now()
  };
  bumpStat(difficulty, 'played');
  hideVeil();
  render();
  persist();
}

function restore(saved) {
  S = saved;
  S.undo = S.undo || [];
  S.running = false;                 // resume on first interaction, timer stays honest
  hideVeil();
  render();
}

function persist() {
  if (!S) return;
  if (S.done) { try { localStorage.removeItem(KEY_GAME); } catch (e) {} return; }
  save(KEY_GAME, {
    difficulty: S.difficulty, daily: S.daily, puzzle: S.puzzle, solution: S.solution,
    grid: S.grid, notes: S.notes, given: S.given, selected: S.selected,
    notesMode: S.notesMode, mistakes: S.mistakes, assists: S.assists,
    elapsed: S.elapsed, done: false, seed: S.seed,
    undo: S.undo.slice(-60)
  });
}

/* ---------- interaction ---------- */
function select(i) {
  if (!S || S.done) return;
  if (!S.running) resume();
  S.selected = i;
  render();
}

function pushUndo(i) {
  // `g` and `a` matter because an assist turns a cell into a given
  S.undo.push({ i: i, v: S.grid[i], n: S.notes[i], m: S.mistakes, g: S.given[i], a: S.assists });
  if (S.undo.length > 200) S.undo.shift();
}

function input(d) {
  if (!S || S.done) return;
  if (!S.running) resume();
  var i = S.selected;
  if (i == null) { toast('Pick a frame first'); return; }
  if (S.given[i]) return;

  if (S.notesMode && d) {
    pushUndo(i);
    S.grid[i] = 0;
    S.notes[i] ^= (1 << d);
  } else if (!d) {
    if (!S.grid[i] && !S.notes[i]) return;
    pushUndo(i);
    S.grid[i] = 0;
    S.notes[i] = 0;
  } else if (S.grid[i] === d) {
    pushUndo(i);
    S.grid[i] = 0;                    // tap the same digit to take it back
  } else {
    pushUndo(i);
    S.grid[i] = d;
    S.notes[i] = 0;
    clearPeerNotes(i, d);
    if (d !== S.solution[i]) {
      S.mistakes++;
      cells[i].classList.add('shake');
      setTimeout(function () { cells[i].classList.remove('shake'); }, 320);
      if (navigator.vibrate) { try { navigator.vibrate(18); } catch (e) {} }
    }
  }
  render();
  persist();
  checkDone();
}

function clearPeerNotes(i, d) {
  var peers = Sudoku.PEERS[i], bit = ~(1 << d);
  for (var n = 0; n < peers.length; n++) S.notes[peers[n]] &= bit;
}

function undo() {
  if (!S || S.done || !S.undo.length) return;
  var step = S.undo.pop();
  S.grid[step.i] = step.v;
  S.notes[step.i] = step.n;
  S.mistakes = step.m;
  if (step.g != null) S.given[step.i] = step.g;
  if (step.a != null) S.assists = step.a;
  S.selected = step.i;
  render();
  persist();
}

function hint() {
  if (!S || S.done) return;
  if (!S.running) resume();
  var i = S.selected;
  if (i == null || S.given[i] || S.grid[i] === S.solution[i]) {
    var open = [];
    for (var n = 0; n < 81; n++) if (S.grid[n] !== S.solution[n]) open.push(n);
    if (!open.length) return;
    i = open[(Math.random() * open.length) | 0];
  }
  pushUndo(i);
  S.grid[i] = S.solution[i];
  S.notes[i] = 0;
  S.given[i] = true;                  // an assisted frame is no longer yours to blow
  S.assists++;
  S.selected = i;
  clearPeerNotes(i, S.solution[i]);
  render();
  cells[i].classList.add('hinted');
  setTimeout(function () { cells[i].classList.remove('hinted'); }, 460);
  toast('Assist — frame developed');
  persist();
  checkDone();
}

function toggleNotes() {
  if (!S || S.done) return;
  S.notesMode = !S.notesMode;
  render();
  persist();
}

function checkDone() {
  if (!S || S.done) return;
  var wrong = 0, blank = 0;
  for (var i = 0; i < 81; i++) {
    if (!S.grid[i]) blank++;
    else if (S.grid[i] !== S.solution[i]) wrong++;
  }
  if (!blank && !wrong) { finish(); return; }
  // full sheet, but something's off — say so, since auto-review may be muted
  if (!blank && wrong && !S.flagged) {
    S.flagged = true;
    toast(wrong === 1 ? 'One frame is off' : wrong + ' frames are off');
  }
  if (blank) S.flagged = false;
}

function finish() {
  S.done = true;
  S.running = false;
  stopTimer();
  var d = S.difficulty;
  bumpStat(d, 'solved');
  var rec = stats.byDiff[d];
  var clean = S.mistakes === 0 && S.assists === 0;
  if (clean && (!rec.best || S.elapsed < rec.best)) rec.best = S.elapsed;
  rec.last = S.elapsed;
  if (S.daily) {
    var day = stats.daily;
    day.solved[S.daily] = { ms: S.elapsed, misses: S.mistakes };
    var yest = new Date(S.daily + 'T12:00:00');
    yest.setDate(yest.getDate() - 1);
    var yKey = yest.getFullYear() + '-' + String(yest.getMonth() + 1).padStart(2, '0') + '-' + String(yest.getDate()).padStart(2, '0');
    day.streak = (day.last === yKey) ? day.streak + 1 : 1;
    day.last = S.daily;
    day.best = Math.max(day.best || 0, day.streak);
  }
  save(KEY_STATS, stats);
  try { localStorage.removeItem(KEY_GAME); } catch (e) {}
  render();
  setTimeout(showCover, 420);
}

function bumpStat(d, field) {
  if (!stats.byDiff[d]) stats.byDiff[d] = { played: 0, solved: 0, best: 0, last: 0 };
  stats.byDiff[d][field]++;
  save(KEY_STATS, stats);
}

/* ---------- timer ---------- */
function startTimer() {
  stopTimer();
  tick = setInterval(function () {
    if (!S || !S.running || S.done) return;
    S.elapsed += 1000;
    $('timeLabel').textContent = clock(S.elapsed);
    if (S.elapsed % 15000 === 0) persist();
  }, 1000);
}
function stopTimer() { if (tick) { clearInterval(tick); tick = null; } }
function hold() {
  if (!S || S.done) return;
  S.running = false;
  $('veil').hidden = false;
  $('holdBtn').classList.add('on');
  persist();
}
function resume() {
  if (!S || S.done) return;
  S.running = true;
  hideVeil();
}
function hideVeil() {
  $('veil').hidden = true;
  $('holdBtn').classList.remove('on');
}
function clock(ms) {
  var s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60);
  s %= 60; m %= 60;
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0')
           : m + ':' + String(s).padStart(2, '0');
}

/* ---------- render ---------- */
function render() {
  if (!S) return;
  var sel = S.selected;
  var selVal = sel != null ? (S.grid[sel] || 0) : 0;
  var peers = sel != null ? Sudoku.PEERS[sel] : [];
  var peerSet = {};
  for (var p = 0; p < peers.length; p++) peerSet[peers[p]] = 1;
  var bad = Sudoku.conflicts(S.grid);
  var counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var left = 0, i;

  for (i = 0; i < 81; i++) {
    var v = S.grid[i], cell = cells[i], cls = 'cell';
    if (v) counts[v]++; else left++;
    if (S.given[i]) cls += ' given';
    if (sel != null) {
      if (i === sel) cls += ' sel';
      else if (peerSet[i]) cls += ' peer';
      if (selVal && v === selVal && i !== sel) cls += ' same';
    }
    var wrong = v && (bad[i] || (prefs.autoReview && v !== S.solution[i]));
    if (wrong && !S.given[i]) cls += ' bad';
    if (cell.className !== cls) cell.className = cls;

    var vs = cell.firstChild;
    var txt = v ? String(v) : '';
    if (vs.textContent !== txt) vs.textContent = txt;

    var notes = cell.lastChild, mask = v ? 0 : S.notes[i];
    for (var d = 1; d <= 9; d++) {
      var on = !!(mask & (1 << d));
      var m = notes.children[d - 1];
      if (on !== m.classList.contains('on')) m.classList.toggle('on', on);
    }
    cell.setAttribute('aria-label',
      'Row ' + (Sudoku.ROW[i] + 1) + ' column ' + (Sudoku.COL[i] + 1) + ', ' +
      (v ? v + (S.given[i] ? ' given' : '') : 'empty'));
  }

  for (var k = 0; k < 9; k++) {
    var done = counts[k + 1] >= 9;
    padKeys[k].classList.toggle('done', done);
    padKeys[k].lastChild.textContent = Math.max(0, 9 - counts[k + 1]);
  }

  $('diffLabel').textContent = S.daily ? 'Assignment' : NAME_OF[S.difficulty];
  $('timeLabel').textContent = clock(S.elapsed);
  $('missLabel').textContent = S.mistakes;
  $('leftLabel').textContent = left;
  $('missLabel').parentNode.classList.toggle('alert', S.mistakes > 0);
  $('issueLine').textContent = S.daily
    ? 'ASSIGNMENT ' + S.daily.replace(/-/g, '.')
    : 'NO. ' + String(S.seed % 1000).padStart(3, '0');
  $('notesBtn').classList.toggle('on', !!S.notesMode);
  document.documentElement.classList.toggle('notes-on', !!S.notesMode);
  $('undoBtn').disabled = !S.undo.length || S.done;
}

function toast(msg) {
  var t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  $('toasts').appendChild(t);
  setTimeout(function () { t.remove(); }, 2500);
}

/* ---------- sheets ---------- */
function openSheet(html, wire) {
  var card = $('sheetCard');
  card.innerHTML = html;
  $('sheetModal').hidden = false;
  if (wire) wire(card);
  card.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', closeSheet);
  });
}
function closeSheet() { $('sheetModal').hidden = true; }

function openNew() {
  var html = '<h2>New shoot</h2><div class="sub">Pick the assignment</div>';
  DIFFS.forEach(function (d) {
    var rec = stats.byDiff[d.key] || {};
    var best = rec.best ? 'Best ' + clock(rec.best) : (rec.solved ? rec.solved + ' shot' : '—');
    html += '<button class="opt" data-diff="' + d.key + '"><b>' + d.name + '</b><em>' + d.blurb + '</em><s>' + best + '</s></button>';
  });
  html += '<p class="note"><b>Grease pencil</b> marks candidates like notes on a contact sheet. ' +
          '<b>Assist</b> develops one frame for you — it costs you the clean-run record.</p>' +
          '<button class="closebtn" data-close>Back to the sheet</button>';
  openSheet(html, function (card) {
    card.querySelectorAll('[data-diff]').forEach(function (b) {
      b.addEventListener('click', function () {
        closeSheet();
        newGame(b.dataset.diff);
        startTimer();
      });
    });
  });
}

function openDaily() {
  var key = todayKey();
  var prior = stats.daily.solved[key];
  if (S && S.daily === key && !S.done) { closeSheet(); toast("You're already on today's assignment"); return; }
  var html = '<h2>Today\'s assignment</h2><div class="sub">' + key.replace(/-/g, '.') + ' · same grid for everyone</div>';
  html += '<p class="note">One puzzle a day, generated from the date itself — every phone gets the identical grid. ' +
          'Difficulty rotates through the week; today it\'s <b>' + NAME_OF[dailyDifficulty(key)] + '</b>.' +
          (prior ? ' You filed this one in <b>' + clock(prior.ms) + '</b>.' : '') + '</p>';
  html += '<button class="closebtn" id="startDaily" style="background:var(--ink);color:var(--paper)">' +
          (prior ? 'Shoot it again' : 'Start shooting') + '</button>';
  html += '<button class="closebtn" data-close>Not now</button>';
  openSheet(html, function (card) {
    card.querySelector('#startDaily').addEventListener('click', function () {
      closeSheet();
      newGame(dailyDifficulty(key), { seed: Sudoku.hashSeed('artlikeus-' + key), daily: key });
      startTimer();
    });
  });
}

function dailyDifficulty(key) {
  // Mon/Tue gentle, midweek steady, weekend the hard ones — a working week.
  var day = new Date(key + 'T12:00:00').getDay();
  return ['hard', 'easy', 'easy', 'medium', 'medium', 'hard', 'expert'][day];
}

function openPortfolio() {
  var rows = DIFFS.map(function (d) {
    var r = stats.byDiff[d.key] || { played: 0, solved: 0, best: 0 };
    return '<tr><td>' + d.name + '</td><td>' + (r.solved || 0) + '</td><td>' +
           (r.best ? clock(r.best) : '—') + '</td></tr>';
  }).join('');
  var day = stats.daily;
  var html = '<h2>Portfolio</h2><div class="sub">Your filed work</div>' +
    '<div class="tablewrap"><table><thead><tr><th>Assignment</th><th>Filed</th><th>Best clean run</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table></div>' +
    '<p class="note"><b>Daily streak</b> ' + (day.streak || 0) + ' · longest ' + (day.best || 0) +
    '. Best times count only clean runs — no misfires, no assists.</p>' +
    '<button class="opt" id="reviewToggle"><b>' + (prefs.autoReview ? 'On' : 'Off') + '</b>' +
    '<em>Auto-review — flag a blown frame the moment you set it</em></button>' +
    '<button class="closebtn" data-close>Close</button>';
  openSheet(html, function (card) {
    card.querySelector('#reviewToggle').addEventListener('click', function () {
      prefs.autoReview = !prefs.autoReview;
      save(KEY_PREFS, prefs);
      this.querySelector('b').textContent = prefs.autoReview ? 'On' : 'Off';
      render();
    });
  });
}

/* ---------- the cover (win screen) ---------- */
function showCover() {
  var clean = S.mistakes === 0 && S.assists === 0;
  var title = clean ? 'SELECTS' : (S.mistakes <= 2 ? 'IN THE CAN' : 'FILED');
  var caption = clean
    ? 'Nine frames, nine boxes, not a single one blown. This is the one that runs.'
    : 'Not every roll is perfect. The picture still made the issue.';
  $('coverCard').innerHTML =
    '<h2 class="cw">ArtLikeUs</h2>' +
    '<div class="cline"><span>' + (S.daily ? 'Assignment ' + S.daily.replace(/-/g, '.') : NAME_OF[S.difficulty]) + '</span></div>' +
    '<p class="big">' + title + '</p>' +
    '<div class="credits">' +
      '<div><b>' + clock(S.elapsed) + '</b><small>Exposure</small></div>' +
      '<div><b>' + S.mistakes + '</b><small>Misfires</small></div>' +
      '<div><b>' + S.assists + '</b><small>Assists</small></div>' +
    '</div>' +
    '<p class="caption">' + caption + '</p>' +
    '<div class="actions">' +
      '<button class="primary" id="againBtn">Another assignment</button>' +
      '<button id="copyBtn">Copy the credit line</button>' +
      '<button id="closeCover">Back to the sheet</button>' +
    '</div>';
  $('coverModal').hidden = false;
  $('againBtn').addEventListener('click', function () { $('coverModal').hidden = true; openNew(); });
  $('closeCover').addEventListener('click', function () { $('coverModal').hidden = true; });
  $('copyBtn').addEventListener('click', function () {
    var line = 'ArtLikeUs Sudoku — ' + (S.daily ? 'Assignment ' + S.daily : NAME_OF[S.difficulty]) +
      ' — ' + clock(S.elapsed) + ' · ' + S.mistakes + ' misfires · ' + S.assists + ' assists';
    var done = function () { toast('Credit line copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(line).then(done, function () { toast(line); });
    } else { toast(line); }
  });
}

/* ---------- keyboard ---------- */
function onKey(e) {
  if (!S || !$('sheetModal').hidden || !$('coverModal').hidden) {
    if (e.key === 'Escape') { closeSheet(); $('coverModal').hidden = true; }
    return;
  }
  var k = e.key;
  if (k >= '1' && k <= '9') {
    if (e.shiftKey) { var was = S.notesMode; S.notesMode = true; input(+k); S.notesMode = was; render(); }
    else input(+k);
    e.preventDefault();
  } else if (k === 'Backspace' || k === 'Delete' || k === '0') {
    input(0); e.preventDefault();
  } else if (k.indexOf('Arrow') === 0) {
    var i = S.selected == null ? 40 : S.selected;
    var r = Sudoku.ROW[i], c = Sudoku.COL[i];
    if (k === 'ArrowUp') r = (r + 8) % 9;
    if (k === 'ArrowDown') r = (r + 1) % 9;
    if (k === 'ArrowLeft') c = (c + 8) % 9;
    if (k === 'ArrowRight') c = (c + 1) % 9;
    S.selected = r * 9 + c;
    if (!S.running) resume();
    render();
    e.preventDefault();
  } else if (k === 'n' || k === 'N') { toggleNotes(); }
  else if (k === 'z' || k === 'Z') { undo(); }
  else if (k === 'h' || k === 'H') { hint(); }
  else if (k === ' ') { S.running ? hold() : resume(); e.preventDefault(); }
}

/* ---------- darkroom ---------- */
function applyTheme() {
  var dark = prefs.darkroom == null
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : prefs.darkroom;
  document.documentElement.classList.toggle('darkroom', dark);
  $('lightBtn').classList.toggle('on', dark);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0e0e10' : '#ffffff');
}

/* ---------- boot ---------- */
function boot() {
  buildBoard();
  applyTheme();

  $('newBtn').addEventListener('click', openNew);
  $('dailyBtn').addEventListener('click', openDaily);
  $('portfolioBtn').addEventListener('click', openPortfolio);
  $('lightBtn').addEventListener('click', function () {
    prefs.darkroom = !document.documentElement.classList.contains('darkroom');
    save(KEY_PREFS, prefs);
    applyTheme();
  });
  $('undoBtn').addEventListener('click', undo);
  $('eraseBtn').addEventListener('click', function () { input(0); });
  $('notesBtn').addEventListener('click', toggleNotes);
  $('hintBtn').addEventListener('click', hint);
  $('holdBtn').addEventListener('click', function () { S && S.running ? hold() : resume(); });
  $('veil').addEventListener('click', resume);
  $('sheetModal').addEventListener('click', function (e) { if (e.target === this) closeSheet(); });
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && S && S.running && !S.done) { hold(); }
  });
  window.addEventListener('pagehide', persist);

  var saved = load(KEY_GAME, null);
  if (saved && saved.grid && saved.solution) {
    restore(saved);
    toast('Contact sheet restored');
  } else {
    newGame('medium');
    S.running = false;              // board on show; the clock starts on first touch
  }
  startTimer();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

})();
