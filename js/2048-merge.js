/* 2048 Merge — clean-room sliding-tile puzzle for Wisely Arcade.
   Vanilla JS, no libraries. Slide tiles with arrows/WASD or swipe;
   equal tiles merge once per move, score grows with every merge.
   Two modes: CAMPAIGN — 100 levels, each level = build a target tile
   (128 at L1–10 … 2048 at L56–100), move pars from L21, 1–3 stars,
   progress in wa_2048_* keys; FREE PLAY — the original endless game,
   best score in wisely_2048_best, exactly as before. */
(function () {
  'use strict';

  var SIZE = 4;
  var BEST_KEY = 'wisely_2048_best';
  var MOVE_MS = 130;

  /* ---------- campaign state ---------- */
  var MAX_LEVEL = 100;
  var MODE_KEY = 'wa_2048_mode';
  var CUR_KEY = 'wa_2048_current';
  var UNLOCK_KEY = 'wa_2048_unlocked';
  var STARS_KEY = 'wa_2048_stars';

  var mode = 'campaign';
  var cur = 1, unlocked = 1, starMap = {};
  try {
    mode = localStorage.getItem(MODE_KEY) || 'campaign';
    cur = parseInt(localStorage.getItem(CUR_KEY) || '1', 10) || 1;
    unlocked = parseInt(localStorage.getItem(UNLOCK_KEY) || '1', 10) || 1;
    starMap = JSON.parse(localStorage.getItem(STARS_KEY) || '{}') || {};
  } catch (e) {}
  if (mode !== 'free' && mode !== 'daily') mode = 'campaign';
  if (cur < 1) cur = 1; if (cur > MAX_LEVEL) cur = MAX_LEVEL;
  if (unlocked < cur) unlocked = cur; if (unlocked > MAX_LEVEL) unlocked = MAX_LEVEL;
  if (unlocked < 1) unlocked = 1;

  function saveCampaign() {
    try {
      localStorage.setItem(CUR_KEY, String(cur));
      localStorage.setItem(UNLOCK_KEY, String(unlocked));
      localStorage.setItem(STARS_KEY, JSON.stringify(starMap));
    } catch (e) {}
  }
  function totalStars() { var t = 0; for (var k in starMap) t += starMap[k]; return t; }

  /* Target tile per level: gentle start, the real climb late. */
  function targetFor(l) {
    return l <= 10 ? 128 : l <= 20 ? 256 : l <= 35 ? 512 : l <= 55 ? 1024 : 2048;
  }
  /* Move par per level (0 = no par, L1–20). Par only sets the stars —
     reaching the target always completes the level. Pars sit well
     above the mathematical floor (a tile of value T needs at least
     ~T/2.2 moves of spawned tiles) and shrink as levels rise. */
  function parFor(l) {
    if (l < 21) return 0;
    if (l <= 35) return 540 - (l - 21) * 6;    // 512 band:  540 → 456
    if (l <= 55) return 950 - (l - 36) * 10;   // 1024 band: 950 → 760
    return 1650 - (l - 56) * 10;               // 2048 band: 1650 → 1210
  }
  function starsForMoves(m, l) {
    var p = parFor(l);
    if (!p) return 3;
    if (m <= p) return 3;
    if (m <= Math.floor(p * 1.5)) return 2;
    return 1;
  }

  var boardEl = document.getElementById('b2048-board');
  var scoreEl = document.getElementById('m-score');
  var bestEl = document.getElementById('m-best');
  var movesEl = document.getElementById('m-moves');
  var winEl = document.getElementById('m-win');
  var overEl = document.getElementById('m-over');
  var winStatsEl = document.getElementById('m-win-stats');
  var overStatsEl = document.getElementById('m-over-stats');
  var doneEl = document.getElementById('m-done');
  var doneTitleEl = document.getElementById('m-done-title');
  var doneStatsEl = document.getElementById('m-done-stats');
  var areaEl = document.getElementById('m-area');
  var mapEl = document.getElementById('m-map');
  var levelNowEl = document.getElementById('m-level-now');
  var targetNowEl = document.getElementById('m-target-now');
  var parNoteEl = document.getElementById('m-par-note');
  var progressNoteEl = document.getElementById('m-progress-note');
  var modeCampBtn = document.getElementById('m-mode-campaign');
  var modeFreeBtn = document.getElementById('m-mode-free');

  // Premium jewel palette (v5: distinct hue per value, gold reserved for 2048): {l: light bevel, b: base,
  // d: dark bevel, t: text}. Ivory/gold warm through amber, orange and
  // crimson, then pink, violet, blue and cyan jewels — radiant gold is
  // reserved for the 2048 tile itself so the goal always stands out.
  var TILE_STYLE = {
    2:    { l: '#FFFEF7', b: '#F6E7C3', d: '#DEC48F', t: '#7C5510' },
    4:    { l: '#FFF3C9', b: '#F9D976', d: '#DFA62E', t: '#6E4A00' },
    8:    { l: '#FFE3A3', b: '#F7A83B', d: '#D97A0B', t: '#FFFFFF' },
    16:   { l: '#FFD09A', b: '#F47B20', d: '#C2540A', t: '#FFFFFF' },
    32:   { l: '#FFB59E', b: '#F2542D', d: '#BC3212', t: '#FFFFFF' },
    64:   { l: '#FFA8B8', b: '#E63950', d: '#A81C34', t: '#FFFFFF' },
    128:  { l: '#FBCFE8', b: '#EC4899', d: '#B51E6E', t: '#FFFFFF' },
    256:  { l: '#DDD6FE', b: '#8B5CF6', d: '#5F2FC0', t: '#FFFFFF' },
    512:  { l: '#BFDBFE', b: '#3B82F6', d: '#1D4FA3', t: '#FFFFFF' },
    1024: { l: '#A5F3FC', b: '#06B6D4', d: '#04748C', t: '#FFFFFF' },
    2048: { l: '#FFF3A3', b: '#F5C518', d: '#A67C00', t: '#FFFFFF' }
  };

  var grid;        // SIZE x SIZE array of tile objects or null
  var tileEls = {}; // tile id -> DOM element
  var cellEls = []; // background cells
  var nextId = 1;
  var score = 0;
  var best = 0;
  var moves = 0;        // moves used in the current run
  var over = false;
  var won = false;      // 2048 reached this run (free-play overlay shown once)
  var levelWon = false; // campaign target reached this run
  var cellPx = 0, gapPx = 0;

  function tileColors(value) {
    if (TILE_STYLE[value]) return TILE_STYLE[value];
    return { l: '#F5D0FE', b: '#C026D3', d: '#7E147F', t: '#FFFFFF' }; // super tiles beyond 2048
  }

  // Hue-matched radiant glow for the high tiers (visual only)
  function tierGlow(v) {
    if (v >= 2048) return '0 0 34px rgba(255,205,40,.98),0 0 64px rgba(245,166,35,.55)';
    if (v >= 1024) return '0 0 26px rgba(34,211,238,.85)';
    if (v >= 512) return '0 0 20px rgba(59,130,246,.72)';
    if (v >= 256) return '0 0 18px rgba(167,139,250,.72)';
    if (v >= 128) return '0 0 16px rgba(236,72,153,.66)';
    if (v >= 64) return '0 0 12px rgba(230,57,80,.45)';
    return null;
  }

  // Jewel surface: white specular bloom top-left over a rich
  // light-to-dark diagonal bevel gradient.
  function tileGloss(style) {
    return 'radial-gradient(120% 90% at 28% 14%, rgba(255,255,255,.78) 0%, rgba(255,255,255,0) 52%),' +
      'radial-gradient(90% 70% at 82% 96%, rgba(255,255,255,.22) 0%, rgba(255,255,255,0) 55%),' +
      'linear-gradient(160deg,' + style.l + ' 0%,' + style.b + ' 42%,' + style.d + ' 100%)';
  }

  // 3D relief shadows: light top edge, deep warm bottom edge, soft drop
  // shadow tuned for the dark-glass board. Optional extra glow (128+)
  // is layered in front.
  function tileShadow(glow) {
    var base = 'inset 0 2px 3px rgba(255,255,255,.72),inset 0 -6px 10px rgba(20,10,40,.34),inset 0 0 0 1px rgba(255,255,255,.14),0 9px 18px rgba(3,8,20,.50),0 2px 0 rgba(3,8,20,.35)';
    return glow ? glow + ',' + base : base;
  }

  /* ---------- layout ---------- */
  function layout() {
    var w = boardEl.clientWidth;
    if (!w) return;
    gapPx = Math.max(8, Math.round(w * 0.028));
    cellPx = (w - gapPx * (SIZE + 1)) / SIZE;
    cellEls.forEach(function (el) {
      var r = +el.dataset.r, c = +el.dataset.c;
      el.style.width = cellPx + 'px';
      el.style.height = cellPx + 'px';
      el.style.left = (gapPx + c * (cellPx + gapPx)) + 'px';
      el.style.top = (gapPx + r * (cellPx + gapPx)) + 'px';
    });
    Object.keys(tileEls).forEach(function (id) {
      placeTile(tileEls[id], tileEls[id]._tile);
    });
  }

  function placeTile(el, tile) {
    el.style.width = cellPx + 'px';
    el.style.height = cellPx + 'px';
    el.style.left = (gapPx + tile.x * (cellPx + gapPx)) + 'px';
    el.style.top = (gapPx + tile.y * (cellPx + gapPx)) + 'px';
    var digits = String(tile.value).length;
    el.style.fontSize = Math.round(cellPx * (digits <= 2 ? 0.44 : digits === 3 ? 0.38 : 0.31)) + 'px';
  }

  function createTileEl(tile, pop, mergePop) {
    var el = document.createElement('div');
    el.className = 'b2048-tile';
    var colors = tileColors(tile.value);
    el.style.background = tileGloss(colors);
    el.style.color = colors.t;
    el.style.textShadow = colors.t === '#FFFFFF' ?
      '0 2px 5px rgba(20,10,40,.55),0 1px 0 rgba(20,10,40,.30)' : '0 1px 0 rgba(255,255,255,.65)';
    el.textContent = tile.value;
    el.style.boxShadow = tileShadow(tierGlow(tile.value));
    el._tile = tile;
    placeTile(el, tile);
    if (pop) {
      var animClass = mergePop ? 'merge-pop' : 'pop';
      var animMs = mergePop ? 520 : 200; // Round 1: let the ring flash finish
      el.classList.add(animClass);
      setTimeout(function () { el.classList.remove(animClass); }, animMs);
    }
    boardEl.appendChild(el);
    tileEls[tile.id] = el;
    return el;
  }

  /* ---------- game state ---------- */
  function emptyGrid() {
    var g = [];
    for (var y = 0; y < SIZE; y++) { g.push([null, null, null, null]); }
    return g;
  }

  function emptyCells() {
    var out = [];
    for (var y = 0; y < SIZE; y++)
      for (var x = 0; x < SIZE; x++)
        if (!grid[y][x]) out.push({ x: x, y: y });
    return out;
  }

  function maxTile() {
    var m = 0;
    for (var y = 0; y < SIZE; y++)
      for (var x = 0; x < SIZE; x++)
        if (grid[y][x] && grid[y][x].value > m) m = grid[y][x].value;
    return m;
  }

  function spawnRandom() {
    var cells = emptyCells();
    if (!cells.length) return;
    var spot = cells[Math.floor(rand(0) * cells.length)];
    var tile = {
      id: nextId++,
      value: rand(1) < 0.9 ? 2 : 4,
      x: spot.x, y: spot.y
    };
    grid[spot.y][spot.x] = tile;
    createTileEl(tile, true);
  }

  function updateScores() {
    scoreEl.textContent = score;
    if (score > 0) { // Round 1: tick-up bump on score gain (visual only)
      scoreEl.classList.remove('tick-bump');
      void scoreEl.offsetWidth;
      scoreEl.classList.add('tick-bump');
    }
    // Best is the free-play record: campaign runs display it but
    // never write it, so wisely_2048_best stays purely free play.
    if (score > best && mode === 'free') {
      best = score;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {}
    }
    bestEl.textContent = best > 0 ? best : '—';
  }

  function updateMoves() {
    if (movesEl) movesEl.textContent = moves;
  }

  function newGame() {
    Object.keys(tileEls).forEach(function (id) {
      var el = tileEls[id];
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    tileEls = {};
    grid = emptyGrid();
    score = 0; moves = 0; over = false; won = false; levelWon = false;
    winEl.classList.add('hidden');
    overEl.classList.add('hidden');
    if (doneEl) doneEl.classList.add('hidden');
    history = []; undosLeft = UNDO_MAX;
    spawnRandom();
    moves = 100000; spawnRandom(); moves = 0;
    updateScores();
    updateMoves();
    clearRun();
    updateTools();
  }


  /* ---------- v6: resume, undo, daily puzzle, sound, tile collection ---------- */
  var UNDO_MAX = 3;
  var history = [], undosLeft = UNDO_MAX, levelsThisVisit = 0;
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function dayKey(offset) {
    var d = new Date(); d.setDate(d.getDate() + (offset || 0));
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  var today = dayKey();
  function dailyTarget() { return new Date().getDay() % 6 === 0 ? 512 : 256; } // bigger goal at weekends
  function goal() { return mode === 'daily' ? dailyTarget() : targetFor(cur); }
  // Same date + same move number gives the same "dice" for every player.
  function rand(salt) {
    if (mode !== 'daily') return Math.random();
    var h = Math.imul(today ^ Math.imul(moves * 7 + salt + 1, 2654435761), 2246822519);
    h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function snapshot() {
    var v = [];
    for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) v.push(grid[y][x] ? grid[y][x].value : 0);
    return { v: v, score: score, moves: moves, won: won };
  }
  function paint(snap) {
    Object.keys(tileEls).forEach(function (id) {
      var el = tileEls[id];
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    tileEls = {}; grid = emptyGrid();
    score = snap.score; moves = snap.moves; won = snap.won; over = false; levelWon = false;
    snap.v.forEach(function (val, i) {
      if (!val) return;
      var t = { id: nextId++, value: val, x: i % SIZE, y: Math.floor(i / SIZE) };
      grid[t.y][t.x] = t; createTileEl(t, false);
    });
    lastShownScore = score;
    winEl.classList.add('hidden'); overEl.classList.add('hidden'); doneEl.classList.add('hidden');
    updateScores(); updateMoves(); layout();
  }
  function saveKey() { return 'wa_2048_save_' + mode; }
  function saveRun() {
    var s = snapshot(); s.level = cur; s.day = today; s.undos = undosLeft;
    write(saveKey(), s);
  }
  function clearRun() { try { localStorage.removeItem(saveKey()); } catch (e) {} }
  // Continue an unfinished board if there is one, otherwise start fresh.
  function resumeOrNew() {
    var s = read(saveKey(), null);
    var ok = s && s.v && s.v.length === 16 &&
      (mode !== 'campaign' || s.level === cur) && (mode !== 'daily' || s.day === today);
    if (!ok) { newGame(); return; }
    history = []; undosLeft = s.undos >= 0 ? s.undos : UNDO_MAX;
    paint(s); updateTools();
  }
  function undo() {
    if (!history.length || undosLeft <= 0 || levelWon) return;
    undosLeft--;
    paint(history.pop());
    saveRun(); updateTools();
  }
  function updateTools() {
    var u = document.getElementById('m-undo');
    u.textContent = '↶ Undo (' + undosLeft + ')';
    u.disabled = !history.length || undosLeft <= 0;
    var snd = document.getElementById('m-sound');
    snd.textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off';
    snd.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
  }

  var soundOn = read('wa_2048_sound', true) !== false, audio = null;
  function chime(value) {
    if (!soundOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio = audio || new AC();
      if (audio.state === 'suspended') audio.resume();
      var steps = [0, 2, 4, 7, 9], n = Math.round(Math.log(value) / Math.LN2) - 2;
      var semi = steps[n % 5] + 12 * Math.floor(n / 5);
      var t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      o.type = 'triangle'; o.frequency.value = 330 * Math.pow(2, semi / 12);
      g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.24);
    } catch (e) {}
  }

  var biggest = read('wa_2048_biggest', 0);
  function drawCollection() {
    var box = document.getElementById('m-collect');
    var html = '';
    for (var v = 4; v <= 2048; v *= 2) {
      var got = v <= biggest, c = tileColors(v);
      html += '<span class="m-gem' + (got ? '' : ' m-gem-off') + '"' +
        (got ? ' style="background:' + c.b + ';color:' + (v <= 4 ? c.t : '#fff') + '"' : '') +
        ' aria-label="' + v + (got ? ' tile collected' : ' tile not yet built') + '">' + v + '</span>';
    }
    box.innerHTML = html;
  }
  function collect() {
    var m = maxTile();
    if (m > biggest) { biggest = m; write('wa_2048_biggest', m); drawCollection(); }
  }

  function dailyRecord() { return read('wa_2048_daily', { last: 0, streak: 0, best: 0, day: 0 }); }
  function updateDailyBar() {
    var d = dailyRecord();
    var alive = d.last === today || d.last === dayKey(-1);
    var text = '📅 Today\'s puzzle: build the ' + dailyTarget() + ' tile';
    if (d.day === today && d.best) text += ' · ✅ your best today: ' + d.best + (d.best === 1 ? ' move' : ' moves');
    if (alive && d.streak > 1) text += ' · 🔥 ' + d.streak + ' days in a row';
    document.getElementById('m-daily-bar').textContent = text;
  }
  function finishDaily() {
    over = true; clearRun();
    var d = dailyRecord();
    if (d.last !== today) d.streak = d.last === dayKey(-1) ? d.streak + 1 : 1;
    if (d.day !== today || !d.best || moves < d.best) d.best = moves;
    d.day = today; d.last = today;
    write('wa_2048_daily', d);
    updateDailyBar();
    doneTitleEl.textContent = '🎉 Daily puzzle solved!';
    doneStatsEl.textContent = 'You built the ' + dailyTarget() + ' tile in ' + moves + ' moves. ' +
      (d.streak > 1 ? d.streak + ' days in a row. ' : '') + 'A new puzzle arrives tomorrow.';
    document.getElementById('m-next').textContent = 'Play levels ▶';
    doneEl.classList.remove('hidden');
  }

  /* ---------- campaign UI ---------- */
  function buildMap() {
    if (!mapEl) return;
    mapEl.innerHTML = '';
    for (var l = 1; l <= MAX_LEVEL; l++) {
      (function (l) {
        var b = document.createElement('button');
        b.type = 'button';
        if (l === cur) { b.className = 'm-lvl m-cur'; b.textContent = l; }
        else if (starMap[l] != null) { b.className = 'm-lvl m-done'; b.textContent = l + (starMap[l] >= 3 ? ' ⭐' : ''); }
        else if (l <= unlocked) { b.className = 'm-lvl'; b.textContent = l; }
        else { b.className = 'm-lvl m-lock'; b.textContent = '🔒'; }
        b.disabled = l > unlocked;
        b.setAttribute('aria-label', 'Level ' + l);
        b.addEventListener('click', function () { if (l <= unlocked) { cur = l; saveCampaign(); buildMap(); resumeOrNew(); } });
        mapEl.appendChild(b);
      })(l);
    }
    updateLevelBar();
  }

  function updateLevelBar() {
    if (!levelNowEl) return;
    levelNowEl.textContent = cur;
    targetNowEl.textContent = targetFor(cur);
    var p = parFor(cur);
    parNoteEl.textContent = p ? ' · Par: ' + p + ' moves for 3★' : '';
    var doneCount = 0; for (var k in starMap) doneCount++;
    progressNoteEl.textContent = doneCount + ' of 100 levels completed · ' + totalStars() + ' ⭐ total';
  }

  function startLevel() {
    buildMap();
    newGame();
  }

  function finishLevel() {
    over = true; // freeze the board behind the overlay
    clearRun(); levelsThisVisit++;
    document.getElementById('m-next').textContent = 'Next level ▶';
    var target = targetFor(cur), p = parFor(cur);
    var s = starsForMoves(moves, cur);
    if (starMap[cur] == null || s > starMap[cur]) starMap[cur] = s;
    if (cur === unlocked && unlocked < MAX_LEVEL) unlocked++;
    saveCampaign();
    buildMap();
    var starStr = '⭐'.repeat(s) + '☆'.repeat(3 - s);
    doneTitleEl.textContent = cur >= MAX_LEVEL ? '🏆 Campaign Complete!' : '🎉 Level ' + cur + ' Complete!';
    doneStatsEl.textContent = 'You built the ' + target + ' tile in ' + moves + ' moves' +
      (p ? ' (par ' + p + ')' : '') + ' — ' + starStr +
      (cur < MAX_LEVEL ? ' Level ' + (cur + 1) + ' is now unlocked — keep climbing!' :
        ' You finished all 100 levels — amazing!') +
      (levelsThisVisit % 3 === 0 ? ' Three levels done: a good moment to stretch and rest your eyes. 👀' : '');
    doneEl.classList.remove('hidden');
  }

  function setMode(m) {
    mode = m === 'free' || m === 'daily' ? m : 'campaign';
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) {}
    [[modeCampBtn, 'campaign'], [modeFreeBtn, 'free'], [document.getElementById('m-mode-daily'), 'daily']]
      .forEach(function (p) { p[0].classList.toggle('mode-sel', mode === p[1]); p[0].setAttribute('aria-pressed', mode === p[1]); });
    areaEl.classList.toggle('free-mode', mode === 'free');
    areaEl.classList.toggle('daily-mode', mode === 'daily');
    if (mode === 'campaign') buildMap();
    updateDailyBar();
    resumeOrNew();
  }

  /* ---------- movement ---------- */
  // Lines of cells ordered in the direction of travel.
  function getLines(dir) {
    var lines = [];
    for (var i = 0; i < SIZE; i++) {
      var line = [];
      for (var j = 0; j < SIZE; j++) {
        var x, y;
        if (dir === 'left') { x = j; y = i; }
        else if (dir === 'right') { x = SIZE - 1 - j; y = i; }
        else if (dir === 'up') { x = i; y = j; }
        else { x = i; y = SIZE - 1 - j; }
        line.push({ x: x, y: y, tile: grid[y][x] });
      }
      lines.push(line);
    }
    return lines;
  }

  // Slide + merge one ordered line. Returns new cell contents,
  // score gained, tiles removed (with their merge target), and
  // whether anything changed.
  function mergeLine(cells, state) {
    var tiles = [];
    cells.forEach(function (c) { if (c.tile) tiles.push(c.tile); });
    var out = [], gained = 0, i = 0;
    while (i < tiles.length) {
      if (i + 1 < tiles.length && tiles[i + 1].value === tiles[i].value) {
        var nt = { id: nextId++, value: tiles[i].value * 2, x: 0, y: 0 };
        out.push(nt);
        gained += nt.value;
        state.removed.push({ id: tiles[i].id, x: cells[out.length - 1].x, y: cells[out.length - 1].y });
        state.removed.push({ id: tiles[i + 1].id, x: cells[out.length - 1].x, y: cells[out.length - 1].y });
        if (nt.value === 2048 && !won) { won = true; state.hit2048 = true; }
        i += 2;
      } else {
        out.push(tiles[i]);
        i += 1;
      }
    }
    var moved = false;
    var result = [];
    for (var k = 0; k < SIZE; k++) {
      var t = out[k] || null;
      if (t) { t.x = cells[k].x; t.y = cells[k].y; }
      result.push(t);
      var beforeId = cells[k].tile ? cells[k].tile.id : 0;
      var afterId = t ? t.id : 0;
      if (beforeId !== afterId) moved = true;
    }
    return { cells: result, gained: gained, moved: moved };
  }

  function doMove(dir) {
    if (over) return;
    var state = { removed: [], hit2048: false };
    var anyMoved = false, gained = 0, results = [];
    getLines(dir).forEach(function (cells) {
      var r = mergeLine(cells, state);
      results.push(r);
      if (r.moved) anyMoved = true;
      gained += r.gained;
    });
    if (!anyMoved) return; // invalid move: nothing spawns, not counted
    history.push(snapshot()); if (history.length > UNDO_MAX) history.shift();

    // Rebuild grid from merged lines.
    grid = emptyGrid();
    results.forEach(function (r) {
      r.cells.forEach(function (t) {
        if (t) grid[t.y][t.x] = t;
      });
    });

    // Animate: slide removed tiles onto their merge target, then delete.
    state.removed.forEach(function (rt) {
      var el = tileEls[rt.id];
      if (!el) return;
      el.style.left = (gapPx + rt.x * (cellPx + gapPx)) + 'px';
      el.style.top = (gapPx + rt.y * (cellPx + gapPx)) + 'px';
      el.style.zIndex = 1;
      (function (id) {
        setTimeout(function () {
          var e = tileEls[id];
          if (e && e.parentNode) e.parentNode.removeChild(e);
          delete tileEls[id];
        }, MOVE_MS + 20);
      })(rt.id);
    });

    // Move surviving tiles; create newly merged ones with a pop.
    results.forEach(function (r) {
      r.cells.forEach(function (t) {
        if (!t) return;
        var el = tileEls[t.id];
        if (el) {
          el._tile = t;
          placeTile(el, t);
        } else {
          createTileEl(t, true, true);
        }
      });
    });

    score += gained;
    updateScores();
    spawnRandom();
    moves++;
    updateMoves();
    collect(); updateTools(); saveRun();
    if (gained) chime(gained);

    if (mode !== 'free' && !levelWon && maxTile() >= goal()) {
      levelWon = true; over = true;
      setTimeout(mode === 'daily' ? finishDaily : finishLevel, MOVE_MS + 120);
    } else if (state.hit2048 && mode === 'free') {
      winStatsEl.textContent = 'Score: ' + score + ' — can you go further?';
      setTimeout(function () { winEl.classList.remove('hidden'); }, MOVE_MS + 120);
    } else if (!movesAvailable()) {
      setTimeout(gameOver, MOVE_MS + 120);
    }
  }

  function movesAvailable() {
    if (emptyCells().length) return true;
    for (var y = 0; y < SIZE; y++)
      for (var x = 0; x < SIZE; x++) {
        var v = grid[y][x].value;
        if (x + 1 < SIZE && grid[y][x + 1].value === v) return true;
        if (y + 1 < SIZE && grid[y + 1][x].value === v) return true;
      }
    return false;
  }

  function gameOver() {
    over = true;
    clearRun();
    document.getElementById('m-over-undo').style.display = history.length && undosLeft > 0 ? '' : 'none';
    if (mode === 'campaign') {
      overStatsEl.textContent = 'Level ' + cur + ': the board filled up before you reached the ' +
        targetFor(cur) + ' tile. Score: ' + score + '. Tip: keep your biggest tile in one corner.';
    } else if (mode === 'daily') {
      overStatsEl.textContent = 'So close! Keep your biggest tile in one corner and try today\'s puzzle again.';
    } else {
      overStatsEl.textContent = 'Final score: ' + score + ' · Best: ' + (best > 0 ? best : score);
    }
    overEl.classList.remove('hidden');
  }

  /* ---------- input ---------- */
  var keyMap = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
    W: 'up', S: 'down', A: 'left', D: 'right'
  };
  document.addEventListener('keydown', function (e) {
    var dir = keyMap[e.key];
    if (dir) {
      e.preventDefault();
      doMove(dir);
    }
  });

  var touchX = 0, touchY = 0, swiped = false;
  boardEl.addEventListener('touchstart', function (e) {
    var t = e.changedTouches[0];
    touchX = t.clientX; touchY = t.clientY; swiped = false;
  }, { passive: true });
  // Move as soon as the finger passes the threshold (one move per swipe).
  function swipe(e) {
    if (swiped) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - touchX, dy = t.clientY - touchY;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    swiped = true;
    if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
    else doMove(dy > 0 ? 'down' : 'up');
  }
  boardEl.addEventListener('touchmove', swipe, { passive: true });
  boardEl.addEventListener('touchend', swipe, { passive: true });

  /* ---------- share ---------- */
  function shareScore(e) {
    var btn = e.currentTarget, label = btn.textContent;
    var what = mode === 'daily' ? "today's 2048 Merge puzzle" : mode === 'free' ? '2048 Merge free play' : '2048 Merge level ' + cur;
    var streak = mode === 'daily' ? dailyRecord().streak : 0;
    var text = 'I scored ' + score + ' in ' + what + ' (biggest tile ' + maxTile() + ', ' + moves + ' moves)' +
      (streak > 1 ? ', ' + streak + ' days in a row' : '') + '. Can you beat it?';
    var url = 'https://wiselyarcade.com/games/2048-merge';
    function flash(m) { btn.textContent = m; setTimeout(function () { btn.textContent = label; }, 1800); }
    if (navigator.share) { navigator.share({ text: text, url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(function () { flash('✅ Copied'); }, function () { flash('Could not copy'); });
    else flash('Sharing not supported');
  }

  /* ---------- buttons ---------- */
  document.getElementById('m-restart').addEventListener('click', newGame);
  document.getElementById('m-again').addEventListener('click', newGame);
  document.getElementById('m-again-win').addEventListener('click', newGame);
  document.getElementById('m-keep').addEventListener('click', function () {
    winEl.classList.add('hidden');
  });
  document.getElementById('m-next').addEventListener('click', function () {
    if (mode === 'daily') { setMode('campaign'); return; }
    if (cur < MAX_LEVEL) { cur++; saveCampaign(); }
    startLevel();
  });
  document.getElementById('m-replay').addEventListener('click', function () { if (mode === 'daily') newGame(); else startLevel(); });
  document.getElementById('m-mode-daily').addEventListener('click', function () { if (mode !== 'daily') setMode('daily'); });
  document.getElementById('m-undo').addEventListener('click', undo);
  document.getElementById('m-share').addEventListener('click', shareScore);
  document.getElementById('m-share-done').addEventListener('click', shareScore);
  document.getElementById('m-over-undo').addEventListener('click', undo);
  document.getElementById('m-sound').addEventListener('click', function () { soundOn = !soundOn; write('wa_2048_sound', soundOn); updateTools(); });
  modeCampBtn.addEventListener('click', function () { if (mode !== 'campaign') setMode('campaign'); });
  modeFreeBtn.addEventListener('click', function () { if (mode !== 'free') setMode('free'); });

  /* ---------- visual add-on: floating merge-score popups ----------
     Render layer only: watches the score readout the game already
     updates and floats a "+N" chip over the board when it rises.
     Reads nothing from game state and changes nothing. */
  var lastShownScore = 0;
  function spawnScorePopup(amount) {
    if (!boardEl || amount <= 0) return;
    var el = document.createElement('div');
    el.className = 'b2048-float' + (amount >= 128 ? ' big' : '');
    el.textContent = '+' + amount;
    boardEl.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1000);
  }
  if (window.MutationObserver && scoreEl) {
    new MutationObserver(function () {
      var v = parseInt(scoreEl.textContent, 10) || 0;
      if (v > lastShownScore) spawnScorePopup(v - lastShownScore);
      lastShownScore = v;
    }).observe(scoreEl, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- test hook (house pattern, cf. window.__mm) ---------- */
  window.__m2048 = {
    targetFor: targetFor,
    parFor: parFor,
    starsForMoves: starsForMoves,
    state: function () {
      return {
        mode: mode, cur: cur, unlocked: unlocked,
        stars: JSON.parse(JSON.stringify(starMap)),
        moves: moves, score: score, over: over, levelWon: levelWon,
        maxTile: grid ? maxTile() : 0
      };
    },
    // Replace the board with 16 row-major values (0 = empty) and
    // reset the run — used by automated play-tests to reach win/lose
    // states without hundreds of random moves.
    setup: function (vals) {
      Object.keys(tileEls).forEach(function (id) {
        var el = tileEls[id];
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });
      tileEls = {};
      grid = emptyGrid();
      score = 0; moves = 0; over = false; won = false; levelWon = false;
      winEl.classList.add('hidden');
      overEl.classList.add('hidden');
      if (doneEl) doneEl.classList.add('hidden');
      for (var i = 0; i < 16; i++) {
        var v = vals[i] || 0;
        if (!v) continue;
        var t = { id: nextId++, value: v, x: i % SIZE, y: Math.floor(i / SIZE) };
        grid[t.y][t.x] = t;
        createTileEl(t, false);
      }
      updateScores();
      updateMoves();
      layout();
    }
  };

  /* ---------- init ---------- */
  try { best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (e) { best = 0; }
  for (var r = 0; r < SIZE; r++)
    for (var c = 0; c < SIZE; c++) {
      var cell = document.createElement('div');
      cell.className = 'b2048-cell';
      cell.dataset.r = r; cell.dataset.c = c;
      boardEl.appendChild(cell);
      cellEls.push(cell);
    }
  buildMap();
  layout();
  setMode(mode);
  collect(); drawCollection();
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 150);
  });
  // Board width is known after CSS applies; re-layout on next frame too.
  requestAnimationFrame(layout);
})();
