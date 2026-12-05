/* Chemistry Lab — Wisely Arcade
   One engine, two editions: English (window.CHEM_LANG='en') and Urdu ('ur').
   The lesson IS the mechanic: you learn chemistry by mixing atoms yourself.
   100 levels, 3 tasks per level:
     L1-20   meet the elements (symbol <-> name)
     L21-50  build compounds with the recipe shown
     L51-80  build compounds from the name only (remember the recipe)
     L81-100 mixed: hard builds, count the atoms, find the missing element
   Visual/gameplay only uses data below; generation is deterministic per level. */
(function () {
  'use strict';
  var LANG = (typeof window !== 'undefined' && window.CHEM_LANG === 'ur') ? 'ur' : 'en';

  /* ---------------- data ---------------- */
  // sym, english name, urdu name, pastel colour
  var ELEMENTS = [
    ['H', 'Hydrogen', 'ہائیڈروجن', '#ffd9d9'],
    ['He', 'Helium', 'ہیلیم', '#ffe9c9'],
    ['C', 'Carbon', 'کاربن', '#d9d9e3'],
    ['N', 'Nitrogen', 'نائٹروجن', '#d3e5ff'],
    ['O', 'Oxygen', 'آکسیجن', '#c9ecff'],
    ['Na', 'Sodium', 'سوڈیم', '#ffe3f1'],
    ['Mg', 'Magnesium', 'میگنیشیم', '#d9f2e2'],
    ['Al', 'Aluminium', 'ایلومینیم', '#e6e0f5'],
    ['Si', 'Silicon', 'سلیکون', '#f3e2c7'],
    ['P', 'Phosphorus', 'فاسفورس', '#ffdcc4'],
    ['S', 'Sulfur', 'سلفر', '#fff3b0'],
    ['Cl', 'Chlorine', 'کلورین', '#dcf7c9'],
    ['K', 'Potassium', 'پوٹاشیم', '#ecd9ff'],
    ['Ca', 'Calcium', 'کیلشیم', '#ffe8d6'],
    ['Fe', 'Iron', 'لوہا', '#e8d8cf'],
    ['Cu', 'Copper', 'تانبا', '#ffd9b8'],
    ['Zn', 'Zinc', 'جست', '#d8e6ee'],
    ['Ag', 'Silver', 'چاندی', '#eceff1'],
    ['Au', 'Gold', 'سونا', '#ffedb0'],
    ['Ne', 'Neon', 'نیون', '#ffc9dd']
  ];
  var EL = {};
  ELEMENTS.forEach(function (e) { EL[e[0]] = { sym: e[0], en: e[1], ur: e[2], col: e[3] }; });
  function elName(sym) { return LANG === 'ur' ? EL[sym].ur : EL[sym].en; }

  // compounds: atoms in display order, english name, urdu name, emoji, tier (1 = recipe shown band, 2 = harder)
  var COMPOUNDS = [
    { atoms: [['H', 2], ['O', 1]], en: 'Water', ur: 'پانی', emoji: '💧', tier: 1 },
    { atoms: [['Na', 1], ['Cl', 1]], en: 'Table Salt', ur: 'نمک', emoji: '🧂', tier: 1 },
    { atoms: [['O', 2]], en: 'Oxygen Gas', ur: 'آکسیجن گیس', emoji: '🫧', tier: 1 },
    { atoms: [['H', 2]], en: 'Hydrogen Gas', ur: 'ہائیڈروجن گیس', emoji: '🎈', tier: 1 },
    { atoms: [['C', 1], ['O', 1]], en: 'Carbon Monoxide', ur: 'کاربن مونو آکسائیڈ', emoji: '🧪', tier: 1 },
    { atoms: [['H', 1], ['Cl', 1]], en: 'Hydrochloric Acid', ur: 'نمک کا تیزاب', emoji: '⚗️', tier: 1 },
    { atoms: [['Ca', 1], ['O', 1]], en: 'Quicklime', ur: 'چونا', emoji: '🪨', tier: 1 },
    { atoms: [['Mg', 1], ['O', 1]], en: 'Magnesia', ur: 'میگنیشیا', emoji: '🧪', tier: 1 },
    { atoms: [['Zn', 1], ['O', 1]], en: 'Zinc Oxide', ur: 'جست آکسائیڈ', emoji: '🧴', tier: 1 },
    { atoms: [['N', 1], ['H', 3]], en: 'Ammonia', ur: 'امونیا', emoji: '🧪', tier: 1 },
    { atoms: [['C', 1], ['H', 4]], en: 'Methane Gas', ur: 'میتھین گیس', emoji: '🔥', tier: 1 },
    { atoms: [['C', 1], ['O', 2]], en: 'Carbon Dioxide', ur: 'کاربن ڈائی آکسائیڈ', emoji: '🥤', tier: 1 },
    { atoms: [['S', 1], ['O', 2]], en: 'Sulfur Dioxide', ur: 'سلفر ڈائی آکسائیڈ', emoji: '🌋', tier: 1 },
    { atoms: [['N', 1], ['O', 2]], en: 'Nitrogen Dioxide', ur: 'نائٹروجن ڈائی آکسائیڈ', emoji: '🧪', tier: 1 },
    { atoms: [['H', 2], ['O', 2]], en: 'Hydrogen Peroxide', ur: 'ہائیڈروجن پر آکسائیڈ', emoji: '🩹', tier: 1 },
    { atoms: [['Ca', 1], ['C', 1], ['O', 3]], en: 'Chalk (Calcium Carbonate)', ur: 'چاک (کیلشیم کاربونیٹ)', emoji: '🖍️', tier: 2 },
    { atoms: [['Na', 1], ['O', 1], ['H', 1]], en: 'Caustic Soda', ur: 'کاسٹک سوڈا', emoji: '🧼', tier: 2 },
    { atoms: [['Fe', 2], ['O', 3]], en: 'Rust (Iron Oxide)', ur: 'زنگ (لوہا آکسائیڈ)', emoji: '🔩', tier: 2 },
    { atoms: [['K', 1], ['N', 1], ['O', 3]], en: 'Saltpetre', ur: 'شورہ', emoji: '✨', tier: 2 },
    { atoms: [['Cu', 1], ['S', 1], ['O', 4]], en: 'Blue Vitriol', ur: 'نیلا تھوتھا', emoji: '🔷', tier: 2 }
  ];
  function cpName(cp) { return LANG === 'ur' ? cp.ur : cp.en; }
  function formulaHTML(cp, hideSym) {
    return cp.atoms.map(function (a) {
      var s = (a[0] === hideSym) ? '?' : a[0];
      return s + (a[1] > 1 ? '<sub>' + a[1] + '</sub>' : '');
    }).join('');
  }
  function totalAtoms(cp) { return cp.atoms.reduce(function (t, a) { return t + a[1]; }, 0); }

  /* ---------------- strings ---------------- */
  var S = {
    en: {
      onLevel: 'You are on', ofLevels: 'of 100 levels completed',
      task: 'Task', stars: 'Stars', best: 'Best',
      whichName: 'Which element is this?', whichSymbol: 'What is the symbol for',
      buildIt: 'Build:', recipe: 'Recipe', mix: '🧪 Mix it!', clear: 'Clear flask',
      tapChips: 'Tap the element bottles to add atoms. Tap an atom in the flask to take it out.',
      noRecipe: 'No recipe card this time — remember what it is made of!',
      countQ: 'How many', countQ2: 'atoms are in', missingQ: 'Which element is missing?',
      right: 'Brilliant mixing!', wrong: 'Not quite — check the atoms and try again!',
      wrongPick: 'Not that one — try again!', made: 'You made',
      lvlDone: 'Level Complete!', again: 'Play again', next: 'Next level →',
      startAgain: 'Start again', atomsInFlask: 'atoms in the flask',
      bands: ['Meet the Elements', 'Build with a Recipe', 'Build from Memory', 'Master Mixer']
    },
    ur: {
      onLevel: 'آپ لیول پر ہیں', ofLevels: 'از 100 لیول مکمل',
      task: 'کام', stars: 'ستارے', best: 'بہترین',
      whichName: 'یہ کون سا عنصر ہے؟', whichSymbol: 'اس عنصر کی علامت کیا ہے:',
      buildIt: 'بنائیں:', recipe: 'نسخہ', mix: '🧪 ملائیں!', clear: 'فلاسک خالی کریں',
      tapChips: 'عنصر کی بوتل دبائیں تو ایٹم فلاسک میں آئے گا۔ فلاسک کے ایٹم کو دبائیں تو وہ باہر نکل جائے گا۔',
      noRecipe: 'اس بار نسخہ کارڈ نہیں — یاد کریں کہ یہ کس چیز سے بنتا ہے!',
      countQ: 'کتنے', countQ2: 'ایٹم ہیں اس میں:', missingQ: 'کون سا عنصر غائب ہے؟',
      right: 'شاندار ملاوٹ!', wrong: 'بالکل درست نہیں — ایٹم گن کر دوبارہ کوشش کریں!',
      wrongPick: 'یہ والا نہیں — دوبارہ کوشش کریں!', made: 'آپ نے بنا لیا',
      lvlDone: 'لیول مکمل!', again: 'پھر کھیلیں', next: 'اگلا لیول ←',
      startAgain: 'از سر نو شروع', atomsInFlask: 'ایٹم فلاسک میں',
      bands: ['عناصر سے ملیں', 'نسخے کے ساتھ بنائیں', 'یاد سے بنائیں', 'ماہر ملاوٹ']
    }
  }[LANG];

  /* ---------------- deterministic rng ---------------- */
  function rng(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1)), tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function pick3(pool, correct, rand) {
    var others = shuffle(pool.filter(function (x) { return x !== correct; }), rand).slice(0, 2);
    return shuffle([correct].concat(others), rand);
  }

  /* ---------------- task generation (pure — bot-validated) ---------------- */
  var TIER1 = COMPOUNDS.filter(function (c) { return c.tier === 1; });
  var TIER2 = COMPOUNDS.filter(function (c) { return c.tier === 2; });
  var ALLCP = COMPOUNDS.slice();

  function makeTask(level, roundIdx) {
    var rand = rng(level * 7919 + roundIdx * 104729 + 13);
    var i, cp, el;
    if (level <= 20) {
      var idx = ((level - 1) * 3 + roundIdx) % ELEMENTS.length;
      el = ELEMENTS[idx][0];
      if ((level + roundIdx) % 2 === 0) {
        return { type: 'pick-name', sym: el, options: pick3(ELEMENTS.map(function (e) { return e[0]; }), el, rand) };
      }
      return { type: 'pick-symbol', sym: el, options: pick3(ELEMENTS.map(function (e) { return e[0]; }), el, rand) };
    }
    if (level <= 50) {
      cp = TIER1[((level - 21) * 3 + roundIdx * 5 + Math.floor((level - 21) / 3)) % TIER1.length];
      return { type: 'build', cp: cp, recipe: true, distract: level < 35 ? 2 : 3, rand: rand };
    }
    if (level <= 80) {
      cp = ALLCP[((level - 51) * 3 + roundIdx * 7 + Math.floor((level - 51) / 4)) % ALLCP.length];
      return { type: 'build', cp: cp, recipe: false, distract: level < 65 ? 3 : 4, rand: rand };
    }
    // 81-100 mixed
    var kind = roundIdx % 3;
    if (kind === 0) {
      cp = TIER2[((level - 81) + roundIdx) % TIER2.length];
      return { type: 'build', cp: cp, recipe: false, distract: 4, rand: rand };
    }
    cp = ALLCP[Math.floor(rand() * ALLCP.length)];
    var pick = cp.atoms[Math.floor(rand() * cp.atoms.length)];
    if (kind === 1) {
      var correct = pick[1];
      var opts = shuffle([correct, correct + 1, correct + 2], rand);
      return { type: 'count', cp: cp, sym: pick[0], options: opts, answer: correct };
    }
    return { type: 'missing', cp: cp, sym: pick[0], options: pick3(ELEMENTS.map(function (e) { return e[0]; }), pick[0], rand) };
  }
  function chipsFor(task) {
    var need = task.cp.atoms.map(function (a) { return a[0]; });
    var pool = ELEMENTS.map(function (e) { return e[0]; }).filter(function (s) { return need.indexOf(s) === -1; });
    var extra = shuffle(pool, task.rand).slice(0, task.distract);
    return shuffle(need.concat(extra), task.rand);
  }
  function buildIsCorrect(cp, flask) {
    var need = {};
    cp.atoms.forEach(function (a) { need[a[0]] = a[1]; });
    var keys = Object.keys(need), fk = Object.keys(flask);
    if (keys.length !== fk.length) return false;
    return keys.every(function (k) { return flask[k] === need[k]; });
  }

  /* ---------------- export for node validation ---------------- */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { makeTask: makeTask, chipsFor: chipsFor, buildIsCorrect: buildIsCorrect, ELEMENTS: ELEMENTS, COMPOUNDS: COMPOUNDS, totalAtoms: totalAtoms };
    return;
  }

  /* ---------------- browser game ---------------- */
  var P = (LANG === 'ur' ? 'wa_chemu_' : 'wa_chem_');
  function load(key, dflt) { try { var v = localStorage.getItem(P + key); return v == null ? dflt : JSON.parse(v); } catch (e) { return dflt; } }
  function save(key, v) { try { localStorage.setItem(P + key, JSON.stringify(v)); } catch (e) {} }
  var progress = {
    current: load('current', 1),
    unlocked: load('unlocked', 1),
    stars: load('stars', {})
  };
  var level = Math.min(progress.current, 100);
  var roundIdx = 0, mistakes = 0, task = null, flask = {}, locked = false;

  var $ = function (id) { return document.getElementById(id); };
  var mapEl = $('cl-map'), stageEl = $('cl-stage'), msgEl = $('cl-msg');

  function bandOf(l) { return l <= 20 ? 0 : l <= 50 ? 1 : l <= 80 ? 2 : 3; }
  function totalStars() { return Object.keys(progress.stars).reduce(function (t, k) { return t + progress.stars[k]; }, 0); }

  function renderMap() {
    mapEl.innerHTML = '';
    for (var i = 1; i <= 100; i++) {
      (function (n) {
        var b = document.createElement('button');
        b.className = 'cl-lvl' + (progress.stars[n] ? ' cl-done' : n === level ? ' cl-cur' : n > progress.unlocked ? ' cl-lock' : '');
        b.textContent = n > progress.unlocked ? '🔒' : String(n);
        if (progress.stars[n]) b.innerHTML = n + '<small>★' + progress.stars[n] + '</small>';
        b.disabled = n > progress.unlocked;
        b.addEventListener('click', function () { startLevel(n); });
        mapEl.appendChild(b);
      })(i);
    }
    $('cl-level-now').textContent = level;
    var done = Object.keys(progress.stars).length;
    $('cl-progress-note').textContent = S.bands[bandOf(level)] + ' · ' + done + ' ' + S.ofLevels;
    $('cl-score').textContent = totalStars();
    var best = Math.max.apply(null, [0].concat(Object.keys(progress.stars).map(function (k) { return progress.stars[k]; })));
    $('cl-best').textContent = done ? best + '★' : '—';
  }

  function startLevel(n) {
    level = n; roundIdx = 0; mistakes = 0;
    progress.current = n; save('current', n);
    $('cl-done').classList.add('hidden');
    nextTask();
    renderMap();
  }

  function nextTask() {
    task = makeTask(level, roundIdx);
    flask = {}; locked = false;
    $('cl-round').textContent = (roundIdx + 1) + ' / 3';
    $('cl-stars').textContent = '';
    msgEl.textContent = '';
    renderTask();
  }

  function elChip(sym, big) {
    var d = document.createElement('div');
    d.className = 'cl-el' + (big ? ' cl-el-big' : '');
    d.style.background = EL[sym].col;
    d.innerHTML = '<b>' + sym + '</b><span>' + elName(sym) + '</span>';
    return d;
  }

  function renderTask() {
    stageEl.innerHTML = '';
    if (task.type === 'pick-name' || task.type === 'pick-symbol') return renderPick();
    if (task.type === 'build') return renderBuild();
    if (task.type === 'count') return renderCount();
    if (task.type === 'missing') return renderMissing();
  }

  function choiceBtn(label, html, onPick) {
    var b = document.createElement('button');
    b.className = 'cl-choice';
    if (html) b.innerHTML = label; else b.textContent = label;
    b.addEventListener('click', function () { if (!locked) onPick(b); });
    return b;
  }
  function markWrong(b) { b.classList.add('cl-wrong'); b.disabled = true; mistakes++; msgEl.textContent = S.wrongPick; }
  function solved(afterMsg) {
    locked = true;
    msgEl.textContent = afterMsg || S.right;
    $('cl-stars').textContent = '🧪✨';
    setTimeout(finishRound, 1100);
  }

  function renderPick() {
    var head = document.createElement('div');
    head.className = 'cl-target';
    if (task.type === 'pick-name') {
      head.innerHTML = '<div class="cl-q">' + S.whichName + '</div>';
      head.appendChild(elChip(task.sym, true));
    } else {
      head.innerHTML = '<div class="cl-q">' + S.whichSymbol + '</div><div class="cl-big-name">' + elName(task.sym) + '</div>';
    }
    stageEl.appendChild(head);
    var row = document.createElement('div');
    row.className = 'cl-choices';
    task.options.forEach(function (sym) {
      var label = task.type === 'pick-name' ? elName(sym) : sym;
      row.appendChild(choiceBtn(label, false, function (b) {
        if (sym === task.sym) { b.classList.add('cl-right'); solved(); }
        else markWrong(b);
      }));
    });
    stageEl.appendChild(row);
  }

  function renderBuild() {
    var cp = task.cp;
    var head = document.createElement('div');
    head.className = 'cl-target';
    head.innerHTML = '<div class="cl-emoji">' + cp.emoji + '</div>' +
      '<div class="cl-q">' + S.buildIt + ' <b>' + cpName(cp) + '</b></div>' +
      (task.recipe
        ? '<div class="cl-formula">' + S.recipe + ': ' + formulaHTML(cp) + '</div>'
        : '<div class="cl-formula cl-norecipe">' + S.noRecipe + '</div>');
    stageEl.appendChild(head);

    var flaskEl = document.createElement('div');
    flaskEl.className = 'cl-flask'; flaskEl.id = 'cl-flask';
    stageEl.appendChild(flaskEl);

    var chips = document.createElement('div');
    chips.className = 'cl-chips';
    chipsFor(task).forEach(function (sym) {
      var b = document.createElement('button');
      b.className = 'cl-chip'; b.style.background = EL[sym].col;
      b.innerHTML = '<b>' + sym + '</b><span>' + elName(sym) + '</span>';
      b.addEventListener('click', function () {
        if (locked) return;
        var total = Object.keys(flask).reduce(function (t, k) { return t + flask[k]; }, 0);
        if (total >= 12) return;
        flask[sym] = (flask[sym] || 0) + 1;
        drawFlask();
      });
      chips.appendChild(b);
    });
    stageEl.appendChild(chips);

    var hint = document.createElement('p');
    hint.className = 'cl-hint'; hint.textContent = S.tapChips;
    stageEl.appendChild(hint);

    var row = document.createElement('div');
    row.className = 'cl-actions';
    var mix = document.createElement('button');
    mix.className = 'btn'; mix.textContent = S.mix;
    mix.addEventListener('click', function () {
      if (locked) return;
      if (buildIsCorrect(cp, flask)) {
        stageEl.classList.add('cl-boom');
        solved(S.made + ' ' + cpName(cp) + '! ' + formulaHTML(cp).replace(/<[^>]+>/g, ''));
        setTimeout(function () { stageEl.classList.remove('cl-boom'); }, 700);
      } else {
        mistakes++;
        msgEl.textContent = S.wrong;
        stageEl.classList.add('cl-shake');
        setTimeout(function () { stageEl.classList.remove('cl-shake'); }, 350);
      }
    });
    var clr = document.createElement('button');
    clr.className = 'btn ghost'; clr.textContent = S.clear;
    clr.addEventListener('click', function () { if (!locked) { flask = {}; drawFlask(); } });
    row.appendChild(mix); row.appendChild(clr);
    stageEl.appendChild(row);
    drawFlask();
  }

  function drawFlask() {
    var f = $('cl-flask');
    if (!f) return;
    f.innerHTML = '';
    var total = 0;
    Object.keys(flask).forEach(function (sym) {
      for (var i = 0; i < flask[sym]; i++) {
        total++;
        var b = document.createElement('button');
        b.className = 'cl-atom'; b.style.background = EL[sym].col;
        b.textContent = sym;
        b.title = elName(sym);
        (function (s) {
          b.addEventListener('click', function () {
            if (locked) return;
            flask[s]--; if (flask[s] <= 0) delete flask[s];
            drawFlask();
          });
        })(sym);
        f.appendChild(b);
      }
    });
    if (!total) f.innerHTML = '<span class="cl-empty">🧫</span>';
    var note = document.createElement('div');
    note.className = 'cl-flask-note';
    note.textContent = total + ' ' + S.atomsInFlask;
    f.appendChild(note);
  }

  function renderCount() {
    var head = document.createElement('div');
    head.className = 'cl-target';
    head.innerHTML = '<div class="cl-emoji">' + task.cp.emoji + '</div>' +
      '<div class="cl-q">' + S.countQ + ' <b>' + task.sym + '</b> (' + elName(task.sym) + ') ' + S.countQ2 + '</div>' +
      '<div class="cl-formula">' + cpName(task.cp) + ' — ' + formulaHTML(task.cp) + '</div>';
    stageEl.appendChild(head);
    var row = document.createElement('div');
    row.className = 'cl-choices';
    task.options.forEach(function (n) {
      row.appendChild(choiceBtn(String(n), false, function (b) {
        if (n === task.answer) { b.classList.add('cl-right'); solved(); }
        else markWrong(b);
      }));
    });
    stageEl.appendChild(row);
  }

  function renderMissing() {
    var head = document.createElement('div');
    head.className = 'cl-target';
    head.innerHTML = '<div class="cl-emoji">' + task.cp.emoji + '</div>' +
      '<div class="cl-q">' + S.missingQ + '</div>' +
      '<div class="cl-formula">' + cpName(task.cp) + ' — ' + formulaHTML(task.cp, task.sym) + '</div>';
    stageEl.appendChild(head);
    var row = document.createElement('div');
    row.className = 'cl-choices';
    task.options.forEach(function (sym) {
      row.appendChild(choiceBtn(sym, false, function (b) {
        if (sym === task.sym) { b.classList.add('cl-right'); solved(); }
        else markWrong(b);
      }));
    });
    stageEl.appendChild(row);
  }

  function finishRound() {
    if (roundIdx < 2) { roundIdx++; nextTask(); return; }
    var stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    if (!progress.stars[level] || progress.stars[level] < stars) progress.stars[level] = stars;
    if (level >= progress.unlocked && level < 100) progress.unlocked = level + 1;
    progress.current = Math.min(level + 1, 100);
    save('stars', progress.stars); save('unlocked', progress.unlocked); save('current', progress.current);
    $('cl-stars').textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
    $('cl-done-title').textContent = '⭐ ' + S.lvlDone;
    $('cl-done-stats').textContent = S.bands[bandOf(level)] + ' · ' + '★'.repeat(stars) + ' · ' + totalStars() + ' ' + S.stars;
    $('cl-next').style.display = level < 100 ? '' : 'none';
    $('cl-done').classList.remove('hidden');
    renderMap();
  }

  $('cl-again').addEventListener('click', function () { startLevel(level); });
  $('cl-next').addEventListener('click', function () { startLevel(Math.min(level + 1, 100)); });
  $('cl-restart').addEventListener('click', function () { startLevel(level); });

  renderMap();
  nextTask();
})();
