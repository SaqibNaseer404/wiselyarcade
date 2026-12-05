/* Reaction Lab — Wisely Arcade
   The tough sequel to Chemistry Lab. One engine, two editions:
   English (window.REACT_LANG='en') and Urdu ('ur').
   The lesson IS the mechanic: atoms are never created or destroyed —
   you balance real chemical reactions yourself.
   100 levels, 3 tasks per level:
     L1-25   what forms? (pick the missing substance)
     L26-55  balance the equation (easy)
     L56-80  balance the equation (hard)
     L81-100 master: hard balancing, name the reaction type, build the product
   Generation is deterministic per level. */
(function () {
  'use strict';
  var LANG = (typeof window !== 'undefined' && window.REACT_LANG === 'ur') ? 'ur' : 'en';

  /* ---------------- substances ---------------- */
  // key: [atoms [[sym,count]...], english, urdu, emoji]
  var SUB = {
    H2: [[['H', 2]], 'Hydrogen Gas', 'ہائیڈروجن گیس', '🎈'],
    O2: [[['O', 2]], 'Oxygen Gas', 'آکسیجن گیس', '🫧'],
    N2: [[['N', 2]], 'Nitrogen Gas', 'نائٹروجن گیس', '🌬️'],
    Cl2: [[['Cl', 2]], 'Chlorine Gas', 'کلورین گیس', '🧪'],
    H2O: [[['H', 2], ['O', 1]], 'Water', 'پانی', '💧'],
    HCl: [[['H', 1], ['Cl', 1]], 'Hydrochloric Acid', 'نمک کا تیزاب', '⚗️'],
    NaCl: [[['Na', 1], ['Cl', 1]], 'Table Salt', 'نمک', '🧂'],
    NaOH: [[['Na', 1], ['O', 1], ['H', 1]], 'Caustic Soda', 'کاسٹک سوڈا', '🧼'],
    NH3: [[['N', 1], ['H', 3]], 'Ammonia', 'امونیا', '🧪'],
    CH4: [[['C', 1], ['H', 4]], 'Methane Gas', 'میتھین گیس', '🔥'],
    CO: [[['C', 1], ['O', 1]], 'Carbon Monoxide', 'کاربن مونو آکسائیڈ', '🧪'],
    CO2: [[['C', 1], ['O', 2]], 'Carbon Dioxide', 'کاربن ڈائی آکسائیڈ', '🥤'],
    SO2: [[['S', 1], ['O', 2]], 'Sulfur Dioxide', 'سلفر ڈائی آکسائیڈ', '🌋'],
    CaO: [[['Ca', 1], ['O', 1]], 'Quicklime', 'چونا', '🪨'],
    MgO: [[['Mg', 1], ['O', 1]], 'Magnesia', 'میگنیشیا', '🧪'],
    CaCO3: [[['Ca', 1], ['C', 1], ['O', 3]], 'Chalk', 'چاک', '🖍️'],
    Fe2O3: [[['Fe', 2], ['O', 3]], 'Rust', 'زنگ', '🔩'],
    H2O2: [[['H', 2], ['O', 2]], 'Hydrogen Peroxide', 'ہائیڈروجن پر آکسائیڈ', '🩹'],
    CuSO4: [[['Cu', 1], ['S', 1], ['O', 4]], 'Blue Vitriol', 'نیلا تھوتھا', '🔷'],
    FeSO4: [[['Fe', 1], ['S', 1], ['O', 4]], 'Iron Sulfate', 'آئرن سلفیٹ', '🟢'],
    ZnCl2: [[['Zn', 1], ['Cl', 2]], 'Zinc Chloride', 'زنک کلورائیڈ', '🧪'],
    MgCl2: [[['Mg', 1], ['Cl', 2]], 'Magnesium Chloride', 'میگنیشیم کلورائیڈ', '🧪'],
    CuO: [[['Cu', 1], ['O', 1]], 'Copper Oxide', 'تانبا آکسائیڈ', '⬛'],
    KCl: [[['K', 1], ['Cl', 1]], 'Potassium Chloride', 'پوٹاشیم کلورائیڈ', '🧂'],
    Na: [[['Na', 1]], 'Sodium', 'سوڈیم', '🧂'],
    K: [[['K', 1]], 'Potassium', 'پوٹاشیم', '🟣'],
    Ca: [[['Ca', 1]], 'Calcium', 'کیلشیم', '🦴'],
    Mg: [[['Mg', 1]], 'Magnesium', 'میگنیشیم', '✨'],
    Fe: [[['Fe', 1]], 'Iron', 'لوہا', '🔩'],
    Zn: [[['Zn', 1]], 'Zinc', 'جست', '🔋'],
    Cu: [[['Cu', 1]], 'Copper', 'تانبا', '🪙'],
    C: [[['C', 1]], 'Carbon', 'کاربن', '⬛'],
    S: [[['S', 1]], 'Sulfur', 'سلفر', '🟡']
  };
  var ELCOL = { H: '#ffd9d9', O: '#c9ecff', C: '#d9d9e3', N: '#d3e5ff', Na: '#ffe3f1', Cl: '#dcf7c9', Ca: '#ffe8d6', Mg: '#d9f2e2', Fe: '#e8d8cf', K: '#ecd9ff', S: '#fff3b0', Cu: '#ffd9b8', Zn: '#d8e6ee' };
  var ELUR = { H: 'ہائیڈروجن', O: 'آکسیجن', C: 'کاربن', N: 'نائٹروجن', Na: 'سوڈیم', Cl: 'کلورین', Ca: 'کیلشیم', Mg: 'میگنیشیم', Fe: 'لوہا', K: 'پوٹاشیم', S: 'سلفر', Cu: 'تانبا', Zn: 'جست' };
  function subName(k) { return LANG === 'ur' ? SUB[k][2] : SUB[k][1]; }
  function formulaHTML(k, coeff) {
    var f = SUB[k][0].map(function (a) { return a[0] + (a[1] > 1 ? '<sub>' + a[1] + '</sub>' : ''); }).join('');
    return (coeff && coeff > 1 ? coeff : '') + f;
  }
  function formulaText(k, coeff) {
    var f = SUB[k][0].map(function (a) { return a[0] + (a[1] > 1 ? a[1] : ''); }).join('');
    return (coeff && coeff > 1 ? coeff : '') + f;
  }

  var TYPES = [
    ['Combination', 'ملاپ'],
    ['Decomposition', 'تحلیل (ٹوٹنا)'],
    ['Displacement', 'نقل مکانی'],
    ['Neutralisation', 'بے اثری (تیزاب + اساس)'],
    ['Combustion', 'احتراق (جلنا)']
  ];
  function typeName(i) { return LANG === 'ur' ? TYPES[i][1] : TYPES[i][0]; }

  /* reactions: left keys, right keys, balanced coefficients (left then right),
     type index, story en, story ur, emoji */
  var REACTIONS = [
    { l: ['H2', 'O2'], r: ['H2O'], c: [2, 1, 2], t: 0, emoji: '💧', en: 'Hydrogen burns in oxygen', ur: 'ہائیڈروجن آکسیجن میں جلتی ہے' },
    { l: ['Na', 'Cl2'], r: ['NaCl'], c: [2, 1, 2], t: 0, emoji: '🧂', en: 'Sodium meets chlorine gas', ur: 'سوڈیم کلورین گیس سے ملتا ہے' },
    { l: ['N2', 'H2'], r: ['NH3'], c: [1, 3, 2], t: 0, emoji: '🌬️', en: 'Nitrogen and hydrogen join', ur: 'نائٹروجن اور ہائیڈروجن ملتے ہیں' },
    { l: ['Fe', 'O2'], r: ['Fe2O3'], c: [4, 3, 2], t: 0, emoji: '🔩', en: 'Iron left out in wet air', ur: 'گیلی ہوا میں پڑا لوہا' },
    { l: ['Ca', 'O2'], r: ['CaO'], c: [2, 1, 2], t: 0, emoji: '🪨', en: 'Calcium burns in oxygen', ur: 'کیلشیم آکسیجن میں جلتا ہے' },
    { l: ['Mg', 'O2'], r: ['MgO'], c: [2, 1, 2], t: 4, emoji: '✨', en: 'Magnesium burns with a bright white flame', ur: 'میگنیشیم تیز سفید شعلے سے جلتا ہے' },
    { l: ['C', 'O2'], r: ['CO2'], c: [1, 1, 1], t: 4, emoji: '🔥', en: 'Carbon (coal) burns in air', ur: 'کاربن (کوئلہ) ہوا میں جلتا ہے' },
    { l: ['CH4', 'O2'], r: ['CO2', 'H2O'], c: [1, 2, 1, 2], t: 4, emoji: '🔥', en: 'Methane (stove gas) burns', ur: 'میتھین (چولہے کی گیس) جلتی ہے' },
    { l: ['CO', 'O2'], r: ['CO2'], c: [2, 1, 2], t: 4, emoji: '🔥', en: 'Carbon monoxide burns', ur: 'کاربن مونو آکسائیڈ جلتی ہے' },
    { l: ['H2O2'], r: ['H2O', 'O2'], c: [2, 2, 1], t: 1, emoji: '🫧', en: 'Peroxide slowly breaks down', ur: 'پر آکسائیڈ آہستہ آہستہ ٹوٹتا ہے' },
    { l: ['CaCO3'], r: ['CaO', 'CO2'], c: [1, 1, 1], t: 1, emoji: '🖍️', en: 'Chalk heated very strongly', ur: 'چاک کو تیز آنچ پر گرم کریں' },
    { l: ['HCl', 'NaOH'], r: ['NaCl', 'H2O'], c: [1, 1, 1, 1], t: 3, emoji: '⚖️', en: 'An acid meets a base (alkali)', ur: 'تیزاب اساس سے ملتا ہے' },
    { l: ['Zn', 'HCl'], r: ['ZnCl2', 'H2'], c: [1, 2, 1, 1], t: 2, emoji: '🔋', en: 'Zinc dropped into acid', ur: 'جست کو تیزاب میں ڈالیں' },
    { l: ['Mg', 'HCl'], r: ['MgCl2', 'H2'], c: [1, 2, 1, 1], t: 2, emoji: '✨', en: 'Magnesium dropped into acid', ur: 'میگنیشیم کو تیزاب میں ڈالیں' },
    { l: ['Fe', 'CuSO4'], r: ['FeSO4', 'Cu'], c: [1, 1, 1, 1], t: 2, emoji: '🔷', en: 'An iron nail in blue vitriol water', ur: 'نیلے تھوتھے کے پانی میں لوہے کی کیل' },
    { l: ['Cu', 'O2'], r: ['CuO'], c: [2, 1, 2], t: 0, emoji: '🪙', en: 'Copper heated in air', ur: 'تانبے کو ہوا میں گرم کریں' },
    { l: ['K', 'Cl2'], r: ['KCl'], c: [2, 1, 2], t: 0, emoji: '🟣', en: 'Potassium meets chlorine gas', ur: 'پوٹاشیم کلورین گیس سے ملتا ہے' },
    { l: ['H2', 'Cl2'], r: ['HCl'], c: [1, 1, 2], t: 0, emoji: '⚗️', en: 'Hydrogen meets chlorine gas', ur: 'ہائیڈروجن کلورین گیس سے ملتی ہے' },
    { l: ['S', 'O2'], r: ['SO2'], c: [1, 1, 1], t: 4, emoji: '🌋', en: 'Sulfur burns with a blue flame', ur: 'سلفر نیلے شعلے سے جلتا ہے' },
    { l: ['H2O'], r: ['H2', 'O2'], c: [2, 2, 1], t: 1, emoji: '⚡', en: 'Water split by electricity', ur: 'بجلی سے پانی کو توڑیں' }
  ];
  function maxCoeff(rx) { return Math.max.apply(null, rx.c); }
  var EASY = REACTIONS.filter(function (rx) { return maxCoeff(rx) <= 2 && (rx.l.length + rx.r.length) <= 3; });
  var HARD = REACTIONS.filter(function (rx) { return maxCoeff(rx) >= 3 || (rx.l.length + rx.r.length) >= 4; });

  function atomCounts(rx, coeffs) {
    var left = {}, right = {};
    rx.l.forEach(function (k, i) { SUB[k][0].forEach(function (a) { left[a[0]] = (left[a[0]] || 0) + a[1] * coeffs[i]; }); });
    rx.r.forEach(function (k, i) { SUB[k][0].forEach(function (a) { right[a[0]] = (right[a[0]] || 0) + a[1] * coeffs[rx.l.length + i]; }); });
    return { left: left, right: right };
  }
  function isBalanced(rx, coeffs) {
    var c = atomCounts(rx, coeffs);
    var keys = {};
    Object.keys(c.left).forEach(function (k) { keys[k] = 1; });
    Object.keys(c.right).forEach(function (k) { keys[k] = 1; });
    return Object.keys(keys).every(function (k) { return (c.left[k] || 0) === (c.right[k] || 0); });
  }

  /* ---------------- strings ---------------- */
  var S = {
    en: {
      onLevel: 'You are on', ofLevels: 'of 100 levels completed',
      task: 'Task', stars: 'Stars', best: 'Best',
      whatForms: 'What forms here?', whatIsMissing: 'Which substance is missing?',
      balanceIt: 'Balance this equation!', check: '✓ Check balance', typeQ: 'What kind of reaction is this?',
      buildProduct: 'Build the product:', plus: 'reacts to make', arrow: '→',
      right: 'Exactly right!', wrongPick: 'Not that one — try again!',
      notBalanced: 'Not balanced yet:', isShort: 'side is short of', leftWord: 'Left', rightWord: 'Right',
      balanced: 'Balanced! Every atom accounted for.', made: 'You made',
      lvlDone: 'Level Complete!', again: 'Play again', next: 'Next level →',
      tallyHint: 'The tally shows atoms on each side. Make every row match — atoms are never created or destroyed.',
      stepHint: 'Use + and − to change how many of each substance take part.',
      bands: ['What Forms?', 'Balance It — Easy', 'Balance It — Hard', 'Reaction Master']
    },
    ur: {
      onLevel: 'آپ درجہ پر ہیں', ofLevels: 'از 100 لیول مکمل',
      task: 'کام', stars: 'ستارے', best: 'بہترین',
      whatForms: 'یہاں کیا بنتا ہے؟', whatIsMissing: 'کون سی چیز غائب ہے؟',
      balanceIt: 'اس مساوات کو متوازن کریں!', check: '✓ توازن جانچیں', typeQ: 'یہ کس قسم کا عمل ہے؟',
      buildProduct: 'حاصل بنائیں:', plus: 'مل کر بناتے ہیں', arrow: '←',
      right: 'بالکل درست!', wrongPick: 'یہ والا نہیں — دوبارہ کوشش کریں!',
      notBalanced: 'ابھی متوازن نہیں:', isShort: 'طرف کمی ہے', leftWord: 'بائیں', rightWord: 'دائیں',
      balanced: 'متوازن! ہر ایٹم کا حساب برابر۔', made: 'آپ نے بنا لیا',
      lvlDone: 'لیول مکمل!', again: 'پھر کھیلیں', next: 'اگلا لیول ←',
      tallyHint: 'تعداد دونوں طرف کے ایٹم دکھاتی ہے۔ ہر سطر برابر کریں — ایٹم نہ بنتے ہیں نہ ختم ہوتے ہیں۔',
      stepHint: '+ اور − سے ہر چیز کی مقدار بدلیں کہ کتنی حصہ لے گی۔',
      bands: ['کیا بنتا ہے؟', 'توازن — آسان', 'توازن — مشکل', 'عمل کا ماہر']
    }
  }[LANG];

  /* ---------------- rng + task generation ---------------- */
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
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    return a;
  }
  function pick3(pool, correct, rand) {
    var others = shuffle(pool.filter(function (x) { return x !== correct; }), rand).slice(0, 2);
    return shuffle([correct].concat(others), rand);
  }
  var ALLKEYS = Object.keys(SUB);

  function makeTask(level, roundIdx) {
    var rand = rng(level * 6151 + roundIdx * 31337 + 7);
    var rx, side, idx;
    if (level <= 25) {
      rx = REACTIONS[((level - 1) * 3 + roundIdx * 7) % REACTIONS.length];
      // hide a product 2 times out of 3, else a reactant
      if (roundIdx % 3 === 2 && rx.l.length > 1) { side = 'l'; idx = Math.floor(rand() * rx.l.length); }
      else { side = 'r'; idx = Math.floor(rand() * rx.r.length); }
      var key = side === 'l' ? rx.l[idx] : rx.r[idx];
      return { type: 'pick', rx: rx, side: side, idx: idx, key: key, options: pick3(ALLKEYS, key, rand) };
    }
    if (level <= 55) {
      rx = EASY[((level - 26) * 3 + roundIdx * 3 + Math.floor((level - 26) / 2)) % EASY.length];
      return { type: 'balance', rx: rx };
    }
    if (level <= 80) {
      rx = HARD[((level - 56) * 3 + roundIdx * 2 + Math.floor((level - 56) / 3)) % HARD.length];
      return { type: 'balance', rx: rx };
    }
    var kind = roundIdx % 3;
    if (kind === 0) {
      rx = HARD[((level - 81) * 2 + roundIdx) % HARD.length];
      return { type: 'balance', rx: rx };
    }
    rx = REACTIONS[((level - 81) * 3 + roundIdx * 5) % REACTIONS.length];
    if (kind === 1) {
      return { type: 'type', rx: rx, options: pick3([0, 1, 2, 3, 4], rx.t, rand) };
    }
    var prod = rx.r[0];
    return { type: 'build', rx: rx, key: prod, rand: rand };
  }
  function chipsFor(task) {
    var need = SUB[task.key][0].map(function (a) { return a[0]; });
    var pool = Object.keys(ELCOL).filter(function (s) { return need.indexOf(s) === -1; });
    var extra = shuffle(pool, task.rand).slice(0, 3);
    return shuffle(need.concat(extra), task.rand);
  }
  function buildIsCorrect(key, flask) {
    var need = {};
    SUB[key][0].forEach(function (a) { need[a[0]] = a[1]; });
    var keys = Object.keys(need), fk = Object.keys(flask);
    if (keys.length !== fk.length) return false;
    return keys.every(function (k) { return flask[k] === need[k]; });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { makeTask: makeTask, chipsFor: chipsFor, buildIsCorrect: buildIsCorrect, isBalanced: isBalanced, atomCounts: atomCounts, REACTIONS: REACTIONS, EASY: EASY, HARD: HARD, SUB: SUB };
    return;
  }

  /* ---------------- browser game ---------------- */
  var P = (LANG === 'ur' ? 'wa_rxnu_' : 'wa_rxn_');
  function load(key, dflt) { try { var v = localStorage.getItem(P + key); return v == null ? dflt : JSON.parse(v); } catch (e) { return dflt; } }
  function save(key, v) { try { localStorage.setItem(P + key, JSON.stringify(v)); } catch (e) {} }
  var progress = { current: load('current', 1), unlocked: load('unlocked', 1), stars: load('stars', {}) };
  var level = Math.min(progress.current, 100);
  var roundIdx = 0, mistakes = 0, task = null, coeffs = [], flask = {}, locked = false;

  var $ = function (id) { return document.getElementById(id); };
  var mapEl = $('rx-map'), stageEl = $('rx-stage'), msgEl = $('rx-msg');

  function bandOf(l) { return l <= 25 ? 0 : l <= 55 ? 1 : l <= 80 ? 2 : 3; }
  function totalStars() { return Object.keys(progress.stars).reduce(function (t, k) { return t + progress.stars[k]; }, 0); }

  function renderMap() {
    mapEl.innerHTML = '';
    for (var i = 1; i <= 100; i++) {
      (function (n) {
        var b = document.createElement('button');
        b.className = 'rx-lvl' + (progress.stars[n] ? ' rx-done' : n === level ? ' rx-cur' : n > progress.unlocked ? ' rx-lock' : '');
        b.textContent = n > progress.unlocked ? '🔒' : String(n);
        if (progress.stars[n]) b.innerHTML = n + '<small>★' + progress.stars[n] + '</small>';
        b.disabled = n > progress.unlocked;
        b.addEventListener('click', function () { startLevel(n); });
        mapEl.appendChild(b);
      })(i);
    }
    $('rx-level-now').textContent = level;
    var done = Object.keys(progress.stars).length;
    $('rx-progress-note').textContent = S.bands[bandOf(level)] + ' · ' + done + ' ' + S.ofLevels;
    $('rx-score').textContent = totalStars();
    var best = Math.max.apply(null, [0].concat(Object.keys(progress.stars).map(function (k) { return progress.stars[k]; })));
    $('rx-best').textContent = done ? best + '★' : '—';
  }

  function startLevel(n) {
    level = n; roundIdx = 0; mistakes = 0;
    progress.current = n; save('current', n);
    $('rx-done').classList.add('hidden');
    nextTask();
    renderMap();
  }
  function nextTask() {
    task = makeTask(level, roundIdx);
    flask = {}; locked = false;
    coeffs = task.rx ? task.rx.l.concat(task.rx.r).map(function () { return 1; }) : [];
    $('rx-round').textContent = (roundIdx + 1) + ' / 3';
    $('rx-stars').textContent = '';
    msgEl.textContent = '';
    renderTask();
  }
  function solved(afterMsg) {
    locked = true;
    msgEl.textContent = afterMsg || S.right;
    $('rx-stars').textContent = '⚗️✨';
    setTimeout(finishRound, 1200);
  }
  function markWrong(b) { b.classList.add('rx-wrong'); b.disabled = true; mistakes++; msgEl.textContent = S.wrongPick; }
  function choiceBtn(label, html, onPick) {
    var b = document.createElement('button');
    b.className = 'rx-choice';
    if (html) b.innerHTML = label; else b.textContent = label;
    b.addEventListener('click', function () { if (!locked) onPick(b); });
    return b;
  }
  function storyHead(rx, q) {
    var head = document.createElement('div');
    head.className = 'rx-target';
    head.innerHTML = '<div class="rx-emoji">' + rx.emoji + '</div><div class="rx-story">' +
      (LANG === 'ur' ? rx.ur : rx.en) + '</div><div class="rx-q">' + q + '</div>';
    return head;
  }
  function equationHTML(rx, hideSide, hideIdx, useCoeffs) {
    function side(keys, off, isHide) {
      return keys.map(function (k, i) {
        if (isHide && i === hideIdx) return '<span class="rx-unknown">?</span>';
        return formulaHTML(k, useCoeffs ? coeffs[off + i] : rx.c[off + i]);
      }).join(' + ');
    }
    return side(rx.l, 0, hideSide === 'l') + ' ' + S.arrow + ' ' + side(rx.r, rx.l.length, hideSide === 'r');
  }

  function renderTask() {
    stageEl.innerHTML = '';
    if (task.type === 'pick') return renderPick();
    if (task.type === 'balance') return renderBalance();
    if (task.type === 'type') return renderType();
    if (task.type === 'build') return renderBuild();
  }

  function renderPick() {
    var rx = task.rx;
    stageEl.appendChild(storyHead(rx, task.side === 'r' ? S.whatForms : S.whatIsMissing));
    var eq = document.createElement('div');
    eq.className = 'rx-eq'; eq.dir = 'ltr';
    eq.innerHTML = equationHTML(rx, task.side, task.idx, false);
    stageEl.appendChild(eq);
    var row = document.createElement('div');
    row.className = 'rx-choices';
    task.options.forEach(function (k) {
      var label = '<span class="rx-opt-f" dir="ltr">' + formulaHTML(k) + '</span><span class="rx-opt-n">' + subName(k) + '</span>';
      row.appendChild(choiceBtn(label, true, function (b) {
        if (k === task.key) { b.classList.add('rx-right'); solved(); }
        else markWrong(b);
      }));
    });
    stageEl.appendChild(row);
  }

  function renderBalance() {
    var rx = task.rx;
    stageEl.appendChild(storyHead(rx, S.balanceIt));
    var eq = document.createElement('div');
    eq.className = 'rx-eqwrap';
    var all = rx.l.concat(rx.r);
    all.forEach(function (k, i) {
      if (i === rx.l.length) {
        var ar = document.createElement('span'); ar.className = 'rx-arrow'; ar.textContent = S.arrow; eq.appendChild(ar);
      } else if (i > 0) {
        var pl = document.createElement('span'); pl.className = 'rx-plus'; pl.textContent = '+'; eq.appendChild(pl);
      }
      var cell = document.createElement('div');
      cell.className = 'rx-cell';
      cell.innerHTML = '<div class="rx-cell-f" dir="ltr" id="rx-cf-' + i + '"></div>';
      var st = document.createElement('div');
      st.className = 'rx-stepper';
      var minus = document.createElement('button'); minus.textContent = '−'; minus.className = 'rx-step';
      var val = document.createElement('span'); val.className = 'rx-cval'; val.id = 'rx-cv-' + i; val.textContent = coeffs[i];
      var plus = document.createElement('button'); plus.textContent = '+'; plus.className = 'rx-step';
      (function (idx, vEl) {
        minus.addEventListener('click', function () { if (!locked && coeffs[idx] > 1) { coeffs[idx]--; vEl.textContent = coeffs[idx]; drawBalance(); } });
        plus.addEventListener('click', function () { if (!locked && coeffs[idx] < 6) { coeffs[idx]++; vEl.textContent = coeffs[idx]; drawBalance(); } });
      })(i, val);
      st.appendChild(minus); st.appendChild(val); st.appendChild(plus);
      cell.appendChild(st);
      eq.appendChild(cell);
    });
    stageEl.appendChild(eq);
    var tally = document.createElement('div');
    tally.className = 'rx-tally'; tally.id = 'rx-tally';
    stageEl.appendChild(tally);
    var hint = document.createElement('p');
    hint.className = 'rx-hint'; hint.textContent = S.stepHint + ' ' + S.tallyHint;
    stageEl.appendChild(hint);
    var row = document.createElement('div');
    row.className = 'rx-actions';
    var chk = document.createElement('button');
    chk.className = 'btn'; chk.textContent = S.check;
    chk.addEventListener('click', function () {
      if (locked) return;
      if (isBalanced(rx, coeffs)) { solved(S.balanced); }
      else {
        mistakes++;
        var c = atomCounts(rx, coeffs);
        var bad = Object.keys(c.left).filter(function (k) { return (c.left[k] || 0) !== (c.right[k] || 0); })[0];
        var side = (c.left[bad] || 0) < (c.right[bad] || 0) ? S.leftWord : S.rightWord;
        msgEl.textContent = S.notBalanced + ' ' + bad + ' — ' + side + ' ' + S.isShort + ' ' + bad + '.';
        stageEl.classList.add('rx-shake');
        setTimeout(function () { stageEl.classList.remove('rx-shake'); }, 350);
      }
    });
    row.appendChild(chk);
    stageEl.appendChild(row);
    drawBalance();
  }
  function drawBalance() {
    var rx = task.rx;
    var all = rx.l.concat(rx.r);
    all.forEach(function (k, i) {
      var el = $('rx-cf-' + i);
      if (el) el.innerHTML = formulaHTML(k, coeffs[i]);
    });
    var c = atomCounts(rx, coeffs);
    var keys = Object.keys(c.left);
    var html = '<table><tr><th></th><th>' + S.leftWord + '</th><th>' + S.rightWord + '</th></tr>';
    keys.forEach(function (k) {
      var ok = (c.left[k] || 0) === (c.right[k] || 0);
      html += '<tr class="' + (ok ? 'rx-ok' : 'rx-bad') + '"><td><b>' + k + '</b></td><td>' + (c.left[k] || 0) + '</td><td>' + (c.right[k] || 0) + '</td></tr>';
    });
    $('rx-tally').innerHTML = html + '</table>';
  }

  function renderType() {
    var rx = task.rx;
    stageEl.appendChild(storyHead(rx, S.typeQ));
    var eq = document.createElement('div');
    eq.className = 'rx-eq'; eq.dir = 'ltr';
    eq.innerHTML = equationHTML(rx, null, -1, false);
    stageEl.appendChild(eq);
    var row = document.createElement('div');
    row.className = 'rx-choices';
    task.options.forEach(function (ti) {
      row.appendChild(choiceBtn(typeName(ti), false, function (b) {
        if (ti === rx.t) { b.classList.add('rx-right'); solved(); }
        else markWrong(b);
      }));
    });
    stageEl.appendChild(row);
  }

  function renderBuild() {
    var rx = task.rx, key = task.key;
    stageEl.appendChild(storyHead(rx, S.buildProduct + ' ' + subName(key)));
    var eq = document.createElement('div');
    eq.className = 'rx-eq'; eq.dir = 'ltr';
    eq.innerHTML = rx.l.map(function (k, i) { return formulaHTML(k, rx.c[i]); }).join(' + ') + ' ' + S.arrow + ' <span class="rx-unknown">?</span>';
    stageEl.appendChild(eq);
    var flaskEl = document.createElement('div');
    flaskEl.className = 'rx-flask'; flaskEl.id = 'rx-flask';
    stageEl.appendChild(flaskEl);
    var chips = document.createElement('div');
    chips.className = 'rx-chips';
    chipsFor(task).forEach(function (sym) {
      var b = document.createElement('button');
      b.className = 'rx-chip'; b.style.background = ELCOL[sym] || '#eee';
      b.innerHTML = '<b>' + sym + '</b><span>' + (LANG === 'ur' ? ELUR[sym] : sym) + '</span>';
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
    var row = document.createElement('div');
    row.className = 'rx-actions';
    var mix = document.createElement('button');
    mix.className = 'btn'; mix.textContent = LANG === 'ur' ? '🧪 ملائیں!' : '🧪 Mix it!';
    mix.addEventListener('click', function () {
      if (locked) return;
      if (buildIsCorrect(key, flask)) solved(S.made + ' ' + subName(key) + '! ' + formulaText(key));
      else {
        mistakes++;
        msgEl.textContent = LANG === 'ur' ? 'بالکل درست نہیں — ایٹم گن کر دوبارہ کوشش کریں!' : 'Not quite — check the atoms and try again!';
        stageEl.classList.add('rx-shake');
        setTimeout(function () { stageEl.classList.remove('rx-shake'); }, 350);
      }
    });
    var clr = document.createElement('button');
    clr.className = 'btn ghost'; clr.textContent = LANG === 'ur' ? 'فلاسک خالی کریں' : 'Clear flask';
    clr.addEventListener('click', function () { if (!locked) { flask = {}; drawFlask(); } });
    row.appendChild(mix); row.appendChild(clr);
    stageEl.appendChild(row);
    drawFlask();
  }
  function drawFlask() {
    var f = $('rx-flask');
    if (!f) return;
    f.innerHTML = '';
    var total = 0;
    Object.keys(flask).forEach(function (sym) {
      for (var i = 0; i < flask[sym]; i++) {
        total++;
        var b = document.createElement('button');
        b.className = 'rx-atom'; b.style.background = ELCOL[sym] || '#eee';
        b.textContent = sym;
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
    if (!total) f.innerHTML = '<span class="rx-empty">🧫</span>';
    var note = document.createElement('div');
    note.className = 'rx-flask-note';
    note.textContent = total + (LANG === 'ur' ? ' ایٹم فلاسک میں' : ' atoms in the flask');
    f.appendChild(note);
  }

  function finishRound() {
    if (roundIdx < 2) { roundIdx++; nextTask(); return; }
    var stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    if (!progress.stars[level] || progress.stars[level] < stars) progress.stars[level] = stars;
    if (level >= progress.unlocked && level < 100) progress.unlocked = level + 1;
    progress.current = Math.min(level + 1, 100);
    save('stars', progress.stars); save('unlocked', progress.unlocked); save('current', progress.current);
    $('rx-stars').textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
    $('rx-done-title').textContent = '⭐ ' + S.lvlDone;
    $('rx-done-stats').textContent = S.bands[bandOf(level)] + ' · ' + '★'.repeat(stars) + ' · ' + totalStars() + ' ' + S.stars;
    $('rx-next').style.display = level < 100 ? '' : 'none';
    $('rx-done').classList.remove('hidden');
    renderMap();
  }

  $('rx-again').addEventListener('click', function () { startLevel(level); });
  $('rx-next').addEventListener('click', function () { startLevel(Math.min(level + 1, 100)); });
  $('rx-restart').addEventListener('click', function () { startLevel(level); });

  renderMap();
  nextTask();
})();
