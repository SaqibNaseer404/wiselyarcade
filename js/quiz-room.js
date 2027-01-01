/* Wisely Arcade: Quiz Room v1. No libraries, no backend.
   The quiz code holds every setting plus a seed, so each browser builds the same quiz.
   IMPORTANT: if you change any question generator, raise VERSION (old codes are then refused
   instead of silently showing different questions). */
(function () {
  'use strict';
  var VERSION = 1, ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  var CATS = ['Addition', 'Subtraction', 'Multiplication', 'Division', 'Mixed maths', 'IQ and logic'];
  var LEVELS = ['Easy', 'Medium', 'Hard', 'Expert'];
  var COUNTS = [5, 10, 15, 20], TIMERS = [10, 15, 30, 60, 0];
  var SITE = 'https://wiselyarcade.com/quiz-room/';
  function $(id) { return document.getElementById(id); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------- seeded random (integer maths only: same on every device) ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

  /* ---------- quiz code: 30 bits + 1 check character ---------- */
  function encode(c) {
    var n = VERSION;
    n = n * 8 + c.cat; n = n * 4 + c.diff; n = n * 4 + c.count; n = n * 8 + c.timer; n = n * 2 + c.type; n = n * 131072 + c.seed;
    var s = '';
    for (var i = 0; i < 6; i++) { s = ABC[n % 32] + s; n = Math.floor(n / 32); }
    s += ABC[hash('wq' + s) % 32];
    return s.slice(0, 4) + '-' + s.slice(4);
  }
  function clean(s) { return String(s || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); }
  function decode(str) {
    var s = clean(str);
    if (s.length !== 7 || ABC[hash('wq' + s.slice(0, 6)) % 32] !== s[6]) return null;
    var n = 0;
    for (var i = 0; i < 6; i++) { var d = ABC.indexOf(s[i]); if (d < 0) return null; n = n * 32 + d; }
    function take(m) { var r = n % m; n = Math.floor(n / m); return r; }
    var c = {};
    c.seed = take(131072); c.type = take(2); c.timer = take(8); c.count = take(4); c.diff = take(4); c.cat = take(8);
    if (n !== VERSION || c.cat > 5 || c.timer > 4 || (c.cat === 5 && c.type)) return null;
    c.code = s.slice(0, 4) + '-' + s.slice(4);
    return c;
  }

  /* ---------- question generators ---------- */
  function build(cfg) {
    var R = rng(hash('quiz' + cfg.code));
    function ri(a, b) { return a + Math.floor(R() * (b - a + 1)); }
    function pick(a) { return a[ri(0, a.length - 1)]; }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = ri(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var d = cfg.diff;
    function q(text, ans) { return { text: text, ans: ans }; }
    function add() {
      var a, b, c;
      if (d === 0) { a = ri(1, 14); b = ri(1, 20 - a); return q(a + ' + ' + b, a + b); }
      if (d === 1) { a = ri(8, 69); b = ri(5, 99 - a); return q(a + ' + ' + b, a + b); }
      if (d === 2) { a = ri(110, 680); b = ri(45, 999 - a); return q(a + ' + ' + b, a + b); }
      a = ri(1200, 8900); b = ri(350, 4900); c = ri(110, 990); return q(a + ' + ' + b + ' + ' + c, a + b + c);
    }
    function sub() {
      var a, b, c;
      if (d === 0) { a = ri(5, 20); b = ri(1, a - 1); }
      else if (d === 1) { a = ri(30, 99); b = ri(8, a - 5); }
      else if (d === 2) { a = ri(300, 999); b = ri(75, a - 40); }
      else { a = ri(5000, 9999); b = ri(600, 2900); c = ri(110, 1500); return q(a + ' − ' + b + ' − ' + c, a - b - c); }
      return q(a + ' − ' + b, a - b);
    }
    function factors() {
      if (d === 0) return [ri(2, 5), ri(1, 10)];
      if (d === 1) return [ri(6, 9), ri(2, 12)];
      if (d === 2) return [ri(11, 19), ri(3, 12)];
      return [ri(14, 39), ri(12, 29)];
    }
    function mul() { var f = factors(); if (R() < 0.5) f.reverse(); return q(f[0] + ' × ' + f[1], f[0] * f[1]); }
    function div() { var f = factors(); return q((f[0] * f[1]) + ' ÷ ' + f[0], f[1]); }
    function mix() {
      var a, b, c, k;
      if (d === 0) return pick([add, sub, mul, div])();
      if (d === 1) {
        k = ri(0, 2);
        if (k === 0) { a = ri(3, 9); b = ri(3, 9); c = ri(4, 30); return q(a + ' × ' + b + ' + ' + c, a * b + c); }
        if (k === 1) { a = ri(20, 60); b = ri(10, 39); c = ri(5, 25); return q(a + ' + ' + b + ' − ' + c, a + b - c); }
        return pick([mul, div])();
      }
      if (d === 2) {
        k = ri(0, 2);
        if (k === 0) { a = pick([10, 20, 25, 50, 75]); b = ri(2, 24) * 20; return q(a + '% of ' + b, a * b / 100); }
        if (k === 1) { a = ri(3, 9); b = ri(12, 45); c = a * b + ri(10, 200); return q('You have ' + c + ' coins and buy ' + a + ' tickets at ' + b + ' coins each. Coins left?', c - a * b); }
        a = ri(11, 19); b = ri(3, 9); c = ri(5, a * b - 5); return q(a + ' × ' + b + ' − ' + c, a * b - c);
      }
      k = ri(0, 2);
      if (k === 0) { a = ri(14, 48); b = ri(9, 37); c = ri(6, 14); return q('(' + a + ' + ' + b + ') × ' + c, (a + b) * c); }
      if (k === 1) { b = ri(6, 12); c = ri(12, 30); a = ri(5, 20); return q((b * c) + ' ÷ ' + b + ' + ' + a + ' × ' + b, c + a * b); }
      a = ri(12, 25); b = ri(40, 95); c = ri(11, b - 5); return q(a + '² − (' + b + ' − ' + c + ')', a * a - (b - c));
    }
    function iq() {
      var k = ri(0, d === 0 ? 1 : 3), i, t = [], a, s;
      if (k === 0) { // number sequence
        if (d === 0) { a = ri(1, 12); s = pick([2, 3, 5, 10]); for (i = 0; i < 5; i++) t.push(a + s * i); }
        else if (d === 1) { a = ri(2, 9); s = ri(2, 4); t = [a]; for (i = 1; i < 5; i++) t.push(t[i - 1] + s * i); }
        else if (d === 2) { a = ri(2, 6); s = pick([-1, 1, 3]); t = [a]; for (i = 1; i < 5; i++) t.push(t[i - 1] * 2 + s); }
        else { t = [ri(1, 6), ri(3, 9)]; for (i = 2; i < 6; i++) t.push(t[i - 1] + t[i - 2]); }
        var last = t.pop(); return q('What comes next?  ' + t.join(', ') + ', ?', last);
      }
      if (k === 1) { // odd one out
        var groups = [['Apple', 'Mango', 'Banana', 'Peach', 'Grape'], ['Iron', 'Copper', 'Silver', 'Gold', 'Zinc'], ['Mars', 'Venus', 'Jupiter', 'Saturn', 'Neptune'],
          ['Violin', 'Piano', 'Flute', 'Drum', 'Guitar'], ['Eagle', 'Sparrow', 'Penguin', 'Parrot', 'Owl'], ['Carrot', 'Potato', 'Onion', 'Spinach', 'Cabbage'],
          ['Asia', 'Africa', 'Europe', 'Antarctica', 'Australia'], ['Triangle', 'Square', 'Circle', 'Pentagon', 'Hexagon']];
        var g = ri(0, groups.length - 1), h = (g + ri(1, groups.length - 1)) % groups.length;
        var three = shuffle(groups[g].slice()).slice(0, 3), odd = pick(groups[h]);
        return { text: 'Which one does not belong?', ans: odd, options: shuffle(three.concat(odd)) };
      }
      if (k === 2) { // letter sequence
        a = ri(0, 5); s = d < 2 ? 2 : ri(2, 4);
        for (i = 0; i < 5; i++) t.push(String.fromCharCode(65 + a + i * s));
        var end = t.pop(), opts = [end];
        [1, -1, 2, -2].forEach(function (x) { if (opts.length < 4) opts.push(String.fromCharCode(end.charCodeAt(0) + x)); });
        return { text: 'What comes next?  ' + t.join(', ') + ', ?', ans: end, options: shuffle(opts) };
      }
      var sq = d === 3 ? 3 : 2; a = ri(2, d === 1 ? 6 : 8);
      for (i = 0; i < 4; i++) t.push(Math.pow(a + i, sq));
      return q('What comes next?  ' + t.join(', ') + ', ?', Math.pow(a + 4, sq));
    }
    var make = [add, sub, mul, div, mix, iq][cfg.cat];
    var list = [], seen = {};
    for (var guard = 0; list.length < COUNTS[cfg.count] && guard < 2000; guard++) {
      var x = make(), key = x.text + '|' + (x.options ? x.options.slice().sort().join() : '');
      if (seen[key] && guard < 1500) continue;
      seen[key] = 1;
      if (!x.options) {
        var o = [x.ans], near = shuffle([1, -1, 2, -2, 3, -3, 4, 5, -5, 10, -10, 11]);
        for (var n = 0; o.length < 4; n++) { var v = x.ans + near[n]; if (v >= 0) o.push(v); }
        x.options = shuffle(o);
      }
      list.push(x);
    }
    return list;
  }

  /* ---------- sound (made in code, starts only after a tap) ---------- */
  var muted = store('wa_quiz_muted') === '1', ac = null;
  function unlock() { try { var A = window.AudioContext || window.webkitAudioContext; if (!ac && A) ac = new A(); if (ac && ac.state === 'suspended') ac.resume(); } catch (e) {} }
  function tone(freq, dur, type, delay, vol) {
    if (muted || !ac) return;
    try {
      var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  var sfx = {
    right: function () { tone(660, .18, 'triangle'); tone(990, .28, 'triangle', .08); },
    wrong: function () { tone(196, .25, 'sawtooth', 0, .06); tone(147, .3, 'sine', .1); },
    tick: function () { tone(1200, .05, 'square', 0, .03); },
    count: function () { tone(520, .15, 'triangle'); },
    go: function () { tone(1040, .35, 'triangle'); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .4, 'triangle', i * .12); }); }
  };

  /* ---------- state ---------- */
  var cfg = null, host = '', qs = [], mode = 'solo', players = [], turn = 0;
  var idx, score, streak, bestStreak, correct, times, log, hiddenSeen, deadline, shownAt, raf, lastSec, locked, timers = [], result;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function stopAll() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); }
  function show(v) {
    ['setup', 'join', 'count', 'play', 'pass', 'results'].forEach(function (n) { $('v-' + n).hidden = n !== v; });
    $('qr-app').scrollIntoView({ block: 'start' });
  }
  function title(c) { return CATS[c.cat] + ' · ' + LEVELS[c.diff]; }
  function meta(c) { return COUNTS[c.count] + ' questions · ' + (TIMERS[c.timer] ? TIMERS[c.timer] + ' seconds each' : 'no timer') + (c.type ? ' · type the answer' : ''); }
  function link() { return SITE + '?c=' + cfg.code + (host ? '&h=' + encodeURIComponent(host) : ''); }

  /* ---------- setup ---------- */
  var sel = { cat: 0, diff: 0, count: 1, timer: 1, type: 0 };
  function chips(id, labels, key) {
    var box = $(id); box.innerHTML = '';
    labels.forEach(function (label, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = label;
      b.setAttribute('aria-pressed', sel[key] === i);
      b.disabled = key === 'type' && i === 1 && sel.cat === 5;
      b.addEventListener('click', function () { sel[key] = i; if (sel.cat === 5) sel.type = 0; created = null; $('qr-share-box').hidden = true; drawSetup(); });
      box.appendChild(b);
    });
  }
  function drawSetup() {
    chips('s-cat', CATS, 'cat'); chips('s-diff', LEVELS, 'diff'); chips('s-count', COUNTS.map(String), 'count');
    chips('s-timer', TIMERS.map(function (t) { return t ? t + 's' : 'No timer'; }), 'timer');
    chips('s-type', ['4 choices', 'Type it'], 'type');
  }
  var created = null;
  function create() {
    if (!created) {
      var seed = Math.floor(Math.random() * 131072);
      created = decode(encode({ cat: sel.cat, diff: sel.diff, count: sel.count, timer: sel.timer, type: sel.type, seed: seed }));
    }
    cfg = created; host = $('s-host').value.trim().slice(0, 24);
    $('s-code').textContent = cfg.code; $('qr-share-box').hidden = false;
  }
  function flash(btn, msg) { var old = btn.getAttribute('data-label') || btn.innerHTML; btn.setAttribute('data-label', old); btn.textContent = msg; setTimeout(function () { btn.innerHTML = old; }, 1600); }
  function copy(text, btn) {
    function fail() { window.prompt('Copy this:', text); }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { flash(btn, 'Copied'); }, fail); else fail();
  }
  function whatsapp(text) { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); }
  function invite() { return (host ? host + ' invites you: ' : 'Join my quiz: ') + title(cfg) + ', ' + meta(cfg) + '.\nCode ' + cfg.code + '\n' + link(); }

  function openJoin() {
    $('j-title').textContent = title(cfg); $('j-meta').textContent = meta(cfg);
    $('j-host').textContent = host ? 'Hosted by ' + host : ''; $('j-code').textContent = cfg.code;
    $('j-name').value = store('wa_quiz_name') || '';
    setMode('solo'); show('join');
  }
  function setMode(m) {
    mode = m;
    ['solo', 'pass', 'board'].forEach(function (n) { $('m-' + n).setAttribute('aria-pressed', n === m); });
    $('j-name-row').hidden = m !== 'solo'; $('j-players-row').hidden = m !== 'pass'; $('j-board-note').hidden = m !== 'board';
  }

  /* ---------- play ---------- */
  function start() {
    unlock(); stopAll();
    if (mode === 'pass') {
      var names = $('j-players').value.split(/[\n,]/).map(function (s) { return s.trim().slice(0, 18); }).filter(Boolean).slice(0, 8);
      if (names.length < 2) { $('j-players').focus(); $('j-error').textContent = 'Add at least 2 names.'; return; }
      players = names.map(function (n) { return { name: n }; }); turn = 0;
      return passScreen();
    }
    if (mode === 'solo') { var nm = $('j-name').value.trim().slice(0, 18); store('wa_quiz_name', nm); players = [{ name: nm || 'Player' }]; turn = 0; }
    countdown();
  }
  function passScreen() {
    $('p-name').textContent = players[turn].name;
    $('p-sub').textContent = 'Player ' + (turn + 1) + ' of ' + players.length + '. Scores stay hidden until everyone has played.';
    show('pass');
  }
  function countdown() {
    stopAll(); show('count');
    var n = 3;
    (function step() {
      if (!n) { sfx.go(); return begin(); }
      $('c-num').textContent = n--; sfx.count(); later(step, 700);
    })();
  }
  function begin() {
    stopAll();
    qs = build(cfg); idx = 0; score = 0; streak = 0; bestStreak = 0; correct = 0; times = []; log = []; hiddenSeen = false;
    show('play'); ask();
  }
  function ask() {
    stopAll(); locked = false; lastSec = null;
    var q = qs[idx], board = mode === 'board', typed = cfg.type === 1 && !board;
    $('q-pos').textContent = 'Question ' + (idx + 1) + ' of ' + qs.length;
    $('q-bar').style.transform = 'scaleX(' + (idx / qs.length) + ')';
    $('q-score').textContent = board ? 'Class screen' : players[turn].name + ' · ' + score;
    $('q-streak').hidden = board || streak < 3; $('q-streak-n').textContent = streak;
    $('q-text').textContent = q.text; $('q-text').classList.toggle('long', q.text.length > 16);
    $('q-msg').textContent = ''; $('q-next').hidden = true;
    var box = $('q-choices'); box.innerHTML = ''; box.hidden = typed;
    $('q-form').hidden = !typed;
    q.options.forEach(function (v) {
      var b = document.createElement(board ? 'div' : 'button');
      if (!board) b.type = 'button';
      b.className = 'ans'; b.textContent = v; b.setAttribute('data-v', v);
      if (!board) b.addEventListener('click', function () { answer(v, b); });
      box.appendChild(b);
    });
    if (typed) { var i = $('q-input'); i.value = ''; i.disabled = false; i.focus({ preventScroll: true }); }
    var limit = TIMERS[cfg.timer];
    shownAt = Date.now(); deadline = limit ? shownAt + limit * 1000 : 0;
    $('q-timer').hidden = !limit;
    if (board && !limit) { $('q-next').hidden = false; $('q-next').textContent = 'Show answer'; }
    if (limit) tick();
  }
  function tick() {
    if (locked) return;
    var limit = TIMERS[cfg.timer] * 1000, left = Math.max(0, deadline - Date.now()), f = left / limit, sec = Math.ceil(left / 1000);
    var ring = $('q-ring'); ring.style.strokeDashoffset = 100 - f * 100;
    $('q-timer').className = 'timer ' + (f > .5 ? 'g' : f > .25 ? 'a' : 'r');
    $('q-sec').textContent = sec;
    if (sec !== lastSec) { if (lastSec !== null && sec <= 3 && sec > 0) sfx.tick(); lastSec = sec; }
    if (!left) return answer(null);
    raf = requestAnimationFrame(tick);
  }
  function mark(q) {
    Array.prototype.forEach.call($('q-choices').children, function (b) { if (b.getAttribute('data-v') === String(q.ans)) b.classList.add('ok'); if (b.tagName === 'BUTTON') b.disabled = true; });
  }
  function answer(v, btn) {
    if (locked) return;
    var now = Date.now(), limit = TIMERS[cfg.timer] * 1000, q = qs[idx];
    if (limit && now >= deadline) { v = null; btn = null; }
    locked = true; cancelAnimationFrame(raf);
    if (mode === 'board') {
      mark(q); sfx.go();
      $('q-next').hidden = false; $('q-next').textContent = idx + 1 < qs.length ? 'Next question' : 'Finish';
      return;
    }
    var took = Math.min(limit || Infinity, now - shownAt), ok = v !== null && String(v) === String(q.ans), pts = 0;
    times.push(took);
    if (ok) {
      correct++; streak++; bestStreak = Math.max(bestStreak, streak);
      pts = 100 + (limit ? Math.round(100 * (limit - took) / limit) : 0) + Math.min(100, 25 * (streak - 1));
      score += pts; sfx.right();
    } else { streak = 0; sfx.wrong(); }
    log.push({ q: q.text, you: v === null ? 'No answer' : v, ans: q.ans, ok: ok });
    mark(q); if (btn && !ok) btn.classList.add('no');
    $('q-input').disabled = true;
    $('q-msg').className = 'msg ' + (ok ? 'ok' : 'no');
    $('q-msg').textContent = ok ? 'Correct  +' + pts : (v === null ? "Time's up. " : 'Not this one. ') + 'Answer: ' + q.ans;
    $('q-score').textContent = players[turn].name + ' · ' + score;
    later(advance, ok ? 750 : 1400);
  }
  function advance() {
    if (++idx < qs.length) return ask();
    if (mode === 'board') { show('join'); return; }
    var avg = times.reduce(function (a, b) { return a + b; }, 0) / times.length / 1000;
    var p = players[turn];
    p.score = score; p.correct = correct; p.avg = avg; p.best = bestStreak; p.hidden = hiddenSeen; p.log = log; p.total = qs.length;
    if (mode === 'pass' && ++turn < players.length) return passScreen();
    results();
  }

  /* ---------- results ---------- */
  function rank(a, b) { return b.score - a.score || a.avg - b.avg; }
  function row(cells, tag) { var tr = document.createElement('tr'); cells.forEach(function (c) { var td = document.createElement(tag || 'td'); td.textContent = c; tr.appendChild(td); }); return tr; }
  function table(el, list) {
    el.innerHTML = '';
    el.appendChild(row(['#', 'Name', 'Score', 'Correct', 'Avg time'], 'th'));
    list.slice().sort(rank).forEach(function (p, i) { el.appendChild(row([i + 1, p.name + (p.hidden ? ' *' : ''), p.score, p.correct + '/' + p.total, p.avg.toFixed(1) + 's'])); });
  }
  /* A result code is a typo and casual-edit check, not real security. */
  function resultCode(p) {
    var body = ['WQ1', clean(cfg.code), p.score, p.correct, Math.round(p.avg * 10), p.hidden ? 1 : 0, encodeURIComponent(p.name).replace(/\./g, '%2E')].join('.');
    return body + '.' + hash('r' + body).toString(36);
  }
  function parseResults(text) {
    var out = {}, bad = 0, m, re = /WQ1\.[0-9A-Z]{7}\.\d+\.\d+\.\d+\.[01]\.[^\s.]*\.[0-9a-z]+/g;
    while ((m = re.exec(text))) {
      var a = m[0].split('.'), body = a.slice(0, 7).join('.'), c = decode(a[1]), name;
      try { name = decodeURIComponent(a[6]); } catch (e) { name = null; }
      if (!c || name === null || hash('r' + body).toString(36) !== a[7] || (cfg && a[1] !== clean(cfg.code))) { bad++; continue; }
      var r = { name: name, score: +a[2], correct: +a[3], avg: a[4] / 10, hidden: a[5] === '1', total: COUNTS[c.count], code: a[1] };
      var k = name.toLowerCase();
      if (!out[k]) out[k] = r; // first attempt counts
    }
    return { list: Object.keys(out).map(function (k) { return out[k]; }), bad: bad };
  }
  function results() {
    var solo = mode === 'solo', p = players.slice().sort(rank)[0], pct = Math.round(100 * p.correct / p.total);
    result = p;
    $('r-kicker').textContent = title(cfg) + ' · ' + cfg.code;
    $('r-title').textContent = solo ? (pct >= 90 ? 'Outstanding' : pct >= 70 ? 'Sharp work' : pct >= 50 ? 'Solid effort' : 'Good start') : p.name + ' wins';
    $('r-score').textContent = p.score;
    $('r-stats').textContent = p.correct + ' of ' + p.total + ' correct (' + pct + '%) · average ' + p.avg.toFixed(1) + 's · best streak ' + p.best;
    $('r-hidden').hidden = !players.some(function (x) { return x.hidden; });
    $('r-board').hidden = solo; if (!solo) table($('r-board'), players);
    $('r-send').hidden = !solo;
    var rev = $('r-review'); rev.innerHTML = '';
    players.forEach(function (pl) {
      if (!solo) { var h = document.createElement('li'); h.className = 'who'; h.textContent = pl.name; rev.appendChild(h); }
      pl.log.forEach(function (l) {
        var li = document.createElement('li'); li.className = l.ok ? 'ok' : 'no';
        var b = document.createElement('b'); b.textContent = l.q; li.appendChild(b);
        li.appendChild(document.createTextNode('Your answer: ' + l.you + (l.ok ? '' : ' · Correct: ' + l.ans)));
        rev.appendChild(li);
      });
    });
    drawCard(p);
    show('results'); sfx.win();
    if (pct >= 50) confetti();
  }
  function drawCard(p) {
    var c = $('r-card'), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 1080, 1080); g.addColorStop(0, '#1b2440'); g.addColorStop(1, '#070a12');
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1080);
    x.strokeStyle = '#f5a623'; x.lineWidth = 8; x.strokeRect(36, 36, 1008, 1008);
    x.textAlign = 'center';
    function t(s, y, size, color) { x.fillStyle = color; x.font = '700 ' + size + 'px "Barlow Condensed", sans-serif'; x.fillText(s, 540, y, 940); }
    t('WISELY ARCADE · QUIZ ROOM', 150, 52, '#f5a623');
    t(p.name, 280, 84, '#ffffff');
    t(String(p.score), 560, 270, '#ffd98a');
    t('POINTS', 630, 48, '#9fb0d0');
    t(p.correct + ' of ' + p.total + ' correct', 750, 74, '#ffffff');
    t(title(cfg), 835, 52, '#9fb0d0');
    t('Beat this score · code ' + cfg.code, 940, 58, '#ffd98a');
    t('wiselyarcade.com/quiz-room', 1000, 42, '#9fb0d0');
  }
  function confetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var box = $('qr-confetti'); box.innerHTML = '';
    for (var i = 0; i < 40; i++) {
      var s = document.createElement('i');
      s.style.left = (i * 2.5) + '%'; s.style.animationDelay = (Math.random() * .6) + 's';
      s.style.background = ['#f5a623', '#ffd98a', '#38bdf8', '#e2e8f0'][i % 4];
      box.appendChild(s);
    }
    setTimeout(function () { box.innerHTML = ''; }, 3200);
  }
  function shareText() {
    var p = result;
    return p.name + ' scored ' + p.score + ' (' + p.correct + '/' + p.total + ') in ' + title(cfg) + '. Can you beat it?\n' + link() + '\nResult code: ' + resultCode(p);
  }
  function shareImage(btn) {
    $('r-card').toBlob(function (blob) {
      if (!blob) return;
      var file = window.File ? new File([blob], 'quiz-result.png', { type: 'image/png' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: shareText() }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'quiz-result.png'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); flash(btn, 'Image saved');
    });
  }

  /* ---------- wiring ---------- */
  function on(id, fn) { $(id).addEventListener('click', function () { unlock(); fn(this); }); }
  function sound() { $('qr-mute').setAttribute('aria-pressed', muted); $('qr-mute-label').textContent = muted ? 'Sound off' : 'Sound on'; }
  on('qr-mute', function () { muted = !muted; store('wa_quiz_muted', muted ? '1' : '0'); sound(); });
  on('s-create', create);
  on('s-play', function () { create(); openJoin(); });
  on('s-copy', function (b) { create(); copy(link(), b); });
  on('s-wa', function () { create(); whatsapp(invite()); });
  $('s-host').addEventListener('input', function () { host = this.value.trim().slice(0, 24); });
  $('s-join').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = decode($('s-input').value);
    if (!c) { $('s-error').textContent = 'That code is not right. Check each letter and try again.'; return; }
    $('s-error').textContent = ''; cfg = c; host = ''; openJoin();
  });
  on('s-collect', function () {
    var r = parseResults($('s-results').value.trim()), codes = {};
    r.list.forEach(function (p) { codes[p.code] = 1; });
    table($('s-table'), r.list); $('s-table').hidden = !r.list.length;
    $('s-collect-note').textContent = r.list.length + ' players ranked' + (r.bad ? ', ' + r.bad + ' rejected (changed or from another quiz)' : '') +
      (Object.keys(codes).length > 1 ? '. Warning: these results come from different quizzes.' : '.');
  });
  ['solo', 'pass', 'board'].forEach(function (m) { on('m-' + m, function () { $('j-error').textContent = ''; setMode(m); }); });
  on('j-start', start);
  on('j-back', home);
  on('p-go', countdown);
  on('q-next', function () { if (!locked) answer(null); else advance(); });
  on('q-quit', function () { stopAll(); openJoin(); });
  $('q-form').addEventListener('submit', function (e) { e.preventDefault(); var v = $('q-input').value.trim(); if (v !== '' && !isNaN(+v)) answer(+v); });
  on('r-image', shareImage);
  on('r-wa', function () { whatsapp(shareText()); });
  on('r-copy', function (b) { copy(shareText(), b); });
  on('r-rematch', openJoin);
  on('r-new', home);
  function home() { stopAll(); created = null; cfg = null; host = $('s-host').value.trim().slice(0, 24); $('qr-share-box').hidden = true; show('setup'); }
  document.addEventListener('visibilitychange', function () { if (document.hidden && !$('v-play').hidden && mode !== 'board') hiddenSeen = true; });
  document.addEventListener('keydown', function (e) {
    if ($('v-play').hidden || locked || cfg.type === 1 || mode === 'board' || !/^[1-4]$/.test(e.key)) return;
    var b = $('q-choices').children[e.key - 1]; if (b) b.click();
  });

  window.__quiz = { encode: encode, decode: decode, build: build, parse: parseResults, state: function () { return { score: score, idx: idx, q: qs[idx], cfg: cfg }; } };
  sound(); drawSetup();
  var params = new URLSearchParams(location.search);
  if (params.get('c')) {
    var c = decode(params.get('c'));
    if (c) { cfg = c; host = (params.get('h') || '').slice(0, 24); openJoin(); }
    else $('s-error').textContent = 'That quiz link is broken or old. Create a new quiz or type the code.';
  }
})();
