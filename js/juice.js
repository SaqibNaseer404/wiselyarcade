/* Wisely Arcade — juice.js: level-complete celebration.
   Confetti burst + soft chime when a level-complete heading appears.
   Dependency-free, pointer-events:none, auto-cleanup.
   Respects prefers-reduced-motion; no sound before first interaction. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var audioCtx = null, interacted = false, lastFire = 0, lastText = '';
  window.__waJuice = { fires: 0 };

  function armAudio() {
    interacted = true;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) {}
  }
  window.addEventListener('pointerdown', armAudio, { passive: true });
  window.addEventListener('keydown', armAudio);

  function chime() {
    if (!interacted || !audioCtx) return;
    try {
      var t = audioCtx.currentTime;
      [523.25, 659.25, 783.99].forEach(function (freq, i) {
        var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = 'sine'; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.08, t + i * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.45);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t + i * 0.09); osc.stop(t + i * 0.09 + 0.5);
      });
    } catch (e) {}
  }

  function confetti() {
    if (reduced) return;
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var cols = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#845ec2', '#f78c6b'];
    var parts = [];
    for (var i = 0; i < 90; i++) {
      parts.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * canvas.width * 0.5,
        y: canvas.height * 0.35,
        vx: (Math.random() - 0.5) * 9, vy: -(4 + Math.random() * 7),
        w: 5 + Math.random() * 6, h: 3 + Math.random() * 5,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
        c: cols[i % cols.length]
      });
    }
    var start = null;
    function frame(ts) {
      if (!start) start = ts;
      var elapsed = ts - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - elapsed / 1800);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (elapsed < 1800) requestAnimationFrame(frame);
      else canvas.remove();
    }
    requestAnimationFrame(frame);
  }

  var WIN = /Level \d+ (Complete|cleared)|Grand Mastermind|Grand Town|Master Levels Unlocked|Master Streets Unlocked/;
  function check() {
    var heads = document.querySelectorAll('h2');
    for (var i = 0; i < heads.length; i++) {
      var el = heads[i], text = (el.textContent || '').trim();
      if (!WIN.test(text)) continue;
      var box = el.closest ? el.closest('.hidden') : null;
      if (box) continue; // still hidden
      var now = Date.now();
      if (text === lastText && now - lastFire < 4000) return;
      lastText = text; lastFire = now;
      window.__waJuice.fires++;
      confetti(); chime();
      return;
    }
  }
  var pending = false;
  var observer = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; check(); });
  });
  function init() {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
