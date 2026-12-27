/* Wisely Arcade — kit.js: daily streaks, sound and a small toolbar shared by the games.
   Everything stays in this browser's localStorage. */
(function () {
  'use strict';
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function day(offset) {
    var d = new Date(); d.setDate(d.getDate() + (offset || 0));
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  function seeded(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Days in a row. mark() records today; count() is 0 once a day has been missed.
  function count(key) {
    var s = read('wa_streak_' + key, null);
    return s && (s.last === day() || s.last === day(-1)) ? s.n : 0;
  }
  function doneToday(key) { var s = read('wa_streak_' + key, null); return !!s && s.last === day(); }
  function mark(key) {
    if (!doneToday(key)) write('wa_streak_' + key, { last: day(), n: count(key) + 1 });
    return count(key);
  }
  var soundOn = read('wa_sound', true) !== false, ctx = null;
  function tone(freq, secs, type, delay) {
    if (!soundOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      if (ctx.state === 'suspended') ctx.resume();
      var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'triangle'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (secs || 0.15));
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + (secs || 0.15) + 0.02);
    } catch (e) {}
  }
  // A row of buttons placed just after `before`; a sound switch is always included.
  function toolbar(before, buttons) {
    var row = document.createElement('div');
    row.className = 'btn-row kit-bar';
    var els = (buttons || []).concat([{ id: 'kit-sound', label: '' }]).map(function (b) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'btn ghost'; el.id = b.id; el.textContent = b.label;
      if (b.onClick) el.addEventListener('click', b.onClick);
      row.appendChild(el);
      return el;
    });
    var snd = els[els.length - 1];
    function label() { snd.textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off'; }
    snd.addEventListener('click', function () { soundOn = !soundOn; write('wa_sound', soundOn); label(); });
    label();
    before.parentNode.insertBefore(row, before.nextSibling);
    return els;
  }
  var css = document.createElement('style');
  css.textContent = '.kit-bar{justify-content:center;margin:0 auto 12px;gap:8px}' +
    '.kit-bar .btn{padding:9px 14px;font-size:.92rem;min-height:44px}.kit-bar .btn:disabled{opacity:.45}' +
    '@media(max-width:768px){.game-head p{display:none!important}.game-head{padding-top:8px}.game-area>.kit-bar{order:4;margin-top:12px}}';
  document.head.appendChild(css);
  window.WAKit = { read: read, write: write, day: day, seeded: seeded, count: count, doneToday: doneToday, mark: mark, tone: tone, toolbar: toolbar };
})();
