/* ArtLikeUs Sudoku — puzzle engine.
   Generates puzzles with a guaranteed-unique solution and rates them by the
   human techniques needed to crack them, so "Test Shoot" really is easier
   than "Cover Story". No dependencies, no build step. */
(function (global) {
'use strict';

var ALL = 0x3FE;                       // bits 1..9 set

/* ---------- lookup tables ---------- */
var BITS = new Uint8Array(1024);       // popcount
for (var i = 1; i < 1024; i++) BITS[i] = BITS[i >> 1] + (i & 1);
var DIGIT = new Uint8Array(1024);      // digit of a single-bit mask
for (var d = 1; d <= 9; d++) DIGIT[1 << d] = d;

var ROW = new Uint8Array(81), COL = new Uint8Array(81), BOX = new Uint8Array(81);
for (var c = 0; c < 81; c++) {
  ROW[c] = (c / 9) | 0;
  COL[c] = c % 9;
  BOX[c] = ((ROW[c] / 3) | 0) * 3 + ((COL[c] / 3) | 0);
}

var UNITS = [];                        // 27 units of 9 cell indices
for (var u = 0; u < 9; u++) {
  var row = [], col = [], box = [];
  for (var k = 0; k < 9; k++) {
    row.push(u * 9 + k);
    col.push(k * 9 + u);
    box.push(((u / 3) | 0) * 27 + (u % 3) * 3 + ((k / 3) | 0) * 9 + (k % 3));
  }
  UNITS.push(row, col, box);
}
var ROW_UNITS = [], COL_UNITS = [], BOX_UNITS = [];
for (var ui = 0; ui < 27; ui++) {
  (ui % 3 === 0 ? ROW_UNITS : ui % 3 === 1 ? COL_UNITS : BOX_UNITS).push(UNITS[ui]);
}

var PEERS = [];                        // 20 peers per cell
for (var p = 0; p < 81; p++) {
  var seen = {};
  for (var q = 0; q < 81; q++) {
    if (q !== p && (ROW[q] === ROW[p] || COL[q] === COL[p] || BOX[q] === BOX[p])) seen[q] = 1;
  }
  PEERS.push(Object.keys(seen).map(Number));
}

/* ---------- deterministic RNG (so the daily assignment matches everywhere) ---------- */
function mulberry32(a) {
  a = a >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSeed(str) {
  var h = 2166136261 >>> 0;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/* ---------- basics ---------- */
function maskDigits(mask) {
  var out = [];
  for (var d = 1; d <= 9; d++) if (mask & (1 << d)) out.push(d);
  return out;
}
function shuffle(arr, rand) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = (rand() * (i + 1)) | 0;
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

/* ---------- a random complete grid ---------- */
function solvedGrid(rand) {
  var g = new Uint8Array(81);
  var rowM = new Uint16Array(9), colM = new Uint16Array(9), boxM = new Uint16Array(9);

  function fill(i) {
    if (i === 81) return true;
    var avail = ALL & ~(rowM[ROW[i]] | colM[COL[i]] | boxM[BOX[i]]);
    var digits = shuffle(maskDigits(avail), rand);
    for (var n = 0; n < digits.length; n++) {
      var v = digits[n], bit = 1 << v;
      g[i] = v; rowM[ROW[i]] |= bit; colM[COL[i]] |= bit; boxM[BOX[i]] |= bit;
      if (fill(i + 1)) return true;
      g[i] = 0; rowM[ROW[i]] &= ~bit; colM[COL[i]] &= ~bit; boxM[BOX[i]] &= ~bit;
    }
    return false;
  }
  fill(0);
  return g;
}

/* ---------- brute-force solution counter (stops early at `limit`) ---------- */
function countSolutions(grid, limit) {
  var g = Uint8Array.from(grid);
  var rowM = new Uint16Array(9), colM = new Uint16Array(9), boxM = new Uint16Array(9);
  for (var i = 0; i < 81; i++) {
    if (g[i]) {
      var b = 1 << g[i];
      rowM[ROW[i]] |= b; colM[COL[i]] |= b; boxM[BOX[i]] |= b;
    }
  }
  var count = 0;

  function rec() {
    var best = -1, bestMask = 0, bestCount = 10;
    for (var i = 0; i < 81; i++) {
      if (g[i]) continue;
      var m = ALL & ~(rowM[ROW[i]] | colM[COL[i]] | boxM[BOX[i]]);
      var n = BITS[m];
      if (n === 0) return;                     // dead end
      if (n < bestCount) { bestCount = n; best = i; bestMask = m; if (n === 1) break; }
    }
    if (best === -1) { count++; return; }
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d;
      if (!(bestMask & bit)) continue;
      g[best] = d; rowM[ROW[best]] |= bit; colM[COL[best]] |= bit; boxM[BOX[best]] |= bit;
      rec();
      g[best] = 0; rowM[ROW[best]] &= ~bit; colM[COL[best]] &= ~bit; boxM[BOX[best]] &= ~bit;
      if (count >= limit) return;
    }
  }
  rec();
  return count;
}

function solve(grid) {
  var g = Uint8Array.from(grid);
  var rowM = new Uint16Array(9), colM = new Uint16Array(9), boxM = new Uint16Array(9);
  for (var i = 0; i < 81; i++) {
    if (g[i]) { var b = 1 << g[i]; rowM[ROW[i]] |= b; colM[COL[i]] |= b; boxM[BOX[i]] |= b; }
  }
  function rec() {
    var best = -1, bestMask = 0, bestCount = 10;
    for (var i = 0; i < 81; i++) {
      if (g[i]) continue;
      var m = ALL & ~(rowM[ROW[i]] | colM[COL[i]] | boxM[BOX[i]]);
      var n = BITS[m];
      if (n === 0) return false;
      if (n < bestCount) { bestCount = n; best = i; bestMask = m; if (n === 1) break; }
    }
    if (best === -1) return true;
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d;
      if (!(bestMask & bit)) continue;
      g[best] = d; rowM[ROW[best]] |= bit; colM[COL[best]] |= bit; boxM[BOX[best]] |= bit;
      if (rec()) return true;
      g[best] = 0; rowM[ROW[best]] &= ~bit; colM[COL[best]] &= ~bit; boxM[BOX[best]] &= ~bit;
    }
    return false;
  }
  return rec() ? g : null;
}

/* ---------- candidates ---------- */
function candidates(g) {
  var cand = new Uint16Array(81);
  var rowM = new Uint16Array(9), colM = new Uint16Array(9), boxM = new Uint16Array(9);
  for (var i = 0; i < 81; i++) {
    if (g[i]) { var b = 1 << g[i]; rowM[ROW[i]] |= b; colM[COL[i]] |= b; boxM[BOX[i]] |= b; }
  }
  for (var j = 0; j < 81; j++) {
    cand[j] = g[j] ? 0 : (ALL & ~(rowM[ROW[j]] | colM[COL[j]] | boxM[BOX[j]]));
  }
  return cand;
}

/* ---------- human-style solver, used to rate difficulty ----------
   level 1 singles · 2 locked candidates / naked pairs · 3 triples & hidden pairs
   4 x-wing · 5 beyond these (needs trial and error) */
function analyze(puzzle) {
  var g = Uint8Array.from(puzzle);
  var cand = candidates(g);
  var level = 0, empty = 0, i;
  for (i = 0; i < 81; i++) if (!g[i]) empty++;

  // How much work each move costs the solver's eyes. A grid cracked by naked
  // singles alone is a stroll; hidden singles in a sparse grid are not.
  var COST = { naked: 1, hidden: 3, locked: 8, pair: 12, hpair: 18, triple: 22, xwing: 35 };
  var counts = { naked: 0, hidden: 0, locked: 0, pair: 0, hpair: 0, triple: 0, xwing: 0 };

  function place(idx, val) {
    g[idx] = val; cand[idx] = 0; empty--;
    var bit = ~(1 << val), peers = PEERS[idx];
    for (var n = 0; n < peers.length; n++) cand[peers[n]] &= bit;
  }
  function broken() {
    for (var n = 0; n < 81; n++) if (!g[n] && !cand[n]) return true;
    return false;
  }

  function nakedSingles() {
    var did = false;
    for (var n = 0; n < 81; n++) {
      if (!g[n] && BITS[cand[n]] === 1) { place(n, DIGIT[cand[n]]); counts.naked++; did = true; }
    }
    return did;
  }
  function hiddenSingles() {
    var did = false;
    for (var u = 0; u < UNITS.length; u++) {
      var unit = UNITS[u];
      for (var d = 1; d <= 9; d++) {
        var bit = 1 << d, spot = -1, hits = 0, taken = false;
        for (var k = 0; k < 9; k++) {
          var idx = unit[k];
          if (g[idx] === d) { taken = true; break; }
          if (cand[idx] & bit) { hits++; spot = idx; }
        }
        if (!taken && hits === 1) { place(spot, d); counts.hidden++; did = true; }
      }
    }
    return did;
  }
  function lockedCandidates() {
    var did = false, k, idx, n;
    // pointing: digit confined to one row/col inside a box
    for (var b = 0; b < 9; b++) {
      var box = BOX_UNITS[b];
      for (var d = 1; d <= 9; d++) {
        var bit = 1 << d, cells = [];
        for (k = 0; k < 9; k++) { idx = box[k]; if (cand[idx] & bit) cells.push(idx); }
        if (cells.length < 2) continue;
        var sameRow = cells.every(function (x) { return ROW[x] === ROW[cells[0]]; });
        var sameCol = cells.every(function (x) { return COL[x] === COL[cells[0]]; });
        if (sameRow || sameCol) {
          var line = sameRow ? ROW_UNITS[ROW[cells[0]]] : COL_UNITS[COL[cells[0]]];
          var hit = false;
          for (k = 0; k < 9; k++) {
            idx = line[k];
            if (BOX[idx] !== b && (cand[idx] & bit)) { cand[idx] &= ~bit; hit = true; }
          }
          if (hit) { counts.locked++; did = true; }
        }
      }
    }
    // claiming: digit in a row/col confined to one box
    var lines = ROW_UNITS.concat(COL_UNITS);
    for (var l = 0; l < lines.length; l++) {
      var line2 = lines[l];
      for (var d2 = 1; d2 <= 9; d2++) {
        var bit2 = 1 << d2, cells2 = [];
        for (k = 0; k < 9; k++) { idx = line2[k]; if (cand[idx] & bit2) cells2.push(idx); }
        if (cells2.length < 2) continue;
        var box0 = BOX[cells2[0]];
        if (!cells2.every(function (x) { return BOX[x] === box0; })) continue;
        var boxCells = BOX_UNITS[box0], hit2 = false;
        for (k = 0; k < 9; k++) {
          idx = boxCells[k];
          if (cells2.indexOf(idx) === -1 && (cand[idx] & bit2)) { cand[idx] &= ~bit2; hit2 = true; }
        }
        if (hit2) { counts.locked++; did = true; }
      }
    }
    return did;
  }
  function nakedSubsets(size) {
    var did = false;
    for (var u = 0; u < UNITS.length; u++) {
      var unit = UNITS[u], open = [];
      for (var k = 0; k < 9; k++) {
        var idx = unit[k];
        if (!g[idx] && BITS[cand[idx]] >= 2 && BITS[cand[idx]] <= size) open.push(idx);
      }
      if (open.length <= size) continue;
      combos(open, size, function (group) {
        var mask = 0;
        for (var n = 0; n < group.length; n++) mask |= cand[group[n]];
        if (BITS[mask] !== size) return;
        var hit = false;
        for (var k2 = 0; k2 < 9; k2++) {
          var idx2 = unit[k2];
          if (group.indexOf(idx2) !== -1 || g[idx2]) continue;
          if (cand[idx2] & mask) { cand[idx2] &= ~mask; hit = true; }
        }
        if (hit) { counts[size === 2 ? 'pair' : 'triple']++; did = true; }
      });
    }
    return did;
  }
  function hiddenPairs() {
    var did = false;
    for (var u = 0; u < UNITS.length; u++) {
      var unit = UNITS[u], spots = {};
      for (var d = 1; d <= 9; d++) {
        var bit = 1 << d, list = [];
        for (var k = 0; k < 9; k++) { if (cand[unit[k]] & bit) list.push(unit[k]); }
        if (list.length === 2) spots[d] = list;
      }
      var digits = Object.keys(spots).map(Number);
      for (var a = 0; a < digits.length; a++) {
        for (var b = a + 1; b < digits.length; b++) {
          var A = spots[digits[a]], B = spots[digits[b]];
          if (A[0] !== B[0] || A[1] !== B[1]) continue;
          var keep = (1 << digits[a]) | (1 << digits[b]), hit = false;
          for (var n = 0; n < 2; n++) {
            if (cand[A[n]] & ~keep) { cand[A[n]] &= keep; hit = true; }
          }
          if (hit) { counts.hpair++; did = true; }
        }
      }
    }
    return did;
  }
  function xWing() {
    var did = false;
    var sets = [{ lines: ROW_UNITS, key: COL, other: COL_UNITS }, { lines: COL_UNITS, key: ROW, other: ROW_UNITS }];
    for (var s = 0; s < sets.length; s++) {
      var lines = sets[s].lines, key = sets[s].key, other = sets[s].other;
      for (var d = 1; d <= 9; d++) {
        var bit = 1 << d, pos = [];
        for (var l = 0; l < 9; l++) {
          var spots = [];
          for (var k = 0; k < 9; k++) if (cand[lines[l][k]] & bit) spots.push(lines[l][k]);
          pos.push(spots.length === 2 ? spots : null);
        }
        for (var a = 0; a < 9; a++) {
          if (!pos[a]) continue;
          for (var b = a + 1; b < 9; b++) {
            if (!pos[b]) continue;
            if (key[pos[a][0]] !== key[pos[b][0]] || key[pos[a][1]] !== key[pos[b][1]]) continue;
            var cross = [key[pos[a][0]], key[pos[a][1]]], hit = false;
            for (var ci = 0; ci < 2; ci++) {
              var unit = other[cross[ci]];
              for (var k2 = 0; k2 < 9; k2++) {
                var idx = unit[k2];
                if (idx === pos[a][0] || idx === pos[a][1] || idx === pos[b][0] || idx === pos[b][1]) continue;
                if (cand[idx] & bit) { cand[idx] &= ~bit; hit = true; }
              }
            }
            if (hit) { counts.xwing++; did = true; }
          }
        }
      }
    }
    return did;
  }

  var steps = [
    { fn: nakedSingles, lv: 1 }, { fn: hiddenSingles, lv: 1 },
    { fn: lockedCandidates, lv: 2 }, { fn: function () { return nakedSubsets(2); }, lv: 2 },
    { fn: hiddenPairs, lv: 3 }, { fn: function () { return nakedSubsets(3); }, lv: 3 },
    { fn: xWing, lv: 4 }
  ];

  function score() {
    var s = 0;
    for (var key in counts) s += counts[key] * COST[key];
    return s;
  }

  while (empty > 0) {
    if (broken()) return { solved: false, level: 5, score: 999, counts: counts, grid: g };
    var moved = false;
    for (var s2 = 0; s2 < steps.length; s2++) {
      if (steps[s2].fn()) { level = Math.max(level, steps[s2].lv); moved = true; break; }
    }
    if (!moved) break;
  }
  return empty === 0
    ? { solved: true, level: level || 1, score: score(), counts: counts, grid: g }
    : { solved: false, level: 5, score: 999, counts: counts, grid: g };
}

function combos(list, size, cb) {
  var picked = [];
  (function rec(start) {
    if (picked.length === size) { cb(picked.slice()); return; }
    for (var i = start; i < list.length; i++) {
      picked.push(list[i]);
      rec(i + 1);
      picked.pop();
    }
  })(0);
}

/* ---------- generation ---------- */
/* Bands come from sampling the scorer across hundreds of generated grids:
   a maximally dug puzzle scores ~50 at the soft end and ~165 at the hard end,
   and roughly one in six resists the technique set entirely (that's Cover Story). */
var SPEC = {
  easy:   { floor: 36, scoreMin: 0,   scoreMax: 62,  aim: 48,  cap: true,  tries: 6 },
  medium: { floor: 30, scoreMin: 63,  scoreMax: 98,  aim: 82,  cap: true,  tries: 12 },
  hard:   { floor: 24, scoreMin: 100, scoreMax: 998, aim: 130, cap: false, tries: 24 },
  expert: { floor: 22, scoreMin: 999, scoreMax: 999, aim: 999, cap: false, tries: 30 }
};

function dig(solution, rand, spec) {
  var g = Uint8Array.from(solution);
  var floor = spec.floor - ((rand() * 3) | 0);   // a little variety within the tier
  var pairs = [];
  for (var i = 0; i < 41; i++) pairs.push([i, 80 - i]);   // 180° rotational symmetry
  shuffle(pairs, rand);
  var clues = 81;

  for (var n = 0; n < pairs.length; n++) {
    var a = pairs[n][0], b = pairs[n][1];
    var single = a === b;
    var va = g[a], vb = g[b];
    var drop = single ? (va ? 1 : 0) : (va ? 1 : 0) + (vb ? 1 : 0);
    if (!drop || clues - drop < floor) continue;

    g[a] = 0; g[b] = 0;
    var ok = countSolutions(g, 2) === 1;
    if (ok && spec.cap) {
      var r = analyze(g);                     // don't dig past the tier's ceiling
      ok = r.solved && r.score <= spec.scoreMax;
    }
    if (ok) clues -= drop;
    else { g[a] = va; g[b] = vb; }
  }
  return { puzzle: g, clues: clues };
}

function generate(opts) {
  opts = opts || {};
  var difficulty = SPEC[opts.difficulty] ? opts.difficulty : 'medium';
  var spec = SPEC[difficulty];
  var seed = (opts.seed == null ? (Math.random() * 4294967296) >>> 0 : opts.seed) >>> 0;
  var rand = mulberry32(seed);
  var best = null;

  for (var t = 0; t < spec.tries; t++) {
    var solution = solvedGrid(rand);
    var dug = dig(solution, rand, spec);
    var r = analyze(dug.puzzle);
    var out = {
      puzzle: Array.from(dug.puzzle), solution: Array.from(solution),
      clues: dug.clues, level: r.solved ? r.level : 5, score: r.score,
      difficulty: difficulty, seed: seed
    };
    if (r.score >= spec.scoreMin && r.score <= spec.scoreMax) return out;
    if (!best || Math.abs(out.score - spec.aim) < Math.abs(best.score - spec.aim)) best = out;
  }
  return best;
}

/* ---------- helpers used by the app ---------- */
function conflicts(grid) {
  var bad = {};
  for (var u = 0; u < UNITS.length; u++) {
    var unit = UNITS[u], seen = {};
    for (var k = 0; k < 9; k++) {
      var idx = unit[k], v = grid[idx];
      if (!v) continue;
      if (seen[v] != null) { bad[idx] = 1; bad[seen[v]] = 1; }
      else seen[v] = idx;
    }
  }
  return bad;
}

global.Sudoku = {
  ALL: ALL, BITS: BITS, DIGIT: DIGIT, ROW: ROW, COL: COL, BOX: BOX,
  UNITS: UNITS, PEERS: PEERS,
  generate: generate, analyze: analyze, solve: solve, solvedGrid: solvedGrid,
  countSolutions: countSolutions, candidates: candidates, conflicts: conflicts,
  maskDigits: maskDigits, hashSeed: hashSeed, mulberry32: mulberry32
};

})(typeof self !== 'undefined' ? self : this);
