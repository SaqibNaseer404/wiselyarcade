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
  // Graphics wave 2 (visuals only): honour reduced-motion in the canvas —
  // no firefly drift, no pop overshoot, no bloom sweep. Logic untouched.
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

  // Canvas layout (internal resolution 440x600, CSS scales it).
  var CW = 440, BX = 20, BY = 20, CELL = 50, BOARD_PX = CELL * N; // board: 20..420
  var TRAY_Y = 452, TRAY_H = 128, SLOT_W = CW / 3;

  var G = null; // game state

  function newState() {
    return {
      mode: 'menu', board: emptyBoard(), tray: [null, null, null],
      score: 0, lines: 0, rng: makeRng(1), level: 0, params: null,
      setsUsed: 0, over: true, selected: -1, drag: null, hover: null,
      anim: null, lockUntil: 0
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
    hideOverlay(); hidePicker(); updateHud();
  }
  function keep() { if (!G.over) { var d = snap(); WAKit.write(SAVE, d); } updateTools(); }
  function forget() { try { localStorage.removeItem(SAVE); } catch (e) {} }
  function fresh() { history = []; undos = 3; keep(); }

  function dealTray() {
    G.tray = dealPlayableSet(G.rng, G.mode === 'level' ? G.level : 0, G.board);
    if (G.mode === 'level') G.setsUsed++;
    G.selected = -1; G.drag = null;
  }
  function setsLeft() { return G.params ? G.params.setsTotal - G.setsUsed : 0; }

  function startEndless() {
    G = newState();
    G.mode = 'endless'; G.over = false;
    G.rng = makeRng((Date.now() % 2147483647) || 1);
    dealTray();
    hideOverlay(); hidePicker(); updateHud(); fresh();
  }
  function startLevel(level) {
    var gen = genLevel(level);
    G = newState();
    G.mode = 'level'; G.over = false;
    G.level = gen.params.level; G.params = gen.params;
    G.board = gen.board;
    G.rng = makeRng(gen.dealSeed);
    progress.current = G.level; saveProgress();
    dealTray();
    hideOverlay(); hidePicker(); updateHud(); fresh();
  }
  function startDaily() {
    G = newState();
    G.mode = 'endless'; G.daily = true; G.over = false;
    G.rng = makeRng(WAKit.day());
    dealTray();
    hideOverlay(); hidePicker(); updateHud(); fresh();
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
    if (G.over || Date.now() < G.lockUntil) return false;
    var piece = G.tray[idx];
    if (!piece) return false;
    var pre = cloneBoard(G.board);
    var i, r, c;
    for (i = 0; i < piece.shape.cells.length; i++) {
      r = br + piece.shape.cells[i][0]; c = bc + piece.shape.cells[i][1];
      if (r < 0 || c < 0 || r >= N || c >= N) return false;
      pre[r][c] = piece.color;
    }
    var res = place(G.board, piece, br, bc);
    if (!res) return false;
    history.push(snap()); if (history.length > 3) history.shift();
    WAKit.tone(res.lines ? 520 : 260, 0.12);
    for (var n = 0; n < res.lines; n++) WAKit.tone(660 + 160 * n, 0.22, 'triangle', 0.08 * (n + 1));
    var placedCells = piece.shape.cells.map(function (cell) {
      return { r: br + cell[0], c: bc + cell[1], t0: performance.now() };
    });
    G.board = res.board;
    G.score += res.gained;
    G.lines += res.lines;
    G.tray[idx] = null;
    G.selected = -1; G.drag = null;
    if (res.lines > 0) {
      G.anim = { pre: pre, rows: res.clears.rows, cols: res.clears.cols, t0: performance.now(), placed: placedCells };
      G.lockUntil = Date.now() + 330;
    } else {
      G.anim = { pre: null, rows: [], cols: [], t0: performance.now(), placed: placedCells };
    }
    updateHud();
    if (G.mode === 'level' && targetMet()) { levelClear(); return true; }
    if (G.tray.every(function (p) { return !p; })) afterTrayEmpty();
    else checkStuck();
    if (G.daily && G.score >= DAILY_GOAL) WAKit.mark('bloom');
    updateHud(); keep();
    return true;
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
    var starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    showOverlay({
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
    showOverlay({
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
    var isBest = G.score > progress.best;
    if (isBest) { progress.best = G.score; saveProgress(); }
    showOverlay({
      title: isBest ? 'New best score! 🏆' : 'No more moves',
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

  // ------------------------------------------------- dusk-garden backdrop
  // Look upgrade (visual only): a soft dusk-garden scene behind the board so
  // the menu / game-over states no longer sit on a near-black empty box.
  // Everything is precomputed ONCE at load (hill ridges, flower dots, firefly
  // anchors) plus one pre-baked glow sprite — the per-frame work is a handful
  // of path fills and drawImage calls, no allocations, no shadowBlur.
  var GARDEN = (function () {
    var seed = 1234567;
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    var W = 440, i, x;
    // Two hill ridges across the bottom (y sampled every 8px).
    var back = [], front = [];
    for (x = 0; x <= W; x += 8) {
      back.push(498 + Math.sin(x * 0.011 + 1.3) * 13 + Math.sin(x * 0.023) * 6);
      front.push(548 + Math.sin(x * 0.009 + 4.1) * 11 + Math.sin(x * 0.019 + 2.0) * 5);
    }
    function ridgeY(ridge, px) {
      var idx = Math.max(0, Math.min(ridge.length - 1, Math.round(px / 8)));
      return ridge[idx];
    }
    // Tiny flower dots scattered over both hill bands.
    var FLOWER_COLS = ['#F6B3C2', '#C2A9F2', '#FFDF9E', '#9ADCD6', '#BFE3FA'];
    var flowers = [];
    for (i = 0; i < 52; i++) {
      var fx = 4 + rnd() * (W - 8);
      var onFront = rnd() < 0.62;
      var base = ridgeY(onFront ? front : back, fx);
      flowers.push({
        x: fx,
        y: Math.min(597, base + 3 + rnd() * 34),
        r: 1.3 + rnd() * 1.7,
        c: FLOWER_COLS[i % FLOWER_COLS.length],
        front: onFront
      });
    }
    // Fireflies: fixed anchors, gentle sine drift + pulse at draw time.
    var flies = [];
    for (i = 0; i < 16; i++) {
      flies.push({
        bx: 12 + rnd() * (W - 24), by: 26 + rnd() * 540,
        ph: rnd() * Math.PI * 2, sp: 0.7 + rnd() * 0.7,
        sz: 13 + rnd() * 9
      });
    }
    // Pre-baked butter glow sprite (radial gradient, drawn with drawImage).
    var sprite = document.createElement('canvas');
    sprite.width = 32; sprite.height = 32;
    var sctx = sprite.getContext('2d');
    var sg = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    sg.addColorStop(0, 'rgba(255,223,158,1)');
    sg.addColorStop(0.35, 'rgba(255,223,158,.45)');
    sg.addColorStop(1, 'rgba(255,223,158,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 32, 32);
    return { back: back, front: front, flowers: flowers, flies: flies, sprite: sprite };
  })();
  function drawGardenHills() {
    var i, x;
    // back hill (lighter, farther)
    ctx.beginPath();
    ctx.moveTo(0, 600);
    for (i = 0; i < GARDEN.back.length; i++) { x = i * 8; ctx.lineTo(x, GARDEN.back[i]); }
    ctx.lineTo(440, 600);
    ctx.closePath();
    ctx.fillStyle = 'rgba(18,52,50,.88)';
    ctx.fill();
    // flower dots on the back band
    for (i = 0; i < GARDEN.flowers.length; i++) {
      var f = GARDEN.flowers[i];
      if (f.front) continue;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = f.c;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // front hill (darker, nearer)
    ctx.beginPath();
    ctx.moveTo(0, 600);
    for (i = 0; i < GARDEN.front.length; i++) { x = i * 8; ctx.lineTo(x, GARDEN.front[i]); }
    ctx.lineTo(440, 600);
    ctx.closePath();
    ctx.fillStyle = 'rgba(9,30,34,.96)';
    ctx.fill();
    // flower dots on the front band + a soft petal glint
    for (i = 0; i < GARDEN.flowers.length; i++) {
      var f2 = GARDEN.flowers[i];
      if (!f2.front) continue;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = f2.c;
      ctx.beginPath(); ctx.arc(f2.x, f2.y, f2.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.beginPath(); ctx.arc(f2.x, f2.y, f2.r * 0.38, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawFireflies(now) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < GARDEN.flies.length; i++) {
      var fl = GARDEN.flies[i];
      var fx = REDUCED ? fl.bx : fl.bx + Math.sin(now * 0.00032 * fl.sp + fl.ph) * 7;
      var fy = REDUCED ? fl.by : fl.by + Math.cos(now * 0.00024 * fl.sp + fl.ph * 1.7) * 5;
      ctx.globalAlpha = REDUCED ? 0.28 : 0.16 + 0.38 * (0.5 + 0.5 * Math.sin(now * 0.0011 * fl.sp + fl.ph * 2));
      ctx.drawImage(GARDEN.sprite, fx - fl.sz / 2, fy - fl.sz / 2, fl.sz, fl.sz);
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- rendering
  var PALETTE = [
    ['#ffc4b2', '#f0563a', '#7e1d10', 'rgba(240,86,58,.55)'],   // ruby
    ['#ffecae', '#f7ad1d', '#8a5603', 'rgba(247,173,29,.55)'],  // amber
    ['#b6ffd2', '#22b866', '#0f4a2a', 'rgba(34,184,102,.52)'],  // emerald
    ['#b3dcff', '#2f8fe8', '#123f67', 'rgba(47,143,232,.55)'],  // sapphire
    ['#efc2ff', '#9b4dca', '#3d1a55', 'rgba(155,77,202,.55)'],  // amethyst
    ['#b0fff4', '#0fbfa9', '#084f45', 'rgba(15,191,169,.52)'],  // teal
    ['#ffd0e6', '#ef4d9c', '#6d1742', 'rgba(239,77,156,.55)']   // rose
  ];
  function rr(x, y, w, h, rad) {
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function drawBlock(x, y, size, color, scale, alpha) {
    var p = PALETTE[color];
    var s = size * (scale || 1);
    var ox = x + (size - s) / 2, oy = y + (size - s) / 2;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    // bloom glow + soft drop shadow
    ctx.shadowColor = p[3];
    ctx.shadowBlur = size * 0.30;
    ctx.shadowOffsetY = size * 0.06;
    var g = ctx.createLinearGradient(ox, oy, ox + s * 0.35, oy + s);
    g.addColorStop(0, p[0]); g.addColorStop(0.42, p[1]); g.addColorStop(1, p[2]);
    rr(ox, oy, s, s, s * 0.22);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    // inner depth: darker base, lit crown
    var dg = ctx.createLinearGradient(ox, oy + s * 0.45, ox, oy + s);
    dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,.34)');
    rr(ox, oy, s, s, s * 0.22);
    ctx.fillStyle = dg;
    ctx.fill();
    var hg = ctx.createLinearGradient(ox, oy, ox, oy + s * 0.58);
    hg.addColorStop(0, 'rgba(255,255,255,.62)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    rr(ox + s * 0.08, oy + s * 0.06, s * 0.84, s * 0.52, s * 0.17);
    ctx.fillStyle = hg;
    ctx.fill();
    // diagonal facet sheen
    ctx.save();
    rr(ox, oy, s, s, s * 0.22); ctx.clip();
    var fg = ctx.createLinearGradient(ox, oy + s, ox + s, oy);
    fg.addColorStop(0.38, 'rgba(255,255,255,0)');
    fg.addColorStop(0.52, 'rgba(255,255,255,.20)');
    fg.addColorStop(0.66, 'rgba(255,255,255,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(ox, oy, s, s);
    ctx.restore();
    // glass rim + sparkle
    rr(ox + 0.7, oy + 0.7, s - 1.4, s - 1.4, s * 0.21);
    ctx.strokeStyle = 'rgba(255,255,255,.48)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    rr(ox, oy, s, s, s * 0.22);
    ctx.strokeStyle = 'rgba(0,0,0,.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox + s * 0.30, oy + s * 0.25, s * 0.075, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.88)';
    ctx.fill();
    ctx.restore();
  }
  function trayGeom(i, shape) {
    var ts = Math.min(26, (SLOT_W - 40) / shape.w, (TRAY_H - 46) / shape.h);
    var cx = i * SLOT_W + SLOT_W / 2;
    var cy = TRAY_Y + TRAY_H / 2;
    return { ts: ts, ox: cx - (shape.w * ts) / 2, oy: cy - (shape.h * ts) / 2 };
  }
  function draw() {
    var now = performance.now();
    // Dusk-garden backdrop: deep plum melting into teal, a mint glow over
    // the board, then the precomputed hill + flower silhouettes along the
    // bottom. The board well and tray stay opaque above it, so in-game cell
    // contrast is unchanged; in menu / game-over states the scene fills the
    // space around the (empty) board instead of flat near-black.
    var bg = ctx.createLinearGradient(0, 0, 0, 600);
    bg.addColorStop(0, '#241448'); bg.addColorStop(0.42, '#14264e'); bg.addColorStop(0.78, '#0d2f42'); bg.addColorStop(1, '#08222c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CW, 600);
    // aurora blooms (teal / violet / gold), wave-1 family
    var blooms = [[70, 60, 240, 'rgba(45,212,191,.26)'], [390, 90, 260, 'rgba(139,92,246,.30)'], [220, 560, 300, 'rgba(245,166,35,.20)']];
    for (var bi = 0; bi < blooms.length; bi++) {
      var bl = blooms[bi];
      var glow = ctx.createRadialGradient(bl[0], bl[1], 10, bl[0], bl[1], bl[2]);
      glow.addColorStop(0, bl[3]); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, CW, 600);
    }
    drawGardenHills();

    // polished wooden frame + board well
    var wg = ctx.createLinearGradient(BX - 12, BY - 12, BX + BOARD_PX, BY + BOARD_PX + 12);
    wg.addColorStop(0, '#3b4f86'); wg.addColorStop(0.5, '#1d2c55'); wg.addColorStop(1, '#0d1734');
    rr(BX - 12, BY - 12, BOARD_PX + 24, BOARD_PX + 24, 18);
    ctx.fillStyle = wg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,130,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    rr(BX - 11, BY - 11, BOARD_PX + 22, BOARD_PX + 22, 17);
    ctx.strokeStyle = 'rgba(255,255,255,.20)'; ctx.lineWidth = 1; ctx.stroke();
    rr(BX - 3, BY - 3, BOARD_PX + 6, BOARD_PX + 6, 12);
    var well = ctx.createRadialGradient(220, 190, 60, 220, 220, 340);
    if (G.mode === 'menu' || G.over) { well.addColorStop(0, '#2e5f86'); well.addColorStop(1, '#16324e'); }
    else { well.addColorStop(0, '#16294d'); well.addColorStop(1, '#081226'); }
    ctx.fillStyle = well; ctx.fill();

    var anim = (G.anim && now - G.anim.t0 < 340) ? G.anim : null;
    var boardToDraw = anim && anim.pre ? anim.pre : G.board;
    var placedMap = {};
    if (anim) anim.placed.forEach(function (pc) { placedMap[pc.r + ',' + pc.c] = pc.t0; });
    var r, c;
    for (r = 0; r < N; r++) {
      for (c = 0; c < N; c++) {
        var x = BX + c * CELL, y = BY + r * CELL;
        rr(x + 2, y + 2, CELL - 4, CELL - 4, 10);
        var cg = ctx.createLinearGradient(x, y, x, y + CELL);
        cg.addColorStop(0, 'rgba(255,255,255,.10)'); cg.addColorStop(1, 'rgba(255,255,255,.028)');
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.11)';
        ctx.lineWidth = 1; ctx.stroke();
        var v = boardToDraw[r][c];
        if (v !== -1) {
          var scale = 1;
          var pt = placedMap[r + ',' + c];
          if (pt && !REDUCED && now - pt < 240) {
            var k = (now - pt) / 240, u = k - 1;
            scale = 0.62 + 0.38 * (1 + 2.2 * u * u * u + 1.2 * u * u); // easeOutBack-ish bloom pop
          }
          drawBlock(x + 2, y + 2, CELL - 4, v, scale, 1);
        }
      }
    }
    // light sweep over cleared lines
    if (anim && !REDUCED && (anim.rows.length || anim.cols.length)) {
      var p = Math.min(1, (now - anim.t0) / 330);
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.85;
      anim.rows.forEach(function (row) {
        var y0 = BY + row * CELL;
        var grad = ctx.createLinearGradient(BX + p * (BOARD_PX + 90) - 90, 0, BX + p * (BOARD_PX + 90), 0);
        grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(1, 'rgba(255,255,255,.9)');
        ctx.fillStyle = grad;
        ctx.fillRect(BX, y0, BOARD_PX, CELL);
      });
      anim.cols.forEach(function (col) {
        var x0 = BX + col * CELL;
        var grad2 = ctx.createLinearGradient(0, BY + p * (BOARD_PX + 90) - 90, 0, BY + p * (BOARD_PX + 90));
        grad2.addColorStop(0, 'rgba(255,255,255,0)'); grad2.addColorStop(1, 'rgba(255,255,255,.9)');
        ctx.fillStyle = grad2;
        ctx.fillRect(x0, BY, CELL, BOARD_PX);
      });
      // bloom rings expanding from each cleared cell
      ctx.globalAlpha = (1 - p) * 0.75;
      ctx.strokeStyle = 'rgba(255,233,184,.95)';
      ctx.lineWidth = 2;
      var ringCells = {};
      anim.rows.forEach(function (row) { for (var cc = 0; cc < N; cc++) ringCells[row + ',' + cc] = [row, cc]; });
      anim.cols.forEach(function (col) { for (var rrow = 0; rrow < N; rrow++) ringCells[rrow + ',' + col] = [rrow, col]; });
      Object.keys(ringCells).forEach(function (key) {
        var rc = ringCells[key];
        ctx.beginPath();
        ctx.arc(BX + rc[1] * CELL + CELL / 2, BY + rc[0] * CELL + CELL / 2, 6 + p * 26, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();
    }
    // placement ghost (selected hover or drag)
    var ghost = null;
    if (!G.over && G.drag && G.drag.active) {
      var cell = boardCellAt(G.drag.x, G.drag.y);
      if (cell) ghost = { idx: G.drag.idx, br: cell.r - G.drag.grabR, bc: cell.c - G.drag.grabC };
    } else if (!G.over && G.selected >= 0 && G.hover && G.tray[G.selected]) {
      var sh = G.tray[G.selected].shape;
      ghost = { idx: G.selected, br: G.hover.r - Math.floor((sh.h - 1) / 2), bc: G.hover.c - Math.floor((sh.w - 1) / 2) };
    }
    if (ghost && G.tray[ghost.idx]) {
      var gsh = G.tray[ghost.idx].shape;
      var ok = canPlace(G.board, gsh, ghost.br, ghost.bc);
      gsh.cells.forEach(function (cell2) {
        var gx = BX + (ghost.bc + cell2[1]) * CELL, gy = BY + (ghost.br + cell2[0]) * CELL;
        if (gx < BX - CELL || gy < BY - CELL || gx > BX + BOARD_PX || gy > BY + BOARD_PX) return;
        drawBlock(gx + 2, gy + 2, CELL - 4, G.tray[ghost.idx].color, 1, 0.45);
        rr(gx + 2, gy + 2, CELL - 4, CELL - 4, 10);
        ctx.save();
        ctx.shadowColor = ok ? 'rgba(74,222,128,.8)' : 'rgba(248,113,113,.8)';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = ok ? 'rgba(134,255,186,.98)' : 'rgba(255,110,110,.98)';
        ctx.lineWidth = 2.6; ctx.stroke();
        ctx.restore();
      });
    }
    // tray panel
    rr(8, TRAY_Y, CW - 16, TRAY_H, 18);
    var tg = ctx.createLinearGradient(0, TRAY_Y, 0, TRAY_Y + TRAY_H);
    tg.addColorStop(0, 'rgba(38,54,102,.78)'); tg.addColorStop(1, 'rgba(10,18,40,.86)');
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,130,.38)'; ctx.lineWidth = 1.3; ctx.stroke();
    for (var si = 0; si < 3; si++) {
      rr(si * SLOT_W + 10, TRAY_Y + 10, SLOT_W - 20, TRAY_H - 20, 14);
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = 1; ctx.stroke();
    }
    for (var i = 0; i < 3; i++) {
      var piece = G.tray[i];
      var sx = i * SLOT_W;
      if (G.selected === i || (G.drag && G.drag.idx === i)) {
        rr(sx + 10, TRAY_Y + 10, SLOT_W - 20, TRAY_H - 20, 14);
        ctx.fillStyle = 'rgba(245,166,35,.14)'; ctx.fill();
        ctx.save();
        ctx.shadowColor = 'rgba(245,166,35,.75)'; ctx.shadowBlur = 16;
        ctx.strokeStyle = 'rgba(255,209,102,.98)'; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.restore();
      }
      if (!piece) continue;
      var gm = trayGeom(i, piece.shape);
      var dim = G.drag && G.drag.idx === i && G.drag.active;
      piece.shape.cells.forEach(function (cell3) {
        drawBlock(gm.ox + cell3[1] * gm.ts, gm.oy + cell3[0] * gm.ts - (G.selected === i && !dim ? 3 : 0), gm.ts, piece.color, 1, dim ? 0.3 : 1);
      });
    }
    // floating drag piece under the finger/cursor
    if (G.drag && G.drag.active && G.tray[G.drag.idx]) {
      var dp = G.tray[G.drag.idx];
      var fx = G.drag.x - (G.drag.grabC + 0.5) * CELL;
      var fy = G.drag.y - (G.drag.grabR + 0.5) * CELL;
      dp.shape.cells.forEach(function (cell4) {
        drawBlock(fx + cell4[1] * CELL + 2, fy + cell4[0] * CELL + 2, CELL - 4, dp.color, 1, 0.96);
      });
    }
    // Fireflies drift over the whole scene (tiny, low alpha — pure ambience).
    drawFireflies(now);
  }

  // ---------------------------------------------------------------- input
  function canvasPos(e) {
    var rect = cv.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (cv.width / rect.width),
      y: (e.clientY - rect.top) * (cv.height / rect.height)
    };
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
      G.selected = slot;
      var shape = G.tray[slot].shape;
      var gm = trayGeom(slot, shape);
      var gc = Math.floor((pos.x - gm.ox) / gm.ts), gr = Math.floor((pos.y - gm.oy) / gm.ts);
      if (gc < 0 || gr < 0 || gc >= shape.w || gr >= shape.h) {
        gr = Math.floor((shape.h - 1) / 2); gc = Math.floor((shape.w - 1) / 2);
      }
      G.drag = { idx: slot, grabR: gr, grabC: gc, x: pos.x, y: pos.y, active: false };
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
      if (boardCellAt(pos.x, pos.y)) G.drag.active = true;
    }
  });
  cv.addEventListener('pointerup', function (e) {
    if (!G.drag) return;
    var drag = G.drag;
    if (drag.active) {
      var cell = boardCellAt(drag.x, drag.y);
      G.drag = null;
      if (cell) tryPlace(drag.idx, cell.r - drag.grabR, cell.c - drag.grabC);
    } else {
      G.drag = null; // simple tap on tray: piece stays selected for tap-tap play
    }
  });
  cv.addEventListener('pointercancel', function () { G.drag = null; });
  cv.addEventListener('pointerleave', function () { G.hover = null; });

  var tools = WAKit.toolbar(document.querySelector('.stage'), [
    { id: 'bb-daily', label: '📅 Daily board', onClick: startDaily },
    { id: 'bb-undo', label: '', onClick: function () {
      if (!history.length || undos <= 0) return;
      var left = undos - 1;
      restore(history.pop()); undos = left; keep();
    } }
  ]);
  function updateTools() {
    if (!tools) return;
    tools[1].textContent = '↶ Undo (' + undos + ')';
    tools[1].disabled = !history.length || undos <= 0;
  }

  // ---------------------------------------------------------------- go
  updateHud();
  var saved_run = WAKit.read(SAVE, null);
  if (saved_run && saved_run.board && (!saved_run.daily || saved_run.day === WAKit.day())) { undos = saved_run.undos; restore(saved_run); }
  else showMenu();
  updateTools();
  (function frame() { draw(); requestAnimationFrame(frame); })();
})();
