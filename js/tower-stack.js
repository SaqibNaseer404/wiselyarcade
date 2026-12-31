// Tower Stack — Wisely Arcade
// Drop each sliding block onto the tower. Overhang gets sliced off.
// Every 5 blocks = a new level: faster slide, and wind from level 3.
(function () {
  'use strict';

  var canvas = document.getElementById('tower');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  var W = 420, H = 620, BH = 26, GROUND = 70;
  // Wave 4 visual only: HiDPI backing store (DPR capped at 2) + reduced motion.
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DPR = 1;
  var COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  function fitCanvas() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  var BASE_W = 300;
  var PERFECT_TOL = 6;

  var state = 'ready'; // ready | playing | over
  var blocks = [];     // placed blocks: {x (center), w}
  var mover = null;    // sliding block: {x, w, dir}
  var debris = [];     // sliced-off pieces: {x, w, y, vy, rot, vr, life}
  var missed = null;   // the block that missed, falling
  var popups = [];     // floating texts: {text, y, life, color}

  // ---- Round 1 cinematic polish: dust puffs + shooting star (visual only) ----
  var dusts = [];
  var dustCursor = 0;
  for (var di0 = 0; di0 < 40; di0++) dusts.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1 });
  function spawnDust(x, y) {
    if (REDUCED) return; // visual only
    for (var dn = 0; dn < 6; dn++) {
      var dp = dusts[dustCursor];
      dustCursor = (dustCursor + 1) % dusts.length;
      dp.x = x + (Math.random() - 0.5) * 70;
      dp.y = y + BH - 4;
      dp.vx = (Math.random() - 0.5) * 90;
      dp.vy = -20 - Math.random() * 55;
      dp.max = dp.life = 0.32 + Math.random() * 0.16;
    }
  }
  var meteor = null;
  var nextMeteor = 9;

  var placed = 0, level = 1, combo = 0;
  var best = 0;
  try { best = parseInt(localStorage.getItem('towerStackBest') || '0', 10) || 0; } catch (e) {}

  // ---- 100-level campaign: reach the height target to clear the level.
  // Higher campaign levels start faster and windier. Clear = 1 star,
  // +5 blocks past target = 2 stars, +10 past target = 3 stars.
  var MAX_LEVEL = 100;
  var camp = 1, campUnlocked = 1, campStars = {}, clearedThisRun = false, pendingNext = false;
  try {
    camp = parseInt(localStorage.getItem('wa_ts_current') || '1', 10) || 1;
    campUnlocked = parseInt(localStorage.getItem('wa_ts_unlocked') || '1', 10) || 1;
    campStars = JSON.parse(localStorage.getItem('wa_ts_stars') || '{}') || {};
  } catch (e) {}
  if (camp < 1) camp = 1; if (camp > MAX_LEVEL) camp = MAX_LEVEL;
  if (campUnlocked < camp) campUnlocked = camp; if (campUnlocked > MAX_LEVEL) campUnlocked = MAX_LEVEL;
  // ---- Daily challenge, streak, resume, share (new keys only) ----
  var daily = false;
  function dayKey(off) { var d = new Date(); d.setDate(d.getDate() + (off || 0)); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  // Same date = same difficulty and target for every player.
  function dailyEff() { return 8 + (dayKey() * 7) % 23; }
  function diff() { return daily ? dailyEff() : campEff(camp); }
  function goal() { return daily ? 10 + dayKey() % 9 : targetFor(camp); }
  function dailyRecord() { return read('wa_ts_daily', { last: 0, streak: 0, day: 0, best: 0 }); }
  function updateDailyUI() {
    var d = dailyRecord(), bar = document.getElementById('t-daily-bar'), btn = document.getElementById('t-daily');
    var alive = d.last === dayKey() || d.last === dayKey(-1);
    btn.textContent = daily ? '🏆 Back to levels' : '📅 Daily challenge';
    bar.textContent = (daily ? "Today's challenge: stack " + goal() + ' blocks' : '') +
      (d.day === dayKey() && d.best ? (daily ? ' · ' : '') + 'Today\'s best: ' + d.best : '') +
      (alive && d.streak > 1 ? ' · 🔥 ' + d.streak + ' days in a row' : '');
    document.getElementById('t-target').textContent = goal();
  }
  function recordDaily() {
    var d = dailyRecord();
    if (d.day !== dayKey()) { d.day = dayKey(); d.best = 0; }
    if (placed > d.best) d.best = placed;
    if (placed >= goal() && d.last !== dayKey()) { d.streak = d.last === dayKey(-1) ? d.streak + 1 : 1; d.last = dayKey(); }
    write('wa_ts_daily', d);
  }
  function saveRun() { if (!daily) write('wa_ts_run', { camp: camp, blocks: blocks, placed: placed, level: level, combo: combo, cleared: clearedThisRun }); }
  function clearRun() { try { localStorage.removeItem('wa_ts_run'); } catch (e) {} }
  function resumeRun() {
    var r = read('wa_ts_run', null);
    if (!r || r.camp !== camp || !r.blocks || r.blocks.length !== r.placed + 1 || !r.placed) return;
    blocks = r.blocks; placed = r.placed; level = r.level; combo = r.combo; clearedThisRun = !!r.cleared;
    spawnMover(); updateStats();
    popups.push({ text: 'Tower restored, tap to continue', y: H * 0.3, life: 2.5, color: '#0EA5A4' });
    draw(0);
  }
  function share() {
    var btn = document.getElementById('t-share'), label = '📤 Share score';
    var text = 'I stacked ' + placed + ' blocks in Tower Stack' + (daily ? " (today's challenge)" : ' (level ' + camp + ')') + '. Can you beat it?';
    var url = 'https://wiselyarcade.com/games/tower-stack';
    function flash(m) { btn.textContent = m; setTimeout(function () { btn.textContent = label; }, 1800); }
    if (navigator.share) { navigator.share({ text: text, url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(function () { flash('✅ Copied'); }, function () { flash('Could not copy'); });
    else flash('Sharing not supported');
  }

  function saveCampaign() {
    try {
      localStorage.setItem('wa_ts_current', String(camp));
      localStorage.setItem('wa_ts_unlocked', String(campUnlocked));
      localStorage.setItem('wa_ts_stars', JSON.stringify(campStars));
    } catch (e) {}
  }
  function campEff(c) { return c <= 20 ? c : c <= 60 ? 20 + (c - 20) * 1.5 : 80 + (c - 60) * 2.5; } // toughness pass: identity <=20, 1.5x slope to 60, 2.5x to 100
  function targetFor(l) { return Math.min(40, 8 + Math.floor((campEff(l) - 1) / 4)); }
  function tierName(l) { return l <= 15 ? 'Gentle heights' : l <= 35 ? 'Rising fast' : l <= 55 ? 'Into the wind' : l <= 75 ? 'Sky builder' : l <= 90 ? 'Cloud heights' : 'Star tower master'; }
  function buildMap() {
    var map = document.getElementById('t-map'); if (!map) return;
    map.innerHTML = '';
    for (var l = 1; l <= MAX_LEVEL; l++) {
      (function (l) {
        var b = document.createElement('button');
        b.type = 'button';
        if (campStars[l] != null && l !== camp) { b.className = 'ts-lvl ts-done'; b.textContent = l + (campStars[l] >= 3 ? ' ⭐' : ''); }
        else if (l === camp) { b.className = 'ts-lvl ts-cur'; b.textContent = l; }
        else if (l <= campUnlocked) { b.className = 'ts-lvl'; b.textContent = l; }
        else { b.className = 'ts-lvl ts-lock'; b.textContent = '🔒'; }
        b.disabled = l > campUnlocked;
        b.setAttribute('aria-label', 'Level ' + l);
        b.addEventListener('click', function () { if (l <= campUnlocked) { camp = l; daily = false; saveCampaign(); restart(); } });
        map.appendChild(b);
      })(l);
    }
    var ln = document.getElementById('t-level-now'); if (ln) ln.textContent = camp;
    var pn = document.getElementById('t-progress-note');
    if (pn) { var dc = 0; for (var k in campStars) dc++; pn.textContent = tierName(camp) + ' · ' + dc + ' of 100 levels completed'; }
    var tg = document.getElementById('t-target'); if (tg) tg.textContent = targetFor(camp);
  }

  var camY = 0;        // camera offset (world -> screen)
  var time = 0;
  var lastT = 0;

  var elHeight = document.getElementById('t-height');
  var elLevel = document.getElementById('t-level');
  var elBest = document.getElementById('t-best');
  var overlay = document.getElementById('t-over');
  var overStats = document.getElementById('t-over-stats');

  // Wave 4 jewel glass: [light, mid, deep, glow] per block, cycled by index.
  var JEWELS = [
    ['#ffe9b0', '#f5a623', '#b45309', 'rgba(245,166,35,'],   // topaz
    ['#ffc9d6', '#f43f6e', '#9d174d', 'rgba(244,63,110,'],   // ruby
    ['#e9d5ff', '#a855f7', '#6b21a8', 'rgba(168,85,247,'],   // amethyst
    ['#bae6fd', '#0ea5e9', '#075985', 'rgba(14,165,233,'],   // sapphire
    ['#bbf7d0', '#10b981', '#065f46', 'rgba(16,185,129,'],   // emerald
    ['#fef3c7', '#f59e0b', '#92400e', 'rgba(245,158,11,']    // amber
  ];

  function speed() { return 200 + (level - 1) * 48 + (diff() - 1) * 2; }
  function windAmp() { var eff = level + Math.floor((diff() - 1) / 15); return eff >= 3 ? Math.min(52, (eff - 2) * 9) : 0; }

  function reset() {
    blocks = [{ x: W / 2, w: BASE_W }];
    debris = []; missed = null; popups = [];
    placed = 0; level = 1; combo = 0; camY = 0;
    clearedThisRun = false; pendingNext = false;
    state = 'ready';
    overlay.classList.add('hidden');
    spawnMover();
    updateStats();
    buildMap();
    updateDailyUI();
    draw(0);
  }

  function restart() { clearRun(); reset(); }

  function spawnMover() {
    var prev = blocks[blocks.length - 1];
    var dir = (placed % 2 === 0) ? 1 : -1;
    mover = {
      x: dir === 1 ? prev.w / 2 : W - prev.w / 2,
      w: prev.w,
      dir: dir
    };
  }

  function moverRenderX() {
    return mover.x + Math.sin(time * 1.8) * windAmp();
  }

  function drop() {
    if (state === 'ready') { state = 'playing'; return; }
    if (state !== 'playing' || !mover) return;

    var prev = blocks[blocks.length - 1];
    var rx = moverRenderX();
    var dx = rx - prev.x;
    var left = Math.max(rx - mover.w / 2, prev.x - prev.w / 2);
    var right = Math.min(rx + mover.w / 2, prev.x + prev.w / 2);
    var newW = right - left;

    if (newW <= 0) {
      // Total miss — the block tumbles away.
      missed = { x: rx, w: mover.w, y: moverY(), vy: 60, rot: 0, vr: (dx > 0 ? 2.4 : -2.4), t: 0 };
      mover = null;
      state = 'over';
      finishGame();
      return;
    }

    if (Math.abs(dx) <= PERFECT_TOL) {
      // Perfect landing — no slice, combo grows.
      combo++;
      spawnDust(rx, moverY());
      blocks.push({ x: rx, w: mover.w });
      popups.push({ text: combo > 1 ? 'Perfect x' + combo + '!' : 'Perfect!', y: moverY() - 14, life: 1, color: '#0EA5A4' });
    } else {
      combo = 0;
      var newX = (left + right) / 2;
      // The sliced-off overhang becomes falling debris.
      var cutW = mover.w - newW;
      var cutX = dx > 0 ? right + cutW / 2 : left - cutW / 2;
      debris.push({ x: cutX, w: cutW, y: moverY(), vy: 40, rot: 0, vr: (dx > 0 ? 1.6 : -1.6), life: 1.1 });
      spawnDust(newX, moverY());
      blocks.push({ x: newX, w: newW });
    }

    placed++;
    var newLevel = 1 + Math.floor(placed / 5);
    if (newLevel > level) {
      level = newLevel;
      popups.push({ text: 'Level ' + level + (level === 3 ? ' — watch the wind!' : ' — faster!'), y: H * 0.3, life: 1.6, color: '#b3541e' });
    }
    if (placed > best) {
      best = placed;
      try { localStorage.setItem('towerStackBest', String(best)); } catch (e) {}
    }
    if (!clearedThisRun && placed >= goal()) {
      clearedThisRun = true;
      popups.push({ text: daily ? '🎉 Daily challenge done!' : '🎉 Level ' + camp + ' cleared! Keep stacking for stars!', y: H * 0.3, life: 2, color: '#0EA5A4' });
    }
    updateStats();
    spawnMover();
    if (daily) { recordDaily(); updateDailyUI(); } else saveRun();
  }

  function moverY() {
    return screenY(blocks.length);
  }

  function screenY(i) {
    // i = stack level (0 = base). Returns screen Y of the block's TOP.
    return H - GROUND - (i + 1) * BH - camY;
  }

  function updateStats() {
    elHeight.textContent = placed;
    elLevel.textContent = level;
    elBest.textContent = best > 0 ? best : '—';
  }

  function finishGame() {
    var msg = 'You stacked ' + placed + (placed === 1 ? ' block' : ' blocks') + ' and reached level ' + level + '.';
    if (placed >= best && placed > 0) msg += ' That\'s your best tower yet!';
    var h2 = overlay.querySelector('h2');
    var againBtn = document.getElementById('t-again');
    if (daily) {
      recordDaily(); updateDailyUI(); pendingNext = false;
      if (h2) h2.textContent = clearedThisRun ? '🎉 Daily challenge done!' : 'Tower toppled!';
      msg += ' Today\'s goal: ' + goal() + ' blocks.';
      if (againBtn) againBtn.textContent = 'Try today again';
    } else if (clearedThisRun) {
      clearRun();
      var stars = 1 + (placed >= targetFor(camp) + 5 ? 1 : 0) + (placed >= targetFor(camp) + 10 ? 1 : 0);
      if (campStars[camp] == null || stars > campStars[camp]) campStars[camp] = stars;
      if (camp === campUnlocked && campUnlocked < MAX_LEVEL) campUnlocked++;
      pendingNext = camp < MAX_LEVEL;
      saveCampaign();
      if (h2) h2.textContent = '🏆 Level ' + camp + ' Complete!';
      msg += ' Level ' + camp + ' cleared with ' + stars + ' of 3 stars!' + (camp < MAX_LEVEL ? ' Level ' + (camp + 1) + ' is unlocked.' : ' You built through all 100 levels!');
      if (againBtn) againBtn.textContent = camp < MAX_LEVEL ? 'Next Level →' : 'Build again';
    } else {
      clearRun();
      pendingNext = false;
      if (h2) h2.textContent = 'Tower toppled!';
      msg += ' Level ' + camp + ' needs ' + targetFor(camp) + ' blocks — you reached ' + placed + '. Try again!';
      if (againBtn) againBtn.textContent = 'Retry Level ' + camp;
    }
    overStats.textContent = msg;
    buildMap();
    updateDailyUI();
    setTimeout(function () { overlay.classList.remove('hidden'); }, 700);
    updateStats();
  }

  // ---- v3 premium polish: deterministic detail + skyline (visual only) ----
  function hash1(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  var SKY_FAR = [], SKY_NEAR = [];
  (function buildSkyline() {
    var s = 987654321;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    var x = -14;
    while (x < W + 20) { var bw = 26 + rnd() * 32; SKY_FAR.push({ x: x, w: bw, h: 64 + rnd() * 128 }); x += bw + 2 + rnd() * 8; }
    x = -10;
    while (x < W + 20) { var nw = 34 + rnd() * 40; SKY_NEAR.push({ x: x, w: nw, h: 38 + rnd() * 88 }); x += nw + 3 + rnd() * 10; }
  })();

  function drawSkylineLayer(list, baseY, colFar, colNear, night, winAlpha, seedBase) {
    for (var bi = 0; bi < list.length; bi++) {
      var b = list[bi];
      var top = baseY - b.h;
      ctx.fillStyle = css(mix(colFar, colNear, night));
      ctx.fillRect(b.x, top, b.w, b.h);
      ctx.fillStyle = 'rgba(150,235,255,' + (0.30 + night * 0.35).toFixed(3) + ')';
      ctx.fillRect(b.x, top, b.w, 1.6); // glass rim light
      // little rooftop nub on some buildings
      if (hash1(seedBase + bi * 3.1) > 0.55) ctx.fillRect(b.x + b.w * 0.32, top - 5, b.w * 0.3, 5);
      if (winAlpha > 0.02) {
        var cols = Math.max(1, Math.floor(b.w / 10));
        var rows = Math.max(1, Math.floor(b.h / 15));
        for (var cx2 = 0; cx2 < cols; cx2++) {
          for (var cy2 = 0; cy2 < rows; cy2++) {
            var lit = hash1(seedBase + bi * 131.7 + cx2 * 17.3 + cy2 * 41.9);
            if (lit < 0.34) {
              ctx.fillStyle = 'rgba(255,196,96,' + (winAlpha * (0.45 + 0.55 * lit)).toFixed(3) + ')';
              ctx.fillRect(b.x + 3 + cx2 * 10, top + 5 + cy2 * 15, 4.5, 6.5);
            }
          }
        }
      }
    }
  }

  function drawCone(cx, baseY) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,10,30,0.25)';
    ctx.beginPath(); ctx.ellipse(cx, baseY + 2, 11, 3, 0, 0, Math.PI * 2); ctx.fill();
    var cg2 = ctx.createLinearGradient(cx - 8, 0, cx + 8, 0);
    cg2.addColorStop(0, '#ff9a3c'); cg2.addColorStop(0.5, '#f4741f'); cg2.addColorStop(1, '#c6530f');
    ctx.fillStyle = cg2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, baseY); ctx.lineTo(cx - 3.4, baseY - 19); ctx.lineTo(cx + 3.4, baseY - 19); ctx.lineTo(cx + 8, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,230,0.92)';
    ctx.fillRect(cx - 5.6, baseY - 12.5, 11.2, 4.4);
    ctx.fillStyle = '#a34a10';
    ctx.fillRect(cx - 10, baseY - 1.6, 20, 3.2);
    ctx.restore();
  }

  // ---------- drawing ----------

  function skyColors() {
    // Wave 4: sky deepens as the tower climbs: aurora dawn -> sunset -> night.
    var t = Math.min(1, placed / 40);
    var top, mid, bot;
    if (t < 0.5) {
      var k = t / 0.5;
      top = mix([43, 108, 216], [91, 75, 196], k);
      mid = mix([94, 200, 240], [224, 101, 138], k);
      bot = mix([253, 233, 200], [255, 178, 107], k);
    } else {
      var k2 = (t - 0.5) / 0.5;
      top = mix([91, 75, 196], [11, 16, 48], k2);
      mid = mix([224, 101, 138], [42, 42, 114], k2);
      bot = mix([255, 178, 107], [109, 74, 158], k2);
    }
    return { top: css(top), mid: css(mid), bot: css(bot), night: t };
  }

  function mix(a, b, k) {
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  function css(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }

  function shade(hex, amt) {
    // Lighten (amt > 0) or darken (amt < 0) a #rrggbb color.
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBlock(cx, w, topY, paletteIdx, alpha) {
    // Wave 4 premium glass jewel: faceted body, top face, diagonal shine,
    // bright rim and coloured glow. Geometry (cx, w, topY, BH) unchanged.
    var a = alpha === undefined ? 1 : alpha;
    var jewel = JEWELS[((paletteIdx % 6) + 6) % 6];
    ctx.save();
    ctx.globalAlpha = a;
    var x = cx - w / 2, y = topY, r = Math.min(7, BH / 2, w / 2);

    // coloured jewel glow / cast shadow
    ctx.save();
    ctx.shadowColor = jewel[3] + '0.55)';
    ctx.shadowBlur = COARSE ? 0 : 16;
    ctx.shadowOffsetY = 5;
    rr(x, y, w, BH, r);
    ctx.fillStyle = jewel[2];
    ctx.fill();
    ctx.restore();

    ctx.save();
    rr(x, y, w, BH, r);
    ctx.clip();
    var g = ctx.createLinearGradient(0, y, 0, y + BH);
    g.addColorStop(0, jewel[0]);
    g.addColorStop(0.38, jewel[1]);
    g.addColorStop(1, jewel[2]);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, BH);
    // faceted top face
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x + Math.min(14, w * 0.18), y);
    ctx.lineTo(x + w - Math.min(14, w * 0.18), y);
    ctx.lineTo(x + w, y + 8);
    ctx.lineTo(x + w, y + 11);
    ctx.lineTo(x, y + 11);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.fill();
    // diagonal glass shine (seeded so each block differs)
    var shineX = x + w * (0.18 + hash1(paletteIdx * 3.7) * 0.3);
    ctx.beginPath();
    ctx.moveTo(shineX, y + BH);
    ctx.lineTo(shineX + w * 0.16, y);
    ctx.lineTo(shineX + w * 0.30, y);
    ctx.lineTo(shineX + w * 0.14, y + BH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.30)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(shineX + w * 0.34, y + BH);
    ctx.lineTo(shineX + w * 0.46, y);
    ctx.lineTo(shineX + w * 0.52, y);
    ctx.lineTo(shineX + w * 0.40, y + BH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    // facet seams
    if (w > 56) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var fx = x + 42; fx < x + w - 18; fx += 42) { ctx.moveTo(fx, y + 11); ctx.lineTo(fx - 7, y + BH); }
      ctx.stroke();
    }
    // gem studs along the centre
    if (w > 76) {
      var studs = Math.max(2, Math.floor(w / 52));
      for (var si = 0; si < studs; si++) {
        var sxp = x + w * (si + 0.5) / studs, syp = y + BH * 0.66;
        ctx.save();
        ctx.translate(sxp, syp);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(-2.6, -2.6, 5.2, 5.2);
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
        ctx.restore();
      }
    }
    // left key light + right shade + bottom occlusion
    var kg = ctx.createLinearGradient(x, 0, x + w, 0);
    kg.addColorStop(0, 'rgba(255,255,255,0.28)');
    kg.addColorStop(0.35, 'rgba(255,255,255,0)');
    kg.addColorStop(1, 'rgba(10,8,40,0.30)');
    ctx.fillStyle = kg;
    ctx.fillRect(x, y, w, BH);
    var bg2 = ctx.createLinearGradient(0, y + BH * 0.6, 0, y + BH);
    bg2.addColorStop(0, 'rgba(10,8,40,0)');
    bg2.addColorStop(1, 'rgba(10,8,40,0.28)');
    ctx.fillStyle = bg2;
    ctx.fillRect(x, y + BH * 0.6, w, BH * 0.4);
    ctx.restore();

    // bright glass rim + deep outline for contrast
    rr(x + 0.75, y + 0.75, Math.max(0, w - 1.5), BH - 1.5, r);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rr(x, y, w, BH, r);
    ctx.strokeStyle = 'rgba(12,10,38,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x + r, y + 1, Math.max(0, w - r * 2), 1.8);
    ctx.restore();
  }

  function draw(dt) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); // HiDPI, logical coords unchanged
    var vt = REDUCED ? 0 : time; // decorative clock (gameplay timing untouched)
    var sky = skyColors();
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sky.top);
    g.addColorStop(0.55, sky.mid);
    g.addColorStop(1, sky.bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Wave 4 aurora ribbons + glass bokeh orbs
    ctx.save();
    var auroraCols = ['rgba(45,255,205,', 'rgba(150,110,255,', 'rgba(255,110,200,'];
    for (var ai = 0; ai < 3; ai++) {
      ctx.beginPath();
      for (var ax = -10; ax <= W + 10; ax += 14) {
        var ay = 58 + ai * 44 + Math.sin(ax * 0.016 + vt * 0.35 + ai * 1.7) * 20;
        if (ax === -10) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay);
      }
      for (var ax2 = W + 10; ax2 >= -10; ax2 -= 14) {
        var ay2 = 96 + ai * 44 + Math.sin(ax2 * 0.016 + vt * 0.35 + ai * 1.7) * 20;
        ctx.lineTo(ax2, ay2);
      }
      ctx.closePath();
      var ag = ctx.createLinearGradient(0, 30 + ai * 44, 0, 130 + ai * 44);
      ag.addColorStop(0, auroraCols[ai] + (0.16 + sky.night * 0.22).toFixed(3) + ')');
      ag.addColorStop(1, auroraCols[ai] + '0)');
      ctx.fillStyle = ag;
      ctx.fill();
    }
    for (var oi = 0; oi < 14; oi++) {
      var ox = hash1(oi * 7.9) * W, oy = hash1(oi * 3.3) * H * 0.72;
      var orad = 5 + hash1(oi * 5.1) * 15;
      var og = ctx.createRadialGradient(ox, oy, 0, ox, oy, orad);
      og.addColorStop(0, 'rgba(255,255,255,0.20)');
      og.addColorStop(0.75, 'rgba(255,255,255,0.05)');
      og.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(ox, oy, orad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(ox, oy, orad * 0.92, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    // soft sun glow (day) fading as night falls
    var sun = ctx.createRadialGradient(W * 0.5, H * 0.30, 8, W * 0.5, H * 0.30, W * 0.8);
    sun.addColorStop(0, 'rgba(255,244,214,' + (0.32 * (1 - sky.night)).toFixed(3) + ')');
    sun.addColorStop(1, 'rgba(255,244,214,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);

    // Round 1: god-ray cone from the sun toward the tower (fades at night)
    if (sky.night < 0.85) {
      var rayA = 0.16 * (1 - sky.night);
      var rayG = ctx.createLinearGradient(0, H * 0.30, 0, H * 0.80);
      rayG.addColorStop(0, 'rgba(255,244,214,' + rayA.toFixed(3) + ')');
      rayG.addColorStop(1, 'rgba(255,244,214,0)');
      ctx.fillStyle = rayG;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 24, H * 0.30);
      ctx.lineTo(W * 0.5 + 24, H * 0.30);
      ctx.lineTo(W * 0.5 + 95, H * 0.80);
      ctx.lineTo(W * 0.5 - 95, H * 0.80);
      ctx.closePath();
      ctx.fill();
    }

    // Round 1: three drifting pastel clouds (soft ellipses, wrap around)
    ctx.save();
    for (var ci = 0; ci < 3; ci++) {
      var cww = 100 + ci * 34;
      var cx = ((ci * 179 + vt * (7 + ci * 4)) % (W + 260)) - 130;
      var cy = 64 + ci * 48;
      var cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, cww / 2);
      cg.addColorStop(0, 'rgba(255,255,255,0.5)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cww / 2, cww / 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Round 1: shooting star every ~12s (thin pastel streak across upper sky)
    if (!REDUCED && time > nextMeteor) {
      nextMeteor = time + 10 + Math.random() * 6;
      meteor = { x: W * 0.15 + Math.random() * W * 0.6, y: 36 + Math.random() * 90, life: 1 };
    }
    if (meteor) {
      meteor.life -= dt * 1.5;
      meteor.x += 300 * dt;
      meteor.y += 120 * dt;
      if (meteor.life <= 0) { meteor = null; }
      else {
        var ma = Math.max(0, meteor.life);
        var mg = ctx.createLinearGradient(meteor.x, meteor.y, meteor.x - 72, meteor.y - 30);
        mg.addColorStop(0, 'rgba(255,250,235,' + (0.9 * ma).toFixed(3) + ')');
        mg.addColorStop(1, 'rgba(255,250,235,0)');
        ctx.save();
        ctx.strokeStyle = mg;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(meteor.x, meteor.y);
        ctx.lineTo(meteor.x - 72, meteor.y - 30);
        ctx.stroke();
        ctx.restore();
      }
    }

    // cool moon glow + glowing moon disc at high altitude
    if (sky.night > 0.5) {
      var mk = (sky.night - 0.5) * 2;
      var moon = ctx.createRadialGradient(W * 0.78, H * 0.16, 8, W * 0.78, H * 0.16, W * 0.5);
      moon.addColorStop(0, 'rgba(235,242,255,' + (0.35 * mk).toFixed(3) + ')');
      moon.addColorStop(1, 'rgba(235,242,255,0)');
      ctx.fillStyle = moon;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalAlpha = mk;
      ctx.shadowColor = 'rgba(220,232,255,0.9)';
      ctx.shadowBlur = 26;
      ctx.fillStyle = 'rgba(240,246,255,0.95)';
      ctx.beginPath();
      ctx.arc(W * 0.78, H * 0.16, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // gentle vignette for depth
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(20,10,40,0.20)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // stars at high altitude
    if (sky.night > 0.45) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (sky.night - 0.45) * 3);
      ctx.fillStyle = '#fff';
      for (var s = 0; s < 50; s++) {
        var sx = (s * 97.3) % W, sy = (s * 57.7) % (H * 0.6);
        var tw = 0.5 + 0.5 * Math.sin(vt * 3 + s);
        ctx.globalAlpha = 0.25 + 0.55 * tw * Math.min(1, (sky.night - 0.45) * 3);
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();
    }

    // v3: layered city skyline against the sky (lit windows grow with night)
    var skyBase = H - GROUND + BH + 8;
    drawSkylineLayer(SKY_FAR, skyBase, [116, 140, 214], [30, 34, 82], sky.night, Math.max(0, (sky.night - 0.18)) * 0.85, 11.3);
    drawSkylineLayer(SKY_NEAR, skyBase, [66, 78, 152], [13, 15, 44], sky.night, Math.max(0, (sky.night - 0.1)) * 1.0, 47.9);

    // ground (glossy soil band)
    var gg = ctx.createLinearGradient(0, H - GROUND + BH, 0, H);
    gg.addColorStop(0, 'rgba(24,32,78,0.92)');
    gg.addColorStop(0.12, 'rgba(38,52,112,0.92)');
    gg.addColorStop(1, 'rgba(10,12,38,0.96)');
    ctx.fillStyle = gg;
    ctx.fillRect(0, H - GROUND + BH, W, GROUND - BH);
    ctx.fillStyle = 'rgba(94,234,212,0.85)';
    ctx.fillRect(0, H - GROUND + BH, W, 3); // neon glass edge

    // Round 1: warm glow ellipse under the tower base
    var tgw = ctx.createRadialGradient(W / 2, H - GROUND + BH, 4, W / 2, H - GROUND + BH, 210);
    tgw.addColorStop(0, 'rgba(255,214,150,0.28)');
    tgw.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = tgw;
    ctx.beginPath();
    ctx.ellipse(W / 2, H - GROUND + BH, 210, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    // v3: construction-site detail on the ground band (texture noise + cones)
    ctx.save();
    for (var gi = 0; gi < 90; gi++) {
      var gx = hash1(gi * 3.17) * W;
      var gy2 = (H - GROUND + BH) + 5 + hash1(gi * 7.71) * (GROUND - BH - 8);
      ctx.fillStyle = hash1(gi * 5.3) > 0.5 ? 'rgba(52,32,10,0.30)' : 'rgba(255,230,180,0.20)';
      ctx.fillRect(gx, gy2, 2.2, 1.8);
    }
    ctx.restore();
    drawCone(34, H - GROUND + BH + 34);
    drawCone(W - 40, H - GROUND + BH + 38);

    // v3: concrete foundation pad under the tower base
    if (blocks.length) {
      var padY = screenY(0) + BH - 1;
      if (padY < H + 20) {
        ctx.save();
        ctx.shadowColor = 'rgba(25,12,45,0.35)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        var pg = ctx.createLinearGradient(0, padY, 0, padY + 12);
        pg.addColorStop(0, '#67e8f9'); pg.addColorStop(0.5, '#0ea5b7'); pg.addColorStop(1, '#155e75');
        rr(W / 2 - BASE_W / 2 - 20, padY, BASE_W + 40, 12, 3);
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(W / 2 - BASE_W / 2 - 18, padY + 1, BASE_W + 36, 1.6);
      }
    }

    // placed blocks
    for (var i = 0; i < blocks.length; i++) {
      var y = screenY(i);
      if (y > H + 40 || y < -60) continue;
      drawBlock(blocks[i].x, blocks[i].w, y, i);
    }

    // v3: site crane silhouette — mast, truss jib, blinking beacon
    ctx.save();
    ctx.fillStyle = 'rgba(13,17,46,0.94)';
    ctx.fillRect(W - 27, 26, 13, H - GROUND + BH - 26);            // mast
    ctx.fillRect(4, 12, W - 10, 11);                                 // jib
    ctx.fillRect(4, 12, 34, 17);                                     // counterweight block
    ctx.strokeStyle = 'rgba(13,17,46,0.60)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var tx = 12; tx < W - 34; tx += 22) { ctx.moveTo(tx, 23); ctx.lineTo(tx + 11, 12); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(13,17,46,0.75)';
    ctx.beginPath();
    for (var mx2 = 0; mx2 < 5; mx2++) { var myy = 44 + mx2 * 96; ctx.moveTo(W - 27, myy); ctx.lineTo(W - 14, myy + 44); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,214,140,0.5)';
    ctx.fillRect(4, 10.5, W - 10, 1.6);                              // jib rim light
    if (REDUCED || Math.sin(vt * 2.4) > 0.2) {                                // beacon
      ctx.save();
      ctx.shadowColor = 'rgba(255,80,60,0.95)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ff5a46';
      ctx.beginPath(); ctx.arc(W - 20.5, 7, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // sliding block
    if (mover && state !== 'over') {
      var rx = moverRenderX();
      var my = screenY(blocks.length);
      // v3: hoist cable + trolley from the jib down to the block
      ctx.save();
      ctx.strokeStyle = 'rgba(16,20,52,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx, 23); ctx.lineTo(rx, my - 5); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(rx - 0.8, 23); ctx.lineTo(rx - 0.8, my - 5); ctx.stroke();
      ctx.fillStyle = '#141a3d';
      ctx.fillRect(rx - 9, 19, 18, 8);
      ctx.fillStyle = '#F5A623';
      ctx.fillRect(rx - 9, 24.5, 18, 2.5);
      ctx.restore();
      // v3: soft contact shadow on the tower top under the hanging block
      ctx.save();
      ctx.fillStyle = 'rgba(20,10,34,0.28)';
      ctx.beginPath();
      ctx.ellipse(rx, my + BH + 2, mover.w * 0.46, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // guide shimmer + alignment guides under the mover (visual only)
      var prevB = blocks[blocks.length - 1];
      var aligned = Math.abs(rx - prevB.x) <= PERFECT_TOL;
      ctx.save();
      ctx.globalAlpha = aligned ? 0.95 : 0.45;
      ctx.fillStyle = aligned ? '#2dffc4' : '#ffffff';
      ctx.fillRect(rx - mover.w / 2, my + BH, mover.w, 3);
      ctx.strokeStyle = aligned ? 'rgba(45,255,196,0.95)' : 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rx - mover.w / 2, my + BH + 3); ctx.lineTo(rx - mover.w / 2, my + BH + 24);
      ctx.moveTo(rx + mover.w / 2, my + BH + 3); ctx.lineTo(rx + mover.w / 2, my + BH + 24);
      ctx.stroke();
      ctx.setLineDash([]);
      if (aligned) {
        ctx.shadowColor = 'rgba(45,255,196,0.9)';
        ctx.shadowBlur = 18 + (REDUCED ? 0 : 6 * Math.sin(vt * 8));
        rr(rx - mover.w / 2 - 2, my - 2, mover.w + 4, BH + 4, 8);
        ctx.strokeStyle = 'rgba(45,255,196,0.95)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();
      drawBlock(rx, mover.w, my, blocks.length);
      // v3: hook block gripping the mover's top edge
      ctx.save();
      ctx.fillStyle = '#141a3d';
      ctx.fillRect(rx - 6, my - 6, 12, 7);
      ctx.fillStyle = '#F5A623';
      ctx.fillRect(rx - 6, my - 2.4, 12, 2);
      ctx.restore();
      // wind hint arrows at level 3+
      if (windAmp() > 0 && state === 'playing') {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(vt * 4);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(10,10,40,0.8)'; ctx.shadowBlur = 6;
        ctx.font = '600 16px "Barlow Condensed", Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('~ wind ~', W / 2, my - 12);
        ctx.restore();
      }
    }

    // debris
    for (var d = debris.length - 1; d >= 0; d--) {
      var db = debris[d];
      db.t = (db.t || 0) + dt;
      db.vy += 900 * dt;
      db.y += db.vy * dt;
      db.rot += db.vr * dt;
      db.life -= dt;
      if (db.life <= 0 || db.y > H + 60) { debris.splice(d, 1); continue; }
      ctx.save();
      ctx.translate(db.x, db.y + BH / 2);
      ctx.rotate(db.rot);
      ctx.globalAlpha = Math.min(1, db.life);
      drawBlock(0, db.w, -BH / 2, blocks.length);
      ctx.restore();
    }

    // Round 1: landing dust puffs (soft, fade in ~400ms)
    ctx.save();
    for (var du = dusts.length - 1; du >= 0; du--) {
      var dpu = dusts[du];
      if (dpu.life <= 0) continue;
      dpu.life -= dt;
      dpu.x += dpu.vx * dt;
      dpu.y += dpu.vy * dt;
      dpu.vy += 120 * dt;
      var da = Math.max(0, dpu.life / dpu.max);
      ctx.save();
      ctx.globalAlpha = da;
      ctx.translate(dpu.x, dpu.y);
      ctx.rotate(Math.PI / 4 + du);
      var ds = 2.5 + 3.5 * (1 - da);
      ctx.fillStyle = JEWELS[du % 6][0];
      ctx.shadowColor = JEWELS[du % 6][3] + '0.9)';
      ctx.shadowBlur = 8;
      ctx.fillRect(-ds / 2, -ds / 2, ds, ds);
      ctx.restore();
    }
    ctx.restore();

    // missed block tumbling
    if (missed) {      missed.t += dt;
      missed.vy += 900 * dt;
      missed.y += missed.vy * dt;
      missed.rot += missed.vr * dt;
      ctx.save();
      ctx.translate(missed.x, missed.y + BH / 2);
      ctx.rotate(missed.rot);
      ctx.globalAlpha = Math.max(0, 1 - missed.t / 1.4);
      drawBlock(0, missed.w, -BH / 2, blocks.length);
      ctx.restore();
    }

    // popups
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '600 27px "Barlow Condensed", Nunito, sans-serif';
    for (var p = popups.length - 1; p >= 0; p--) {
      var pp = popups[p];
      pp.life -= dt;
      pp.y -= 34 * dt;
      if (pp.life <= 0) { popups.splice(p, 1); continue; }
      ctx.globalAlpha = Math.min(1, pp.life * 1.6);
      // v3: warm glow burst behind Perfect popups
      if (pp.color === '#0EA5A4') {
        var pglow = ctx.createRadialGradient(W / 2, pp.y - 8, 2, W / 2, pp.y - 8, 90);
        pglow.addColorStop(0, 'rgba(255,206,110,0.5)');
        pglow.addColorStop(1, 'rgba(255,206,110,0)');
        ctx.fillStyle = pglow;
        ctx.fillRect(W / 2 - 90, pp.y - 98, 180, 180);
      }
      var pfs = 27;
      ctx.font = '600 ' + pfs + 'px "Barlow Condensed", Nunito, sans-serif';
      var tw = ctx.measureText(pp.text).width;
      if (tw > W - 72) { pfs = Math.max(15, Math.floor(27 * (W - 72) / tw)); ctx.font = '600 ' + pfs + 'px "Barlow Condensed", Nunito, sans-serif'; tw = ctx.measureText(pp.text).width; }
      ctx.save();
      ctx.shadowColor = 'rgba(8,8,36,0.45)';
      ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
      rr(W / 2 - tw / 2 - 16, pp.y - 27, tw + 32, 38, 19);
      ctx.fillStyle = pp.color === '#0EA5A4' ? 'rgba(6,95,80,0.88)' : 'rgba(76,29,120,0.88)';
      ctx.fill();
      ctx.restore();
      rr(W / 2 - tw / 2 - 16, pp.y - 27, tw + 32, 38, 19);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(pp.text, W / 2, pp.y);
    }
    ctx.restore();

    // ready prompt
    if (state === 'ready') {
      ctx.save();
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(vt * 3);
      ctx.textAlign = 'center';
      ctx.save();
      ctx.shadowColor = 'rgba(8,8,36,0.5)';
      ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
      rr(16, H * 0.42 - 42, W - 32, 84, 20);
      ctx.fillStyle = 'rgba(13,18,52,0.82)';
      ctx.fill();
      ctx.restore();
      rr(16, H * 0.42 - 42, W - 32, 84, 20);
      ctx.strokeStyle = 'rgba(150,235,255,0.6)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 23px "Barlow Condensed", Nunito, sans-serif';
      ctx.fillText('Tap, click, or press Space to drop', W / 2, H * 0.42 - 4);
      ctx.font = '700 15px Nunito, sans-serif';
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('Line each block up — overhang gets sliced off', W / 2, H * 0.42 + 24);
      ctx.restore();
    }
  }

  function frame(t) {
    var dt = Math.min(0.05, (t - lastT) / 1000 || 0);
    lastT = t;
    time += dt;

    if (state === 'playing' && mover) {
      mover.x += mover.dir * speed() * dt;
      if (mover.x - mover.w / 2 <= 0) { mover.x = mover.w / 2; mover.dir = 1; }
      if (mover.x + mover.w / 2 >= W) { mover.x = W - mover.w / 2; mover.dir = -1; }
      // camera follows the tower top
      var target = Math.max(0, blocks.length * BH - H * 0.52);
      camY += (target - camY) * Math.min(1, dt * 4);
    }

    draw(dt);
    requestAnimationFrame(frame);
  }

  // ---------- input ----------
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    drop();
  });
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'ArrowDown') {
      var tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'BUTTON' || tag === 'A') return; // let focused buttons work normally
      e.preventDefault();
      drop();
    }
  });

  document.getElementById('t-restart').addEventListener('click', restart);
  document.getElementById('t-daily').addEventListener('click', function () { daily = !daily; reset(); if (!daily) resumeRun(); });
  document.getElementById('t-share').addEventListener('click', share);
  document.getElementById('t-again').addEventListener('click', function () {
    if (pendingNext && camp < MAX_LEVEL) { camp++; pendingNext = false; saveCampaign(); }
    reset();
  });

  updateStats();
  reset();
  resumeRun();
  requestAnimationFrame(function (t) { lastT = t; requestAnimationFrame(frame); });
})();
