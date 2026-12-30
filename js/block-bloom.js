// Block Bloom — original block puzzle for Wisely Arcade.
// Drag (or tap-tap) pieces onto an 8x8 board; full rows AND columns clear.
// Two ways to play: Endless (best score) and a 100-level climb with targets.
// Vanilla JS + canvas only. Core logic is DOM-free and exported for node tests.
(function () {
  'use strict';

  // ---------------------------------------------------------------- RNG
  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    function next() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    next.state = function (v) { if (v !== undefined) a = v; return a; };
    return next;
  }
  function hashSeed() {
    var h = 2166136261;
    for (var i = 0; i < arguments.length; i++) {
      h ^= (arguments[i] * 16777619) & 0xffffff;
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // ---------------------------------------------------------------- shapes
  // Every shape: list of [r,c] cells + bounding box. No shape is copied from
  // any other game — these are generic polyominoes drawn in our own style.
  function S(cells) {
    var h = 0, w = 0, i;
    for (i = 0; i < cells.length; i++) { h = Math.max(h, cells[i][0] + 1); w = Math.max(w, cells[i][1] + 1); }
    return { cells: cells, h: h, w: w, n: cells.length };
  }
  var SMALL = [
    S([[0, 0]]),                                   // single
    S([[0, 0], [0, 1]]), S([[0, 0], [1, 0]]),      // dominoes
    S([[0, 0], [0, 1], [0, 2]]), S([[0, 0], [1, 0], [2, 0]]), // triomino lines
    S([[0, 0], [0, 1], [1, 0]]), S([[0, 0], [0, 1], [1, 1]]),
    S([[0, 0], [1, 0], [1, 1]]), S([[0, 1], [1, 0], [1, 1]]), // corner trominoes
    S([[0, 0], [0, 1], [1, 0], [1, 1]])            // 2x2 square
  ];
  var MEDIUM = [
    S([[0, 0], [0, 1], [0, 2], [0, 3]]), S([[0, 0], [1, 0], [2, 0], [3, 0]]), // line 4
    S([[0, 0], [1, 0], [2, 0], [2, 1]]), S([[0, 0], [1, 0], [1, 1], [1, 2]]),
    S([[0, 0], [0, 1], [0, 2], [1, 0]]), S([[0, 0], [0, 1], [0, 2], [1, 2]]),
    S([[0, 1], [1, 1], [2, 0], [2, 1]]), S([[0, 0], [0, 1], [1, 1], [2, 1]]),
    S([[0, 0], [0, 1], [0, 2], [1, 1]]), S([[0, 1], [1, 0], [1, 1], [1, 2]]),
    S([[0, 1], [1, 0], [1, 1], [2, 1]]), S([[0, 0], [1, 0], [1, 1], [2, 0]]), // T tetrominoes
    S([[0, 1], [0, 2], [1, 0], [1, 1]]), S([[0, 0], [1, 0], [1, 1], [2, 1]])  // skew
  ];
  var LARGE = [
    S([[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]]), S([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]), // line 5
    S([[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]]), S([[0, 0], [0, 1], [1, 0], [1, 1], [2, 1]]), // P pentominoes
    S([[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]]), S([[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]]), // T5 + plus
    S([[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]]),                                            // U
    S([[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]), S([[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]]), // big corners
    S([[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]]),                                    // 2x3 slab
    S([[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]])                                     // 3x2 slab
  ];
  var COLORS = 7;

  // Pool mix by climb tier. Weights are [small, medium, large].
  function tierWeights(level) {
    if (level <= 0) return [3, 4, 1];        // endless: friendly mix
    if (level <= 20) return [5, 3, 0];
    if (level <= 45) return [4, 5, 1];
    if (level <= 75) return [3, 5, 3];
    return [3, 5, 2];
  }
  function pickShape(rng, level) {
    var w = tierWeights(level);
    var pools = [SMALL, MEDIUM, LARGE];
    var total = w[0] + w[1] + w[2], roll = rng() * total, pi = 0;
    while (roll >= w[pi]) { roll -= w[pi]; pi++; }
    var pool = pools[pi];
    return pool[Math.floor(rng() * pool.length)];
  }
  function dealSet(rng, level) {
    var out = [], i, larges = 0;
    for (i = 0; i < 3; i++) {
      var shape = pickShape(rng, level);
      if (shape.n >= 5) {
        larges++;
        if (larges > 1) { // fairness cap: never more than one big piece per set
          var guard = 0;
          while (shape.n >= 5 && guard < 12) { shape = pickShape(rng, level); guard++; }
          if (shape.n >= 5) shape = SMALL[Math.floor(rng() * SMALL.length)];
        }
      }
      out.push({ shape: shape, color: Math.floor(rng() * COLORS) });
    }
    return out;
  }
  // Fair dealing for live play: re-deal (on the same rng stream) until at
  // least one offered piece fits the current board, so a fresh set is never
  // dead on arrival. Stuck boards can still develop from the player's own
  // placements — that is the game.
  function dealPlayableSet(rng, level, board) {
    var filled = filledCount(board);
    var best = null, bestFits = -1, tries = 0;
    while (tries < 40) {
      var set = dealSet(rng, level);
      var fits = 0, i;
      for (i = 0; i < set.length; i++) if (fitsAnywhere(board, set[i].shape)) fits++;
      if (fits > bestFits) { best = set; bestFits = fits; }
      if (fits >= 2 || (filled <= 8 && fits >= 1) || fits === 3) return set;
      tries++;
    }
    return best;
  }

  // ---------------------------------------------------------------- board
  var N = 8;
  function emptyBoard() {
    var b = [], r, c;
    for (r = 0; r < N; r++) { b.push([]); for (c = 0; c < N; c++) b[r].push(-1); }
    return b;
  }
  function cloneBoard(b) { return b.map(function (row) { return row.slice(); }); }
  function canPlace(board, shape, br, bc) {
    var i, r, c;
    for (i = 0; i < shape.cells.length; i++) {
      r = br + shape.cells[i][0]; c = bc + shape.cells[i][1];
      if (r < 0 || c < 0 || r >= N || c >= N || board[r][c] !== -1) return false;
    }
    return true;
  }
  function fitsAnywhere(board, shape) {
    var r, c;
    for (r = 0; r <= N - shape.h; r++) for (c = 0; c <= N - shape.w; c++) {
      if (canPlace(board, shape, r, c)) return true;
    }
    return false;
  }
  function anyFit(board, pieces) {
    for (var i = 0; i < pieces.length; i++) {
      if (pieces[i] && fitsAnywhere(board, pieces[i].shape)) return true;
    }
    return false;
  }
  function findClears(board) {
    var rows = [], cols = [], r, c, full;
    for (r = 0; r < N; r++) {
      full = true;
      for (c = 0; c < N; c++) if (board[r][c] === -1) { full = false; break; }
      if (full) rows.push(r);
    }
    for (c = 0; c < N; c++) {
      full = true;
      for (r = 0; r < N; r++) if (board[r][c] === -1) { full = false; break; }
      if (full) cols.push(c);
    }
    return { rows: rows, cols: cols, count: rows.length + cols.length };
  }
  // Place a piece: returns {board, gained, lines} or null when illegal.
  function place(board, piece, br, bc) {
    if (!canPlace(board, piece.shape, br, bc)) return null;
    var b = cloneBoard(board), i;
    for (i = 0; i < piece.shape.cells.length; i++) {
      b[br + piece.shape.cells[i][0]][bc + piece.shape.cells[i][1]] = piece.color;
    }
    var cl = findClears(b);
    var gained = piece.shape.n + (cl.count > 0 ? cl.count * cl.count * 10 : 0);
    if (cl.count > 0) {
      cl.rows.forEach(function (r) { for (var c = 0; c < N; c++) b[r][c] = -1; });
      cl.cols.forEach(function (c) { for (var r = 0; r < N; r++) b[r][c] = -1; });
    }
    return { board: b, gained: gained, lines: cl.count, clears: cl };
  }
  function filledCount(board) {
    var n = 0, r, c;
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) if (board[r][c] !== -1) n++;
    return n;
  }

  // ---------------------------------------------------------------- levels
  function levelParams(level) {
    var L = Math.max(1, Math.min(100, level | 0));
    // Toughness pass: prefill only (target scores untouched — they need bot
    // re-verification). lateFill is 0 for L<=20, so early levels are identical.
    var lateFill = L <= 20 ? 0 : L <= 60 ? Math.floor((L - 20) / 10) : 4 + Math.floor((L - 60) / 8);
    var prefill = L <= 10 ? 0 : Math.min(22, Math.floor((L - 10) * 16 / 90) + 2 + lateFill);
    var setsTotal = 6 + Math.ceil(L / 8) + (L >= 60 ? 1 : 0) + (L >= 85 ? 1 : 0);
    var targetScore = 30 + Math.round(1.5 * (L - 1)) + Math.floor((L - 1) * (L - 1) / 80);
    var targetLines = (L % 3 === 0) ? 1 + Math.floor(L / 9) : 0;
    return { level: L, prefill: prefill, setsTotal: setsTotal, targetScore: targetScore, targetLines: targetLines };
  }
  // Deterministic pre-filled board for a level. Invariants: exactly `prefill`
  // cells, no row or column over 5 filled, no full line, and at least one
  // piece from the level's first dealt set fits somewhere.
  // Three endgame levels drew deal streams that even a look-ahead test bot
  // could not survive (43-73 pts vs ~270 targets); their seeds are nudged by
  // these fixed offsets, found and verified with that same bot at build time.
  var SEED_TWEAKS = { 91: 1, 93: 2, 94: 1 };
  function genLevel(level) {
    var p = levelParams(level);
    var dealSeed = hashSeed(977, p.level * 31 + 7 + (SEED_TWEAKS[p.level] || 0));
    var firstSet = dealSet(makeRng(dealSeed), p.level);
    var board = emptyBoard(), tries = 0;
    while (tries < 400) {
      tries++;
      var rng = makeRng(hashSeed(31337, p.level, tries));
      board = emptyBoard();
      var rowFill = [0, 0, 0, 0, 0, 0, 0, 0], colFill = [0, 0, 0, 0, 0, 0, 0, 0];
      var placedCells = 0, guard = 0;
      while (placedCells < p.prefill && guard < 500) {
        guard++;
        var r = Math.floor(rng() * N), c = Math.floor(rng() * N);
        if (board[r][c] !== -1 || rowFill[r] >= 5 || colFill[c] >= 5) continue;
        board[r][c] = Math.floor(rng() * COLORS);
        rowFill[r]++; colFill[c]++; placedCells++;
      }
      if (placedCells < p.prefill) continue;
      if (findClears(board).count > 0) continue;
      if (p.prefill > 0 && !anyFit(board, firstSet)) continue;
      break;
    }
    return { params: p, board: board, dealSeed: dealSeed };
  }
  function starsFor(params, setsUsed) {
    if (setsUsed <= Math.ceil(params.setsTotal * 0.4)) return 3;
    if (setsUsed <= Math.ceil(params.setsTotal * 0.65)) return 2;
    return 1;
  }

  var Core = {
    N: N, COLORS: COLORS, SMALL: SMALL, MEDIUM: MEDIUM, LARGE: LARGE,
    makeRng: makeRng, hashSeed: hashSeed, dealSet: dealSet, dealPlayableSet: dealPlayableSet, pickShape: pickShape,
    emptyBoard: emptyBoard, cloneBoard: cloneBoard, canPlace: canPlace,
    fitsAnywhere: fitsAnywhere, anyFit: anyFit, findClears: findClears,
    place: place, filledCount: filledCount,
    levelParams: levelParams, genLevel: genLevel, starsFor: starsFor
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Core; }
  if (typeof document === 'undefined') return;

  // ================================================================ BROWSER
  var LS_KEY = 'wisely-block-bloom';
  var progress = { unlocked: 1, current: 1, stars: {}, best: 0 };
  try {
    var saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (saved) {
      progress.unlocked = Math.max(1, Math.min(100, saved.unlocked || 1));
      progress.current = Math.max(1, Math.min(100, saved.current || progress.unlocked));
      progress.stars = saved.stars || {};
      progress.best = saved.best || 0;
    }
  } catch (e) { /* private mode: play without saving */ }
  function saveProgress() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(progress)); } catch (e) {}
  }

  var cv = document.getElementById('bbloom');
  var ctx = cv.getContext('2d');
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var elScore = document.getElementById('bb-score');
  var elLevel = document.getElementById('bb-level');
  var elBest = document.getElementById('bb-best');
  var elStatus = document.getElementById('bb-status');
  var over = document.getElementById('bb-over');
  var overTitle = document.getElementById('bb-over-title');
  var overStats = document.getElementById('bb-over-stats');
  var btnMain = document.getElementById('bb-ov-main');
  var btnAlt = document.getElementById('bb-ov-alt');
  var picker = document.getElementById('bb-picker');
  var pickerGrid = document.getElementById('bb-picker-grid');

  // Logical canvas 440x680; the backing store follows the screen's pixel density.
  var CW = 440, CH = 680, BX = 24, BY = 100, CELL = 49, BOARD_PX = CELL * N; // board: 24..416 x 100..492
  var TRAY_Y = 528, TRAY_H = 136, SLOT_W = CW / 3, TAU = Math.PI * 2;
  var DPR = 2;

  var G = null; // game state
  function newState() {
    return {
      mode: 'menu', board: emptyBoard(), tray: [null, null, null],
      score: 0, lines: 0, rng: makeRng(1), level: 0, params: null,
      setsUsed: 0, over: true, selected: -1, drag: null, hover: null,
      dealtAt: 0
    };
  }
  G = newState();

  var SAVE = 'wa_bloom_run', history = [], undos = 3, DAILY_GOAL = 150;
  function snap() {
    return { mode: G.mode, daily: !!G.daily, day: WAKit.day(), level: G.level, score: G.score, lines: G.lines,
      setsUsed: G.setsUsed, rng: G.rng.state(), board: cloneBoard(G.board), tray: G.tray.slice(), undos: undos };
  }
  function restore(d) {
    var rng = makeRng(1); rng.state(d.rng);
    var params = d.mode === 'level' ? genLevel(d.level).params : null;
    G = newState();
    G.mode = d.mode; G.daily = d.daily; G.level = d.level; G.params = params; G.over = false;
    G.score = d.score; G.lines = d.lines; G.setsUsed = d.setsUsed; G.rng = rng;
    G.board = cloneBoard(d.board); G.tray = d.tray.slice();
    clearFx(); hideOverlay(); hidePicker(); updateHud();
  }
  function keep() { if (!G.over) { var d = snap(); WAKit.write(SAVE, d); } updateTools(); }
  function forget() { try { localStorage.removeItem(SAVE); } catch (e) {} }
  function fresh() { history = []; undos = 3; keep(); }

  function dealTray() {
    G.tray = dealPlayableSet(G.rng, G.mode === 'level' ? G.level : 0, G.board);
    if (G.mode === 'level') G.setsUsed++;
    G.selected = -1; G.drag = null; G.dealtAt = performance.now();
  }
  function setsLeft() { return G.params ? G.params.setsTotal - G.setsUsed : 0; }

  function begin() { clearFx(); hideOverlay(); hidePicker(); updateHud(); fresh(); }
  function startEndless() {
    G = newState();
    G.mode = 'endless'; G.over = false;
    G.rng = makeRng((Date.now() % 2147483647) || 1);
    dealTray(); begin();
  }
  function startLevel(level) {
    var gen = genLevel(level);
    G = newState();
    G.mode = 'level'; G.over = false;
    G.level = gen.params.level; G.params = gen.params;
    G.board = gen.board;
    G.rng = makeRng(gen.dealSeed);
    progress.current = G.level; saveProgress();
    dealTray(); begin();
  }
  function startDaily() {
    G = newState();
    G.mode = 'endless'; G.daily = true; G.over = false;
    G.rng = makeRng(WAKit.day());
    dealTray(); begin();
  }

  function targetMet() {
    if (!G.params) return false;
    if (G.score < G.params.targetScore) return false;
    if (G.params.targetLines > 0 && G.lines < G.params.targetLines) return false;
    return true;
  }
  function afterTrayEmpty() {
    if (G.mode === 'endless') { dealTray(); checkStuck(); return; }
    if (G.setsUsed < G.params.setsTotal) { dealTray(); checkStuck(); return; }
    levelFail('Out of pieces — the target slipped away this time.');
  }
  function checkStuck() {
    var remaining = G.tray.filter(function (p) { return p; });
    if (remaining.length === 0) return;
    if (!anyFit(G.board, remaining)) {
      if (G.mode === 'endless') endlessOver();
      else levelFail('No piece fits anywhere — the grid filled up in the wrong places.');
    }
  }

  function tryPlace(idx, br, bc) {
    if (G.over) return false;
    var piece = G.tray[idx];
    if (!piece) return false;
    var res = place(G.board, piece, br, bc);
    if (!res) return false;
    history.push(snap()); if (history.length > 3) history.shift();
    WAKit.tone(res.lines ? 520 : 200, 0.12, res.lines ? 'triangle' : 'sine');
    for (var n = 0; n < res.lines; n++) {
      WAKit.tone(660 + 160 * n, 0.22, 'triangle', 0.08 * (n + 1));
      WAKit.tone(990 + 240 * n, 0.3, 'sine', 0.08 * (n + 1) + 0.05);
    }
    var pre = cloneBoard(G.board);
    piece.shape.cells.forEach(function (cell) { pre[br + cell[0]][bc + cell[1]] = piece.color; });
    placeFx(piece, br, bc);
    if (res.lines) clearLinesFx(pre, res, br + piece.shape.h / 2, bc + piece.shape.w / 2);
    G.board = res.board;
    G.score += res.gained;
    G.lines += res.lines;
    G.tray[idx] = null;
    G.selected = -1; G.drag = null;
    if (G.mode === 'endless' && G.score > progress.best) {
      if (progress.best > 0 && !G.toldBest) { banner('NEW BEST!', '#ffd76a'); G.toldBest = true; }
      progress.best = G.score; G.newBest = true; saveProgress();
    }
    updateHud();
    if (G.mode === 'level' && targetMet()) { levelClear(); return true; }
    if (G.tray.every(function (p) { return !p; })) afterTrayEmpty();
    else checkStuck();
    if (G.daily && G.score >= DAILY_GOAL) WAKit.mark('bloom');
    updateHud(); keep();
    return true;
  }

  // Let the burst play before the result panel covers the board.
  function later(o) {
    var game = G;
    setTimeout(function () { if (game === G && G.over) showOverlay(o); }, REDUCED ? 0 : 1100);
  }
  function levelClear() {
    G.over = true;
    history = []; forget(); updateTools();
    var stars = starsFor(G.params, G.setsUsed);
    var key = String(G.level);
    if (!progress.stars[key] || progress.stars[key] < stars) progress.stars[key] = stars;
    if (G.level >= progress.unlocked && G.level < 100) progress.unlocked = G.level + 1;
    if (G.level < 100) progress.current = G.level + 1;
    saveProgress();
    celebrate();
    [523, 659, 784, 1047].forEach(function (f, i) { WAKit.tone(f, 0.3, 'triangle', 0.35 + i * 0.12); });
    var starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    later({
      title: 'Level ' + G.level + ' cleared! ' + starStr,
      stats: 'Score ' + G.score + ' · Lines ' + G.lines + ' · Sets used ' + G.setsUsed + ' of ' + G.params.setsTotal,
      mainLabel: G.level < 100 ? 'Next level ▶' : 'Play level 100 again',
      mainFn: function () { startLevel(G.level < 100 ? G.level + 1 : 100); },
      altLabel: 'All levels',
      altFn: openPicker
    });
  }
  function levelFail(reason) {
    if (G.over) return;
    G.over = true; forget();
    later({
      title: 'Level ' + G.level + ' — not yet',
      stats: reason + ' Score ' + G.score + ' of ' + G.params.targetScore +
        (G.params.targetLines ? ' · Lines ' + G.lines + ' of ' + G.params.targetLines : ''),
      mainLabel: 'Try again',
      mainFn: function () { startLevel(G.level); },
      altLabel: 'All levels',
      altFn: openPicker
    });
  }
  function endlessOver() {
    if (G.over) return;
    G.over = true; forget();
    later({
      title: G.newBest ? 'New best score! 🏆' : 'No more moves',
      stats: 'Score ' + G.score + ' · Lines cleared ' + G.lines + ' · Best ' + progress.best,
      mainLabel: 'Play again',
      mainFn: startEndless,
      altLabel: 'Level mode',
      altFn: function () { startLevel(progress.current); }
    });
  }

  // ---------------------------------------------------------------- HUD / overlays
  function updateHud() {
    elScore.textContent = G.score;
    elLevel.textContent = G.mode === 'level' ? G.level : (G.mode === 'endless' ? '∞' : '—');
    elBest.textContent = progress.best > 0 ? progress.best : '—';
    if (G.mode === 'level' && G.params) {
      elStatus.textContent = 'Target: ' + G.score + '/' + G.params.targetScore + ' pts' +
        (G.params.targetLines ? ' · Lines ' + G.lines + '/' + G.params.targetLines : '') +
        ' · Sets left: ' + setsLeft();
    } else if (G.mode === 'endless') {
      var n = WAKit.count('bloom');
      elStatus.textContent = !G.daily ? 'Endless — lines cleared: ' + G.lines + ' · Best ' + progress.best
        : G.score >= DAILY_GOAL ? '✅ Daily goal reached' + (n > 1 ? ' · 🔥 ' + n + ' days in a row' : '') + ' — keep going!'
        : '📅 Daily board: score ' + G.score + ' / ' + DAILY_GOAL;
    } else {
      elStatus.textContent = 'Pick a mode to start blooming.';
    }
  }
  var mainFn = null, altFn = null;
  function showOverlay(o) {
    overTitle.textContent = o.title;
    overStats.textContent = o.stats || '';
    btnMain.textContent = o.mainLabel;
    btnAlt.textContent = o.altLabel;
    mainFn = o.mainFn; altFn = o.altFn;
    over.classList.remove('hidden');
  }
  function hideOverlay() { over.classList.add('hidden'); }
  btnMain.addEventListener('click', function () { if (mainFn) mainFn(); });
  btnAlt.addEventListener('click', function () { if (altFn) altFn(); });

  function openPicker() {
    hideOverlay();
    pickerGrid.innerHTML = '';
    for (var lv = 1; lv <= 100; lv++) {
      (function (n) {
        var b = document.createElement('button');
        b.className = 'lvl-btn' + (n > progress.unlocked ? ' locked' : '');
        var st = progress.stars[String(n)] || 0;
        b.innerHTML = n + (st ? '<span>' + '★'.repeat(st) + '</span>' : '');
        b.disabled = n > progress.unlocked;
        b.addEventListener('click', function () { startLevel(n); });
        pickerGrid.appendChild(b);
      })(lv);
    }
    picker.classList.remove('hidden');
  }
  function hidePicker() { picker.classList.add('hidden'); }
  document.getElementById('bb-picker-close').addEventListener('click', function () {
    hidePicker();
    if (G.mode === 'menu' || G.over) showMenu();
  });
  document.getElementById('bb-levels').addEventListener('click', openPicker);
  document.getElementById('bb-restart').addEventListener('click', function () {
    if (G.mode === 'level') startLevel(G.level);
    else if (G.daily) startDaily();
    else if (G.mode === 'endless') startEndless();
  });
  function showMenu() {
    showOverlay({
      title: 'Ready to bloom?',
      stats: 'Clear full rows and columns. 100 levels of rising targets — or endless play against your best score.',
      mainLabel: '▶ Level ' + progress.current,
      mainFn: function () { startLevel(progress.current); },
      altLabel: '∞ Endless mode',
      altFn: startEndless
    });
  }

  // ---------------------------------------------------------------- art helpers
  var PALETTE = [ // light, base, dark, petals
    ['#ffb3a1', '#e8402c', '#7c140c', 5],
    ['#ffe59a', '#f2a30f', '#8a4d00', 6],
    ['#a5f7bd', '#1fa653', '#08502a', 4],
    ['#a9d6ff', '#2479dd', '#0b356e', 8],
    ['#e3b8ff', '#8d3fc4', '#3c1263', 7],
    ['#a6fff0', '#0ca897', '#03544d', 3],
    ['#ffc4e0', '#e63d8b', '#771044', 10]
  ];
  function rrOn(g, x, y, w, h, rad) {
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  }
  function rr(x, y, w, h, rad) { rrOn(ctx, x, y, w, h, rad); }
  function lin(g, x0, y0, x1, y1, stops) {
    var gr = g.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) gr.addColorStop(i / (stops.length - 1), stops[i]);
    return gr;
  }
  function makeCanvas(w, h, scale) {
    var c = document.createElement('canvas');
    c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    var g = c.getContext('2d'); g.scale(scale, scale);
    return { c: c, g: g };
  }
  function flower(g, x, y, r, petals, color, centre, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    g.fillStyle = color;
    for (var i = 0; i < petals; i++) {
      g.rotate(TAU / petals);
      g.beginPath(); g.ellipse(0, -r * 0.55, r * Math.min(0.42, 1.7 / petals), r * 0.55, 0, 0, TAU); g.fill();
    }
    g.fillStyle = centre;
    g.beginPath(); g.arc(0, 0, r * 0.24, 0, TAU); g.fill();
    g.restore();
  }

  // Jewel tiles are painted once, then stamped — fast enough for old phones.
  var TILE = [];
  function bakeTiles() {
    TILE = PALETTE.map(function (p) {
      var S = 64, t = makeCanvas(S, S, 2), g = t.g, B = 9;
      rrOn(g, 0, 0, S, S, 13); g.fillStyle = p[2]; g.fill();
      g.save(); rrOn(g, 1, 1, S - 2, S - 2, 12); g.clip();
      function facet(pts, fill) {
        g.beginPath(); g.moveTo(pts[0], pts[1]);
        for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
        g.closePath(); g.fillStyle = fill; g.fill();
      }
      facet([0, 0, S, 0, S - B, B, B, B], p[0]);                       // top bevel
      facet([0, 0, B, B, B, S - B, 0, S], p[1]);                       // left bevel
      facet([S, 0, S, S, S - B, S - B, S - B, B], p[2]);               // right bevel
      facet([0, S, B, S - B, S - B, S - B, S, S], 'rgba(0,0,0,.45)');  // bottom bevel
      g.restore();
      rrOn(g, B, B, S - 2 * B, S - 2 * B, 7);
      g.fillStyle = lin(g, B, B, S - B, S - B, [p[0], p[1], p[1], p[2]]); g.fill();
      flower(g, S / 2, S / 2 + 1.5, 15, p[3], 'rgba(0,0,0,.22)', 'rgba(0,0,0,.2)');
      flower(g, S / 2, S / 2, 15, p[3], 'rgba(255,255,255,.42)', '#fff6c8');
      g.beginPath(); g.moveTo(B + 2, B + 2); g.lineTo(S - B - 2, B + 2);
      g.quadraticCurveTo(S / 2, S * 0.34, B + 2, S * 0.52); g.closePath();
      g.fillStyle = lin(g, 0, B, 0, S * 0.52, ['rgba(255,255,255,.6)', 'rgba(255,255,255,.04)']); g.fill();
      rrOn(g, 1, 1, S - 2, S - 2, 12); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.2; g.stroke();
      return t.c;
    });
  }
  function drawBlock(x, y, size, color, scale, alpha) {
    var s = size * (scale == null ? 1 : scale);
    if (s <= 0) return;
    var a = ctx.globalAlpha;
    ctx.globalAlpha = a * (alpha == null ? 1 : alpha);
    ctx.drawImage(TILE[color], x + (size - s) / 2, y + (size - s) / 2, s, s);
    ctx.globalAlpha = a;
  }

  // ---------------------------------------------------------------- the world
  // Five places, one for every 20 levels.
  var THEMES = [
    { name: 'Spring Dawn', sky: ['#4a5fb0', '#c98fc4', '#ffc9a3', '#ffe9c2'], sun: [318, 0.33, '#fff4cf'], hills: ['#8f86b8', '#5f7f9b', '#3f7a63'], ground: ['#4f9a4a', '#1d4a2b'], water: '#8fb6d8', leaf: ['#f7a8c4', '#ffd0df', '#e9789f'], stars: false },
    { name: 'Summer Meadow', sky: ['#1669c9', '#4aa8ee', '#9fdcff', '#e6f7ff'], sun: [96, 0.2, '#fffbe0'], hills: ['#7ea9cf', '#4d9a86', '#3b8f3f'], ground: ['#62b33c', '#20571f'], water: '#4fb4e6', leaf: ['#3f9b3a', '#6cc04a', '#2c7a32'], stars: false },
    { name: 'Golden Sunset', sky: ['#35205f', '#a93f6e', '#f4793b', '#ffd066'], sun: [220, 0.42, '#fff0b0'], hills: ['#8a4a78', '#62345a', '#3f2a43'], ground: ['#6b5326', '#22190f'], water: '#d9764e', leaf: ['#e8862c', '#f7b23b', '#b9521f'], stars: false },
    { name: 'Autumn Dusk', sky: ['#141a45', '#3d3a78', '#8f5a86', '#e59a72'], sun: [120, 0.4, '#ffd9b0'], hills: ['#55548a', '#3b3a66', '#2b2b46'], ground: ['#4a3a2c', '#140f10'], water: '#6c6ba0', leaf: ['#c2412d', '#e0742b', '#8f2a26'], stars: true },
    { name: 'Moonlit Garden', sky: ['#040820', '#0c1a44', '#1b3568', '#3c5f8c'], sun: [330, 0.2, '#eef4ff'], hills: ['#223a66', '#172b4c', '#0f2233'], ground: ['#14362f', '#040f10'], water: '#2a4f7d', leaf: ['#2d6a6a', '#46908a', '#8fd8d0'], stars: true }
  ];
  function themeIndex() {
    var lv = G.mode === 'level' ? G.level : progress.current;
    if (G.mode === 'endless') return Math.min(4, Math.floor(G.score / 150) % 5);
    return Math.min(4, Math.floor((lv - 1) / 20));
  }
  var scene = { idx: -1, c: null };
  function bakeScene(idx) {
    var T = THEMES[idx], cvs = makeCanvas(CW, CH, DPR), g = cvs.g, rnd = makeRng(900 + idx), i, x;
    var H = 250; // horizon
    g.fillStyle = lin(g, 0, 0, 0, H, T.sky); g.fillRect(0, 0, CW, H + 2);
    if (T.stars) for (i = 0; i < 90; i++) {
      g.fillStyle = 'rgba(255,255,255,' + (0.25 + rnd() * 0.7) + ')';
      g.beginPath(); g.arc(rnd() * CW, rnd() * H * 0.7, 0.4 + rnd(), 0, TAU); g.fill();
    }
    var sx = T.sun[0], sy = H * T.sun[1];
    var halo = g.createRadialGradient(sx, sy, 4, sx, sy, 130);
    halo.addColorStop(0, T.sun[2]); halo.addColorStop(0.16, 'rgba(255,240,200,.5)'); halo.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = halo; g.fillRect(0, 0, CW, H);
    g.fillStyle = T.sun[2]; g.beginPath(); g.arc(sx, sy, 24, 0, TAU); g.fill();
    // three mountain ranges, hazier the farther they are
    [[150, 62, 0], [190, 42, 1], [228, 24, 2]].forEach(function (m) {
      g.beginPath(); g.moveTo(0, H + 4);
      var ph = rnd() * 9;
      for (x = 0; x <= CW + 6; x += 6) {
        g.lineTo(x, m[0] - Math.abs(Math.sin(x * 0.014 + ph)) * m[1] - Math.sin(x * 0.053 + ph * 2) * m[1] * 0.14 - rnd() * 3 + m[1] * 0.4);
      }
      g.lineTo(CW, H + 4); g.closePath();
      g.fillStyle = lin(g, 0, m[0] - m[1], 0, H, [T.hills[m[2]], T.hills[Math.min(2, m[2] + 1)]]); g.fill();
    });
    // pine line along the shore
    g.fillStyle = T.hills[2];
    for (x = -4; x < CW + 8; x += 7 + rnd() * 6) {
      var th = 10 + rnd() * 22;
      g.beginPath(); g.moveTo(x, H - th); g.lineTo(x + 6, H + 2); g.lineTo(x - 6, H + 2); g.fill();
    }
    // lake
    g.fillStyle = lin(g, 0, H, 0, 350, [T.water, T.hills[1]]); g.fillRect(0, H, CW, 100);
    for (i = 0; i < 130; i++) {
      var wy = H + 3 + rnd() * 95, near = Math.abs(rnd() - 0.5) < 0.2;
      g.fillStyle = 'rgba(255,245,215,' + (0.08 + rnd() * 0.22) + ')';
      g.fillRect(near ? sx - 40 + rnd() * 80 : rnd() * CW, wy, 4 + rnd() * 22, 1.2);
    }
    // meadow
    g.beginPath(); g.moveTo(0, 338);
    g.bezierCurveTo(110, 300, 230, 366, 440, 318); g.lineTo(CW, CH); g.lineTo(0, CH); g.closePath();
    g.fillStyle = lin(g, 0, 320, 0, CH, T.ground); g.fill();
    for (i = 0; i < 900; i++) {
      var gx = rnd() * CW, gy = 366 + rnd() * (CH - 366), len = 3 + (gy - 340) * 0.028;
      g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,220,.14)' : 'rgba(0,0,0,.18)';
      g.lineWidth = 1; g.beginPath(); g.moveTo(gx, gy); g.quadraticCurveTo(gx + 1, gy - len * 0.7, gx + rnd() * 6 - 3, gy - len); g.stroke();
    }
    for (i = 0; i < 90; i++) {
      var fx = rnd() * CW, fy = 370 + rnd() * (CH - 380);
      flower(g, fx, fy, 2 + (fy - 340) * 0.012, 5, T.leaf[i % 3], '#ffe27a', rnd() * TAU);
    }
    // framing trees with layered foliage
    [[-6, 1], [446, -1]].forEach(function (tr) {
      var bx = tr[0], d = tr[1];
      g.strokeStyle = '#3a2418'; g.lineCap = 'round';
      g.lineWidth = 22; g.beginPath(); g.moveTo(bx, 390); g.quadraticCurveTo(bx + d * 18, 220, bx + d * 8, 60); g.stroke();
      g.lineWidth = 8; g.beginPath(); g.moveTo(bx + d * 10, 150); g.quadraticCurveTo(bx + d * 50, 90, bx + d * 95, 40); g.stroke();
      for (i = 0; i < 260; i++) {
        var a = rnd() * TAU, q = Math.sqrt(rnd());
        var lx = bx + d * 38 + Math.cos(a) * q * 92, ly = 44 + Math.sin(a) * q * 66;
        g.fillStyle = T.leaf[ly < 36 ? 1 : ly > 70 ? 2 : 0];
        g.beginPath(); g.ellipse(lx, ly, 8 + rnd() * 6, 5 + rnd() * 3, rnd() * TAU, 0, TAU); g.fill();
      }
    });
    bakeFrame(g);
    scene.idx = idx; scene.c = cvs.c;
  }
  // Carved wooden board and tray, baked into the scene.
  function wood(g, x, y, w, h, rad, seed) {
    var rnd = makeRng(seed), i;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 24; g.shadowOffsetY = 12;
    rrOn(g, x, y, w, h, rad); g.fillStyle = '#6b3f20'; g.fill();
    g.restore();
    g.save(); rrOn(g, x, y, w, h, rad); g.clip();
    g.fillStyle = lin(g, x, y, x, y + h, ['#b4763c', '#8b5128', '#5c3118']); g.fillRect(x, y, w, h);
    for (i = 0; i < h / 3; i++) {
      var yy = y + rnd() * h;
      g.strokeStyle = rnd() < 0.6 ? 'rgba(50,22,6,.35)' : 'rgba(255,214,150,.18)';
      g.lineWidth = 0.6 + rnd() * 1.6;
      g.beginPath(); g.moveTo(x, yy);
      g.bezierCurveTo(x + w * 0.3, yy + rnd() * 10 - 5, x + w * 0.65, yy + rnd() * 10 - 5, x + w, yy + rnd() * 6 - 3); g.stroke();
    }
    g.restore();
    rrOn(g, x + 1.5, y + 1.5, w - 3, h - 3, rad - 1); g.strokeStyle = 'rgba(255,226,170,.55)'; g.lineWidth = 2; g.stroke();
  }
  function bakeFrame(g) {
    var view = document.createElement('canvas');
    view.width = g.canvas.width; view.height = g.canvas.height;
    view.getContext('2d').drawImage(g.canvas, 0, 0);
    wood(g, BX - 16, BY - 16, BOARD_PX + 32, BOARD_PX + 32, 22, 41);
    rrOn(g, BX - 4, BY - 4, BOARD_PX + 8, BOARD_PX + 8, 12);
    g.save(); g.clip(); g.drawImage(view, 0, 0, CW, CH); g.restore();
    g.fillStyle = 'rgba(14,10,28,.62)'; g.fill();
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      var x = BX + c * CELL, y = BY + r * CELL;
      rrOn(g, x + 1.5, y + 1.5, CELL - 3, CELL - 3, 9);
      g.fillStyle = lin(g, x, y, x, y + CELL, (r + c) % 2 ? ['rgba(24,21,46,.66)', 'rgba(46,42,76,.55)'] : ['rgba(32,28,58,.62)', 'rgba(58,52,90,.5)']); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 8, y + CELL - 4, CELL - 16, 1.2);
    }
    [[BX - 8, BY - 8], [BX + BOARD_PX + 8, BY - 8], [BX - 8, BY + BOARD_PX + 8], [BX + BOARD_PX + 8, BY + BOARD_PX + 8]].forEach(function (p) {
      var rg = g.createRadialGradient(p[0] - 2, p[1] - 2, 1, p[0], p[1], 6);
      rg.addColorStop(0, '#fff3bd'); rg.addColorStop(1, '#a86c10');
      g.fillStyle = rg; g.beginPath(); g.arc(p[0], p[1], 5.5, 0, TAU); g.fill();
    });
    wood(g, 8, TRAY_Y, CW - 16, TRAY_H, 22, 77);
    for (var i = 0; i < 3; i++) {
      rrOn(g, i * SLOT_W + 15, TRAY_Y + 11, SLOT_W - 30, TRAY_H - 22, 14);
      g.fillStyle = 'rgba(25,10,4,.55)'; g.fill();
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.stroke();
    }
  }

  // ---------------------------------------------------------------- effects
  var bits = [], bursts = [], texts = [], beams = [], pops = {}, shake = 0, shownFill = 0, shownScore = 0;
  function clearFx() { bits = []; bursts = []; texts = []; beams = []; pops = {}; shake = 0; shownScore = G.score; shownFill = fillTarget(); }
  function addBit(kind, x, y, color, speed, up) {
    if (REDUCED || bits.length > 420) return;
    var a = Math.random() * TAU, v = speed * (0.35 + Math.random());
    bits.push({ k: kind, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), rot: Math.random() * TAU,
      vr: (Math.random() - 0.5) * 9, c: color, s: 3 + Math.random() * 5, t: 0, life: 0.7 + Math.random() * 0.8 });
  }
  function banner(text, color) { texts.push({ x: CW / 2, y: BY + BOARD_PX * (texts.length ? 0.58 : 0.42), s: 34, text: text, c: color, t: 0, life: 1.3 }); }
  function placeFx(piece, br, bc) {
    var now = performance.now();
    piece.shape.cells.forEach(function (cell) {
      var r = br + cell[0], c = bc + cell[1];
      pops[r + ',' + c] = now;
      for (var i = 0; i < 4; i++) addBit('spark', BX + c * CELL + CELL / 2, BY + (r + 1) * CELL - 6, '#ffeec2', 70, 20);
    });
  }
  function clearLinesFx(pre, res, pr, pc) {
    var cells = {}, now = performance.now();
    res.clears.rows.forEach(function (r) { beams.push({ row: r, t: 0 }); for (var c = 0; c < N; c++) cells[r + ',' + c] = [r, c]; });
    res.clears.cols.forEach(function (c) { beams.push({ col: c, t: 0 }); for (var r = 0; r < N; r++) cells[r + ',' + c] = [r, c]; });
    Object.keys(cells).forEach(function (k) {
      var r = cells[k][0], c = cells[k][1];
      delete pops[k];
      bursts.push({ r: r, c: c, color: pre[r][c], at: now + (Math.abs(r - pr) + Math.abs(c - pc)) * 34, done: false });
    });
    shake = 4 + res.lines * 4;
    texts.push({ x: Math.max(70, Math.min(CW - 70, BX + pc * CELL)), y: BY + pr * CELL, s: 28, text: '+' + res.gained, c: '#fff', t: 0, life: 1 });
    if (res.lines > 1) banner(['DOUBLE BLOOM!', 'TRIPLE BLOOM!', 'SUPER BLOOM!'][Math.min(2, res.lines - 2)], '#ffd76a');
  }
  function celebrate() {
    banner('LEVEL CLEAR!', '#9dffb4');
    for (var i = 0; i < 160; i++) addBit(i % 3 ? 'petal' : 'spark', 60 + Math.random() * 320, BY + 80 + Math.random() * 220,
      PALETTE[i % 7][i % 2], 200, 170);
  }
  var ambient = [];
  for (var ai = 0; ai < 26; ai++) ambient.push({ x: Math.random() * CW, y: Math.random() * CH, p: Math.random() * TAU, v: 14 + Math.random() * 22, s: 3 + Math.random() * 3 });

  function drawAmbient(now, dt, T) {
    var t = now / 1000, i;
    if (!REDUCED) for (i = 0; i < 4; i++) { // clouds
      var cx = ((i * 151 + t * (4 + i * 1.6)) % 620) - 90, cy = 34 + (i * 23) % 56;
      ctx.fillStyle = T.stars ? 'rgba(190,205,255,.09)' : 'rgba(255,255,255,.3)';
      ctx.beginPath(); ctx.ellipse(cx, cy, 42, 11, 0, 0, TAU); ctx.ellipse(cx + 20, cy - 7, 26, 13, 0, 0, TAU); ctx.ellipse(cx - 22, cy - 2, 22, 9, 0, 0, TAU); ctx.fill();
    }
    for (i = 0; i < ambient.length; i++) {
      var a = ambient[i];
      if (!REDUCED) { a.y += a.v * dt; a.x += Math.sin(t + a.p) * 14 * dt; if (a.y > CH + 8) { a.y = -8; a.x = Math.random() * CW; } }
      ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.p + (REDUCED ? 0 : t * 1.3));
      if (T.stars && i % 2) { // fireflies
        ctx.fillStyle = 'rgba(255,232,130,' + (0.45 + 0.4 * Math.sin(t * 2 + a.p)) + ')';
        ctx.shadowColor = '#ffe27a'; ctx.shadowBlur = 9;
        ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, TAU); ctx.fill();
      } else {
        ctx.globalAlpha = 0.75; ctx.fillStyle = T.leaf[i % 3];
        ctx.beginPath(); ctx.ellipse(0, 0, a.s, a.s * 0.55, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }
  // swaying grass along the very bottom
  function drawGrass(now, T) {
    var t = REDUCED ? 0 : now / 900;
    ctx.lineCap = 'round'; ctx.lineWidth = 2.4;
    for (var i = 0; i < 90; i++) {
      var x = i * 5 + (i * 37 % 7), h = 9 + (i * 53 % 17), sway = Math.sin(t + i * 0.45) * 3.5;
      ctx.strokeStyle = i % 3 ? T.ground[0] : T.leaf[0];
      ctx.beginPath(); ctx.moveTo(x, CH + 2); ctx.quadraticCurveTo(x, CH - h * 0.6, x + sway, CH - h); ctx.stroke();
    }
  }

  // ---------------------------------------------------------------- in-canvas HUD
  function fillTarget() {
    if (G.mode === 'level' && G.params) {
      var f = Math.min(1, G.score / G.params.targetScore);
      if (G.params.targetLines) f = (f + Math.min(1, G.lines / G.params.targetLines)) / 2;
      return f;
    }
    if (G.daily) return Math.min(1, G.score / DAILY_GOAL);
    return progress.best ? Math.min(1, G.score / progress.best) : 0;
  }
  function outlined(text, x, y, size, color, align) {
    ctx.font = '900 ' + size + 'px Nunito, system-ui, sans-serif';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = 'rgba(30,12,30,.8)';
    ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  }
  function drawHud(now, dt, T) {
    shownScore += (G.score - shownScore) * Math.min(1, dt * 9);
    shownFill += (fillTarget() - shownFill) * Math.min(1, dt * 5);
    rr(62, 8, 316, 68, 20); ctx.fillStyle = 'rgba(20,12,34,.66)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,218,140,.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    var title = G.mode === 'level' ? 'LEVEL ' + G.level : G.daily ? 'DAILY BOARD' : G.mode === 'endless' ? 'ENDLESS' : 'BLOCK BLOOM';
    outlined(title, 78, 27, 13, '#ffd76a', 'left');
    outlined(T.name, 78, 45, 10, '#d9d2ff', 'left');
    outlined(String(Math.round(shownScore)), 220, 33, 34, '#fff');
    if (G.mode === 'level' && G.params) outlined('SETS ' + setsLeft(), 362, 27, 13, setsLeft() < 2 ? '#ff9d8a' : '#9dffd0', 'right');
    if (G.params && G.params.targetLines) outlined('LINES ' + G.lines + '/' + G.params.targetLines, 362, 45, 10, '#d9d2ff', 'right');
    rr(78, 57, 262, 10, 5); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
    if (shownFill > 0.02) {
      rr(78, 57, 262 * shownFill, 10, 5); ctx.fillStyle = lin(ctx, 78, 0, 340, 0, ['#35d07f', '#ffd34d', '#ff6fa8']); ctx.fill();
    }
    // the goal flower opens as you approach the target
    var open = 0.45 + 0.55 * shownFill;
    flower(ctx, 355, 62, 15 * open, 7, shownFill >= 0.99 ? '#ffd34d' : '#ff8fbb', '#fff3b0', REDUCED ? 0 : now / 3000);
  }
  // vine around the board: one blossom for each line cleared
  function drawVine(now) {
    var spots = [[0.06, 0], [0.94, 0], [0, 0.2], [1, 0.78], [0.3, 1], [0.7, 0], [0, 0.66], [1, 0.3], [0.82, 1], [0.5, 0], [0.12, 1], [1, 0.55], [0, 0.42], [0.55, 1]];
    for (var i = 0; i < Math.min(G.lines, spots.length); i++) {
      var x = BX - 10 + spots[i][0] * (BOARD_PX + 20), y = BY - 10 + spots[i][1] * (BOARD_PX + 20);
      var sway = REDUCED ? 0 : Math.sin(now / 800 + i) * 0.2;
      ctx.fillStyle = '#3f9b45';
      ctx.beginPath(); ctx.ellipse(x - 9, y + 3, 8, 4, 0.5 + sway, 0, TAU); ctx.ellipse(x + 9, y - 2, 8, 4, -0.6 + sway, 0, TAU); ctx.fill();
      flower(ctx, x, y, 10, 5 + i % 3, ['#ff8fbb', '#fff', '#ffc44d', '#c9a3ff'][i % 4], '#ffe27a', sway);
    }
  }

  // ---------------------------------------------------------------- rendering
  function trayGeom(i, shape) {
    var ts = Math.min(27, (SLOT_W - 40) / shape.w, (TRAY_H - 40) / shape.h);
    var cx = i * SLOT_W + SLOT_W / 2, cy = TRAY_Y + TRAY_H / 2;
    return { ts: ts, ox: cx - (shape.w * ts) / 2, oy: cy - (shape.h * ts) / 2 };
  }
  // Where the held piece floats (above a finger so it stays visible) and lands.
  function dragOrigin() {
    var d = G.drag;
    return { x: d.x - (d.grabC + 0.5) * CELL, y: d.y - (d.grabR + 0.5) * CELL - d.lift };
  }
  function ghostSpot() {
    if (G.over) return null;
    if (G.drag && G.drag.active) {
      var o = dragOrigin();
      var br = Math.round((o.y - BY) / CELL), bc = Math.round((o.x - BX) / CELL);
      var sh = G.tray[G.drag.idx].shape;
      if (br < -1 || bc < -1 || br + sh.h > N + 1 || bc + sh.w > N + 1) return null;
      return { idx: G.drag.idx, br: br, bc: bc };
    }
    if (G.selected >= 0 && G.hover && G.tray[G.selected]) {
      var s = G.tray[G.selected].shape;
      return { idx: G.selected, br: G.hover.r - Math.floor((s.h - 1) / 2), bc: G.hover.c - Math.floor((s.w - 1) / 2) };
    }
    return null;
  }
  var last = performance.now();
  function draw() {
    var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    var idx = themeIndex(), T = THEMES[idx];
    if (scene.idx !== idx) bakeScene(idx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(scene.c, 0, 0);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawAmbient(now, dt, T);
    drawGrass(now, T);
    drawHud(now, dt, T);

    ctx.save();
    if (shake > 0.3 && !REDUCED) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    shake *= Math.pow(0.02, dt);

    var r, c, i;
    var glint = REDUCED ? -1 : Math.floor(now / 1700) * 29 % 64, gp = (now % 1700) / 450;
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) {
      var v = G.board[r][c];
      if (v === -1) continue;
      var x = BX + c * CELL, y = BY + r * CELL, scale = 1, pt = pops[r + ',' + c];
      if (pt && !REDUCED && now - pt < 260) { var u = (now - pt) / 260; scale = 1 + Math.sin(u * Math.PI) * 0.14 * (1 - u * 0.4); }
      drawBlock(x + 1.5, y + 1.5, CELL - 3, v, scale, 1);
      if (r * N + c === glint && gp < 1) {
        ctx.save(); ctx.translate(x + 13 + gp * 20, y + 13); ctx.rotate(gp * 2);
        var gl = Math.sin(gp * Math.PI) * 9;
        ctx.fillStyle = '#fff'; ctx.fillRect(-gl, -0.9, gl * 2, 1.8); ctx.fillRect(-0.9, -gl, 1.8, gl * 2);
        ctx.restore();
      }
    }
    drawVine(now);

    // ghost, plus a gold highlight on every line this move would clear
    var ghost = ghostSpot();
    if (ghost && G.tray[ghost.idx]) {
      var gsh = G.tray[ghost.idx].shape, col = G.tray[ghost.idx].color;
      var ok = canPlace(G.board, gsh, ghost.br, ghost.bc);
      if (ok) {
        var test = cloneBoard(G.board);
        gsh.cells.forEach(function (q) { test[ghost.br + q[0]][ghost.bc + q[1]] = col; });
        var would = findClears(test), pulse = 0.28 + 0.14 * Math.sin(now / 130);
        ctx.fillStyle = 'rgba(255,215,90,' + pulse + ')';
        would.rows.forEach(function (row) { ctx.fillRect(BX, BY + row * CELL, BOARD_PX, CELL); });
        would.cols.forEach(function (cl) { ctx.fillRect(BX + cl * CELL, BY, CELL, BOARD_PX); });
      }
      gsh.cells.forEach(function (q) {
        var rr0 = ghost.br + q[0], cc0 = ghost.bc + q[1];
        if (rr0 < 0 || cc0 < 0 || rr0 >= N || cc0 >= N) return;
        var gx = BX + cc0 * CELL, gy = BY + rr0 * CELL;
        if (ok) drawBlock(gx + 1.5, gy + 1.5, CELL - 3, col, 1, 0.45);
        rr(gx + 3, gy + 3, CELL - 6, CELL - 6, 9);
        ctx.strokeStyle = ok ? '#a6ffc4' : 'rgba(255,100,100,.95)'; ctx.lineWidth = 2.6; ctx.stroke();
      });
    }

    // cleared blocks swell, then shatter outward from the piece you placed
    for (i = bursts.length - 1; i >= 0; i--) {
      var b = bursts[i], bx = BX + b.c * CELL, by = BY + b.r * CELL, left = b.at - now;
      if (REDUCED) { bursts.splice(i, 1); continue; }
      if (left > 0) { drawBlock(bx + 1.5, by + 1.5, CELL - 3, b.color, 1, 1); continue; }
      var k = -left / 200;
      if (!b.done) {
        b.done = true;
        for (var n = 0; n < 5; n++) addBit('shard', bx + CELL / 2, by + CELL / 2, PALETTE[b.color][n % 2], 150, 90);
        for (n = 0; n < 3; n++) addBit('petal', bx + CELL / 2, by + CELL / 2, PALETTE[b.color][0], 90, 60);
      }
      if (k >= 1) { bursts.splice(i, 1); continue; }
      drawBlock(bx + 1.5, by + 1.5, CELL - 3, b.color, 1 + k * 0.45, 1 - k);
      flower(ctx, bx + CELL / 2, by + CELL / 2, 8 + k * 24, 6, 'rgba(255,255,255,' + (0.85 * (1 - k)) + ')', 'rgba(255,230,140,' + (1 - k) + ')', k * 2);
    }
    for (i = beams.length - 1; i >= 0; i--) {
      var bm = beams[i]; bm.t += dt;
      if (bm.t > 0.45 || REDUCED) { beams.splice(i, 1); continue; }
      var al = 1 - bm.t / 0.45, th = CELL * (0.25 + al * 0.8), isRow = bm.row !== undefined;
      var mid = (isRow ? BY + bm.row * CELL : BX + bm.col * CELL) + CELL / 2;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = lin(ctx, isRow ? 0 : mid - th / 2, isRow ? mid - th / 2 : 0, isRow ? 0 : mid + th / 2, isRow ? mid + th / 2 : 0,
        ['rgba(255,220,120,0)', 'rgba(255,250,220,' + al + ')', 'rgba(255,220,120,0)']);
      if (isRow) ctx.fillRect(0, mid - th / 2, CW, th); else ctx.fillRect(mid - th / 2, BY - 20, th, BOARD_PX + 40);
      ctx.restore();
    }
    ctx.restore();

    // tray
    var age = REDUCED ? 9999 : now - G.dealtAt;
    for (i = 0; i < 3; i++) {
      var piece = G.tray[i];
      var held = G.drag && G.drag.idx === i && G.drag.active;
      if (G.selected === i && piece) {
        rr(i * SLOT_W + 15, TRAY_Y + 11, SLOT_W - 30, TRAY_H - 22, 14);
        ctx.fillStyle = 'rgba(255,200,80,.18)'; ctx.fill();
        ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.6; ctx.stroke();
      }
      if (!piece || held) continue;
      var gm = trayGeom(i, piece.shape);
      var inn = Math.max(0, Math.min(1, (age - i * 90) / 260));
      var grow = inn < 1 ? inn * (1 + 0.5 * (1 - inn)) : 1;
      var fits = G.over || fitsAnywhere(G.board, piece.shape);
      var bob = REDUCED ? 0 : Math.sin(now / 520 + i * 1.7) * 2 - (G.selected === i ? 4 : 0);
      piece.shape.cells.forEach(function (q) {
        drawBlock(gm.ox + q[1] * gm.ts, gm.oy + q[0] * gm.ts + bob, gm.ts, piece.color, grow, fits ? 1 : 0.32);
      });
    }
    if (G.drag && G.drag.active && G.tray[G.drag.idx]) {
      var dp = G.tray[G.drag.idx], o = dragOrigin();
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      dp.shape.cells.forEach(function (q) { rr(o.x + q[1] * CELL + 7, o.y + q[0] * CELL + 13, CELL - 3, CELL - 3, 10); ctx.fill(); });
      dp.shape.cells.forEach(function (q) { drawBlock(o.x + q[1] * CELL + 1.5, o.y + q[0] * CELL + 1.5, CELL - 3, dp.color, 1.02, 0.97); });
    }

    // flying pieces and pop-up words
    for (i = bits.length - 1; i >= 0; i--) {
      var p = bits[i]; p.t += dt;
      if (p.t >= p.life) { bits.splice(i, 1); continue; }
      p.vy += (p.k === 'petal' ? 90 : 420) * dt; if (p.k === 'petal') p.vx *= 1 - dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, (p.life - p.t) * 2.2); ctx.fillStyle = p.c;
      ctx.beginPath();
      if (p.k === 'shard') { ctx.moveTo(0, -p.s); ctx.lineTo(p.s * 0.8, p.s * 0.6); ctx.lineTo(-p.s * 0.7, p.s * 0.4); }
      else if (p.k === 'petal') ctx.ellipse(0, 0, p.s * 1.1, p.s * 0.6, 0, 0, TAU);
      else ctx.arc(0, 0, p.s * 0.35, 0, TAU);
      ctx.fill(); ctx.restore();
    }
    for (i = texts.length - 1; i >= 0; i--) {
      var tx = texts[i]; tx.t += dt;
      if (tx.t >= tx.life) { texts.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, (tx.life - tx.t) * 3);
      var pop = REDUCED ? 1 : Math.min(1, tx.t * 6) * (1 + Math.max(0, 0.3 - tx.t));
      outlined(tx.text, tx.x, tx.y - (REDUCED ? 0 : tx.t * 30), Math.max(1, tx.s * pop), tx.c);
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- input
  function canvasPos(e) {
    var rect = cv.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (CW / rect.width), y: (e.clientY - rect.top) * (CH / rect.height) };
  }
  function boardCellAt(x, y) {
    if (x < BX || y < BY || x >= BX + BOARD_PX || y >= BY + BOARD_PX) return null;
    return { r: Math.floor((y - BY) / CELL), c: Math.floor((x - BX) / CELL) };
  }
  function traySlotAt(x, y) {
    if (y < TRAY_Y || y > TRAY_Y + TRAY_H) return -1;
    return Math.max(0, Math.min(2, Math.floor(x / SLOT_W)));
  }
  cv.addEventListener('pointerdown', function (e) {
    if (G.over) return;
    e.preventDefault();
    var pos = canvasPos(e);
    var slot = traySlotAt(pos.x, pos.y);
    if (slot >= 0 && G.tray[slot]) {
      G.selected = slot; G.hover = null;
      var shape = G.tray[slot].shape, gm = trayGeom(slot, shape);
      var gc = Math.floor((pos.x - gm.ox) / gm.ts), gr = Math.floor((pos.y - gm.oy) / gm.ts);
      if (gc < 0 || gr < 0 || gc >= shape.w || gr >= shape.h) {
        gr = Math.floor((shape.h - 1) / 2); gc = Math.floor((shape.w - 1) / 2);
      }
      G.drag = { idx: slot, grabR: gr, grabC: gc, x: pos.x, y: pos.y, sx: pos.x, sy: pos.y,
        lift: e.pointerType === 'touch' ? (shape.h - gr) * CELL + 14 : 0, active: false };
      WAKit.tone(420, 0.05, 'sine');
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    var cell = boardCellAt(pos.x, pos.y);
    if (cell && G.selected >= 0 && G.tray[G.selected]) {
      var sh2 = G.tray[G.selected].shape;
      tryPlace(G.selected, cell.r - Math.floor((sh2.h - 1) / 2), cell.c - Math.floor((sh2.w - 1) / 2));
    }
  });
  cv.addEventListener('pointermove', function (e) {
    var pos = canvasPos(e);
    G.hover = boardCellAt(pos.x, pos.y);
    if (G.drag) {
      G.drag.x = pos.x; G.drag.y = pos.y;
      if (Math.abs(pos.x - G.drag.sx) + Math.abs(pos.y - G.drag.sy) > 10) G.drag.active = true;
    }
  });
  cv.addEventListener('pointerup', function (e) {
    if (!G.drag) return;
    var pos = canvasPos(e);
    G.drag.x = pos.x; G.drag.y = pos.y;
    var drag = G.drag, spot = drag.active ? ghostSpot() : null;
    G.drag = null; // a simple tap leaves the piece selected for tap-tap play
    if (drag.active) { G.selected = -1; if (spot) tryPlace(spot.idx, spot.br, spot.bc); }
  });
  cv.addEventListener('pointercancel', function () { G.drag = null; });
  cv.addEventListener('pointerleave', function () { G.hover = null; });

  var stage = document.querySelector('.stage'), area = document.querySelector('.game-area');
  var buttons = [
    { id: 'bb-daily', label: '📅 Daily board', onClick: startDaily },
    { id: 'bb-undo', label: '', onClick: function () {
      if (!history.length || undos <= 0) return;
      var left = undos - 1;
      restore(history.pop()); undos = left; keep();
    } }
  ];
  if (area.requestFullscreen) buttons.push({ id: 'bb-full', label: '⛶ Full screen', onClick: function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else area.requestFullscreen().catch(function () {});
  } });
  var tools = WAKit.toolbar(stage, buttons);
  function updateTools() {
    if (!tools) return;
    tools[1].textContent = '↶ Undo (' + undos + ')';
    tools[1].disabled = !history.length || undos <= 0;
  }

  // ---------------------------------------------------------------- go
  function resize() {
    var w = cv.getBoundingClientRect().width || CW;
    var d = Math.max(1, Math.min(2.5, (w / CW) * (window.devicePixelRatio || 1)));
    d = Math.round(d * 4) / 4;
    if (d === DPR && cv.width === Math.round(CW * d)) return;
    DPR = d; cv.width = Math.round(CW * d); cv.height = Math.round(CH * d);
    scene.idx = -1;
  }
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', function () { setTimeout(resize, 120); });
  bakeTiles();
  resize();
  updateHud();
  var saved_run = WAKit.read(SAVE, null);
  if (saved_run && saved_run.board && (!saved_run.daily || saved_run.day === WAKit.day())) { undos = saved_run.undos; restore(saved_run); }
  else showMenu();
  updateTools();
  (function frame() { draw(); requestAnimationFrame(frame); })();
})();
