/* Shopkeeper Quest — Wisely Arcade
   An original online-shop tycoon game. One engine, two editions:
   English (window.SHOP_LANG='en') and Urdu ('ur').
   100 levels; each level is one selling day with 3 decisions.
   Lesson: profit comes from happy customers, not from cheating them. */
(function () {
  'use strict';
  var LANG = (typeof window !== 'undefined' && window.SHOP_LANG === 'ur') ? 'ur' : 'en';
  var UR = LANG === 'ur';
  var P = UR ? 'wa_shopu_' : 'wa_shop_';
  var MAX = 100;

  function t(en, ur) { return UR ? ur : en; }

  /* ---------- content pools: q = quality 2 best, 1 ok, 0 greedy/cheating ---------- */
  // Step 1: stock + price
  var STOCK = [
    [{e:'Buy good stock and set a fair price — profit and happy buyers',u:'اچھا سامان خریدیں اور مناسب قیمت رکھیں — منافع بھی، خوش گاہک بھی',q:2},{e:'Buy average stock, price it a little high',u:'درمیانہ سامان خریدیں، قیمت تھوڑی زیادہ رکھیں',q:1},{e:'Double the price because nobody is watching',u:'قیمت دگنی کر دیں کیونکہ کوئی دیکھ نہیں رہا',q:0}],
    [{e:'Check what customers want, then stock exactly that',u:'پہلے دیکھیں گاہک کیا چاہتے ہیں، پھر وہی سامان رکھیں',q:2},{e:'Stock a bit of everything, hope it sells',u:'ہر چیز تھوڑی تھوڑی رکھیں، امید کریں بک جائے',q:1},{e:'Buy the cheapest fake copies and sell them as real',u:'سب سے سستی جعلی نقلیں خرید کر اصل کہہ کر بیچیں',q:0}],
    [{e:'Price a little lower than rivals and earn by selling more',u:'حریفوں سے تھوڑی کم قیمت رکھیں اور زیادہ بیچ کر کمائیں',q:2},{e:'Copy the rival price without checking your costs',u:'اپنی لاگت دیکھے بغیر حریف کی قیمت نقل کریں',q:1},{e:'Hide extra charges that appear only at checkout',u:'اضافی چارجز چھپائیں جو صرف آخر میں نظر آئیں',q:0}],
    [{e:'Buy fresh stock in the right amount — no waste, no shortage',u:'تازہ سامان ٹھیک مقدار میں خریدیں — نہ ضائع، نہ کمی',q:2},{e:'Buy extra just in case, some may spoil',u:'احتیاطاً زیادہ خرید لیں، کچھ خراب ہو سکتا ہے',q:1},{e:'Sell old stock as brand new',u:'پرانا سامان بالکل نیا کہہ کر بیچیں',q:0}],
    [{e:'Write an honest product page: real photo, real size',u:'ایماندار پروڈکٹ صفحہ لکھیں: اصل تصویر، اصل سائز',q:2},{e:'Use a plain photo and a short description',u:'سادہ تصویر اور مختصر تفصیل لگائیں',q:1},{e:'Use a perfect photo of a different, better product',u:'کسی اور بہتر پروڈکٹ کی بہترین تصویر لگا دیں',q:0}],
    [{e:'Offer a small honest discount on slow days',u:'سست دنوں میں چھوٹی ایماندار رعایت دیں',q:2},{e:'Keep the same price every day, rain or shine',u:'ہر دن ایک ہی قیمت رکھیں، بارش ہو یا دھوپ',q:1},{e:'Raise the price first, then shout "50% OFF!"',u:'پہلے قیمت بڑھائیں، پھر شور مچائیں "50% رعایت!"',q:0}],
    [{e:'Stock school supplies before term starts — plan ahead',u:'تعلیمی سال سے پہلے اسکول کا سامان رکھیں — آگے کی سوچیں',q:2},{e:'Wait and stock after everyone asks',u:'انتظار کریں اور سب کے مانگنے پر سامان رکھیں',q:1},{e:'Buy everything on loan and hope for the best',u:'سب کچھ ادھار پر خریدیں اور بہتری کی امید رکھیں',q:0}],
    [{e:'Keep a little savings from profit for hard days',u:'منافع سے تھوڑی بچت مشکل دنوں کے لیے رکھیں',q:2},{e:'Spend all the profit on a bigger signboard',u:'سارا منافع بڑے بورڈ پر لگا دیں',q:1},{e:'Spend customers\u2019 advance money on yourself',u:'گاہکوں کی پیشگی رقم خود پر خرچ کر دیں',q:0}]
  ];
  // Step 2: packing + delivery
  var PACKING = [
    [{e:'Pack carefully with padding and promise a true delivery day',u:'احتیاط سے نرم تہہ کے ساتھ پیک کریں اور سچا ڈیلیوری دن بتائیں',q:2},{e:'Pack quickly in a plain box, delivery "soon"',u:'سادہ ڈبے میں جلدی پیک کریں، ڈیلیوری "جلد"',q:1},{e:'Throw items in a bag and promise tomorrow, knowing it is false',u:'چیزیں تھیلے میں پھینکیں اور کل کا جھوٹا وعدہ کریں',q:0}],
    [{e:'Check every item before sealing the box',u:'ڈبہ بند کرنے سے پہلے ہر چیز جانچیں',q:2},{e:'Check only the top item',u:'صرف اوپر والی چیز جانچیں',q:1},{e:'Never check — wrong items are the customer\u2019s problem',u:'کبھی نہ جانچیں — غلط چیز گاہک کا مسئلہ ہے',q:0}],
    [{e:'Add a thank-you note inside every parcel',u:'ہر پارسل میں شکریے کا نوٹ رکھیں',q:2},{e:'Send the parcel with nothing extra',u:'پارسل بغیر کچھ اضافی بھیجیں',q:1},{e:'Add a note begging for 5 stars before they open it',u:'کھولنے سے پہلے 5 ستاروں کی بھیک والا نوٹ رکھیں',q:0}],
    [{e:'Tell customers early if delivery will be late',u:'ڈیلیوری دیر ہو تو گاہکوں کو پہلے بتا دیں',q:2},{e:'Say nothing and hope they do not notice',u:'کچھ نہ کہیں، امید کریں پتا نہ چلے',q:1},{e:'Blame the rider even when the delay was yours',u:'دیر آپ کی ہو تب بھی سوار پر الزام لگائیں',q:0}],
    [{e:'Use strong boxes so nothing breaks on the road',u:'مضبوط ڈبے استعمال کریں تاکہ راستے میں کچھ نہ ٹوٹے',q:2},{e:'Use thin boxes and cross your fingers',u:'پتلے ڈبے استعمال کریں اور دعا کریں',q:1},{e:'Reuse wet, torn boxes to save coins',u:'سکے بچانے کے لیے گیلے پھٹے ڈبے دوبارہ استعمال کریں',q:0}],
    [{e:'Send a tracking message so buyers can follow the parcel',u:'ٹریکنگ پیغام بھیجیں تاکہ خریدار پارسل دیکھ سکیں',q:2},{e:'Answer only when a buyer asks where it is',u:'صرف تب جواب دیں جب خریدار پوچھے کہاں ہے',q:1},{e:'Ignore every "where is my parcel?" message',u:'ہر "میرا پارسل کہاں ہے؟" پیغام نظر انداز کریں',q:0}]
  ];
  // Step 3 by band
  var MOMENTS_STALL = [
    [{e:'A customer returns a faulty item — refund politely',u:'گاہک خراب چیز واپس کرے — نرمی سے رقم واپس کریں',q:2},{e:'Offer a replacement next week',u:'اگلے ہفتے تبدیلی کی پیشکش کریں',q:1},{e:'Refuse all returns, even your own mistakes',u:'ہر واپسی سے انکار کریں، اپنی غلطی پر بھی',q:0}],
    [{e:'A happy buyer leaves 5 stars — thank them by name',u:'خوش خریدار 5 ستارے دے — نام لے کر شکریہ کہیں',q:2},{e:'Read the review and move on',u:'جائزہ پڑھ کر آگے بڑھیں',q:1},{e:'Pay a friend to write fake 5-star reviews',u:'دوست کو پیسے دے کر جعلی 5 ستارہ جائزے لکھوائیں',q:0}],
    [{e:'A child counts coins slowly — wait with a smile',u:'بچہ آہستہ سکے گنے — مسکرا کر انتظار کریں',q:2},{e:'Tap the counter while waiting',u:'انتظار میں کاؤنٹر بجائیں',q:1},{e:'Give wrong change on purpose',u:'جان بوجھ کر غلط بقایا دیں',q:0}],
    [{e:'A neighbour\u2019s stall is busy — learn from them kindly',u:'پڑوسی کا اسٹال مصروف ہے — نرمی سے ان سے سیکھیں',q:2},{e:'Watch them and copy their prices',u:'انہیں دیکھ کر قیمتیں نقل کریں',q:1},{e:'Spread a false rumour about their shop',u:'ان کی دکان کے بارے میں جھوٹی افواہ پھیلائیں',q:0}]
  ];
  var MOMENTS_GROWING = [
    [{e:'A parcel arrives broken — replace it free, no argument',u:'پارسل ٹوٹا پہنچے — مفت بدلیں، کوئی بحث نہیں',q:2},{e:'Offer half the money back',u:'آدھی رقم واپسی کی پیشکش کریں',q:1},{e:'Say "not our fault" and close the chat',u:'کہیں "ہماری غلطی نہیں" اور چیٹ بند کر دیں',q:0}],
    [{e:'A 2-star review explains a real problem — fix it and reply kindly',u:'2 ستارہ جائزہ اصل مسئلہ بتائے — ٹھیک کریں اور نرمی سے جواب دیں',q:2},{e:'Reply "sorry" and change nothing',u:'"معذرت" لکھیں اور کچھ نہ بدلیں',q:1},{e:'Argue with the reviewer in public',u:'جائزہ دینے والے سے سب کے سامنے بحث کریں',q:0}],
    [{e:'Delivery rider is sick — tell buyers and add a small gift',u:'سوار بیمار ہے — خریداروں کو بتائیں اور چھوٹا تحفہ دیں',q:2},{e:'Send parcels a day late without a word',u:'بغیر بتائے پارسل ایک دن دیر سے بھیجیں',q:1},{e:'Mark parcels "delivered" before they leave',u:'پارسل نکلنے سے پہلے "پہنچ گیا" لکھ دیں',q:0}],
    [{e:'A regular customer is short of coins — trust them till tomorrow',u:'پرانے گاہک کے سکے کم ہوں — کل تک بھروسا کریں',q:2},{e:'Ask them to come back with full money',u:'کہیں پوری رقم لے کر واپس آئیں',q:1},{e:'Keep their advance and refuse the item',u:'ان کی پیشگی رکھ لیں اور چیز دینے سے انکار کریں',q:0}]
  ];
  var MOMENTS_BIG = [
    [{e:'Run an honest ad: show the real product and real price',u:'ایماندار اشتہار چلائیں: اصل پروڈکٹ، اصل قیمت',q:2},{e:'Run a plain ad with no details',u:'بغیر تفصیل کے سادہ اشتہار چلائیں',q:1},{e:'Advertise "free" items that secretly cost money',u:'"مفت" چیزوں کا اشتہار دیں جن کی خفیہ قیمت ہو',q:0}],
    [{e:'Someone offers cheap fake reviews — say no',u:'کوئی سستے جعلی جائزے پیش کرے — انکار کریں',q:2},{e:'Think about it, then do nothing',u:'سوچیں، پھر کچھ نہ کریں',q:1},{e:'Buy 100 fake 5-star reviews',u:'100 جعلی 5 ستارہ جائزے خرید لیں',q:0}],
    [{e:'Sale day! Stock extra early so nobody goes empty-handed',u:'سیل کا دن! پہلے سے زیادہ سامان رکھیں تاکہ کوئی خالی ہاتھ نہ جائے',q:2},{e:'Keep normal stock and hope it lasts',u:'عام سامان رکھیں، امید کریں پورا ہو جائے',q:1},{e:'Take orders you know you cannot fill',u:'وہ آرڈر لیں جو آپ پورے نہیں کر سکتے',q:0}],
    [{e:'Best item sells out — say so honestly and give a date',u:'بہترین چیز ختم ہو جائے — سچ بتائیں اور تاریخ دیں',q:2},{e:'Leave the page up and reply slowly',u:'صفحہ لگا رہنے دیں اور دیر سے جواب دیں',q:1},{e:'Keep taking money for stock you do not have',u:'جو سامان ہے ہی نہیں اس کے پیسے لیتے رہیں',q:0}]
  ];
  var MOMENTS_MASTER = [
    [{e:'Festival rush! Hire help and keep every promise',u:'تہوار کی بھیڑ! مدد رکھیں اور ہر وعدہ پورا کریں',q:2},{e:'Work alone and let some orders slip',u:'اکیلے کام کریں، کچھ آرڈر رہ جائیں',q:1},{e:'Raise all prices triple during the festival',u:'تہوار میں تمام قیمتیں تین گنا کر دیں',q:0}],
    [{e:'A tricky customer demands a refund for a used item — stay calm and fair',u:'چالاک گاہک استعمال شدہ چیز کی واپسی مانگے — سکون اور انصاف رکھیں',q:2},{e:'Give in to end the argument quickly',u:'بحث ختم کرنے کے لیے مان جائیں',q:1},{e:'Shout back and ban them loudly',u:'چلا کر جواب دیں اور زور سے پابندی لگائیں',q:0}],
    [{e:'A big brand offers money to hide bad reviews — refuse',u:'بڑا برانڈ برے جائزے چھپانے کے پیسے دے — انکار کریں',q:2},{e:'Say you will think about it',u:'کہیں سوچیں گے',q:1},{e:'Take the money and delete honest reviews',u:'پیسے لیں اور ایماندار جائزے مٹا دیں',q:0}],
    [{e:'Grand opening day — thank every customer who trusted you',u:'بڑے افتتاح کا دن — ہر گاہک کا شکریہ جس نے بھروسا کیا',q:2},{e:'Open quietly with no thanks',u:'بغیر شکریے کے خاموشی سے کھولیں',q:1},{e:'Promise free gifts you will never give',u:'مفت تحفوں کا وعدہ کریں جو کبھی نہیں دیں گے',q:0}]
  ];

  function bandOf(level) { return level <= 20 ? 0 : level <= 50 ? 1 : level <= 80 ? 2 : 3; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function shuffled(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    return a;
  }

  /* Pure task builder: deterministic per level. */
  function makeTask(level) {
    var rand = rng(level * 104729 + 7);
    var band = bandOf(level);
    var stock = STOCK[Math.floor(rand() * STOCK.length)];
    var packing = PACKING[Math.floor(rand() * PACKING.length)];
    var pool = band === 0 ? MOMENTS_STALL : band === 1 ? MOMENTS_GROWING : band === 2 ? MOMENTS_BIG : MOMENTS_MASTER;
    var moment = pool[Math.floor(rand() * pool.length)];
    var steps = [
      { kind: 'stock', options: shuffled(stock, rand) },
      { kind: 'packing', options: shuffled(packing, rand) },
      { kind: 'moment', options: shuffled(moment, rand) }
    ];
    var target = Math.round(40 + level * level * 0.55);      // profit goal in coins
    var baseCustomers = Math.round(10 + level * 1.6);
    return { level: level, band: band, steps: steps, target: target, baseCustomers: baseCustomers };
  }

  /* Pure scoring: qualities = [q1,q2,q3] each 0..2 */
  function score(level, qualities) {
    var task = makeTask(level);
    var sum = qualities[0] + qualities[1] + qualities[2];
    var cheats = qualities.filter(function (q) { return q === 0; }).length;
    // greedy prices may look rich for a moment, but buyers vanish and refunds bite
    var profit = Math.round(task.target * (0.18 + sum * 0.17 - cheats * 0.10));
    var happy = Math.max(0, Math.round(task.baseCustomers * (0.30 + sum * 0.16 - cheats * 0.10)));
    var ratingDelta = sum * 2 - cheats * 9 - 4; // best +8, all-cheating -31
    var pass = profit >= task.target * 0.75;
    var stars = !pass ? 0 : sum >= 6 ? 3 : sum >= 4 ? 2 : 1;
    return { profit: profit, happy: happy, ratingDelta: ratingDelta, pass: pass, stars: stars, target: task.target, sum: sum };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { makeTask: makeTask, score: score, bandOf: bandOf, MAX: MAX };
  }
  if (typeof document === 'undefined') return;

  /* ---------- browser game ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function load(key, dflt) { try { var v = localStorage.getItem(P + key); return v === null ? dflt : JSON.parse(v); } catch (e) { return dflt; } }
  function save(key, v) { try { localStorage.setItem(P + key, JSON.stringify(v)); } catch (e) {} }

  var level = Math.min(MAX, Math.max(1, load('current', 1)));
  var unlocked = Math.min(MAX, Math.max(1, load('unlocked', 1)));
  var starsMap = load('stars', {});
  var coins = load('coins', 0);
  var rating = load('rating', 75); // 0..100, shown as stars out of 5
  var stepIdx = 0, qualities = [], task = null, ratingBefore = rating;

  var STEP_Q = [
    t('🧺 Step 1: Stock + price for today', '🧺 قدم 1: آج کا سامان اور قیمت'),
    t('📦 Step 2: Packing + delivery', '📦 قدم 2: پیکنگ اور ڈیلیوری'),
    t('💬 Step 3: A customer moment…', '💬 قدم 3: گاہک کا لمحہ…')
  ];
  var STAGE = [
    t('Your Small Stall', 'آپ کا چھوٹا اسٹال'),
    t('Your Growing Shop', 'آپ کی بڑھتی دکان'),
    t('Your Big Shop', 'آپ کی بڑی دکان'),
    t('Your Master Shop', 'آپ کی ماہر دکان')
  ];

  function fmt(n) { return n.toLocaleString(UR ? 'ur-PK' : 'en-US'); }
  function ratingStars() {
    var full = Math.round(rating / 20), s = '';
    for (var i = 0; i < 5; i++) s += i < full ? '⭐' : '☆';
    return s + ' ' + (rating / 20).toFixed(1);
  }
  function totalStars() { return Object.keys(starsMap).reduce(function (a, k) { return a + starsMap[k]; }, 0); }

  function renderMap() {
    var map = $('sq-map'); map.innerHTML = '';
    for (var i = 1; i <= MAX; i++) {
      (function (i) {
        var b = document.createElement('button');
        b.className = 'sq-lvl' + (i === level ? ' sq-cur' : starsMap[i] ? ' sq-done' : i > unlocked ? ' sq-lock' : '');
        b.innerHTML = i + (starsMap[i] ? '<small>' + '★'.repeat(starsMap[i]) + '</small>' : '');
        b.disabled = i > unlocked;
        b.onclick = function () { level = i; save('current', level); startLevel(); };
        map.appendChild(b);
      })(i);
    }
  }

  function renderHead() {
    $('sq-level-now').textContent = level;
    $('sq-progress-note').textContent = t(
      '🪙 ' + fmt(coins) + ' coins · Shop rating ' + ratingStars(),
      '🪙 ' + fmt(coins) + ' سکے · دکان کی درجہ بندی ' + ratingStars());
    $('sq-round').textContent = Math.min(3, stepIdx + 1) + ' / 3';
    $('sq-score').textContent = totalStars();
    $('sq-best').textContent = starsMap[level] ? '★'.repeat(starsMap[level]) : '—';
  }

  function startLevel() {
    task = makeTask(level); stepIdx = 0; qualities = []; ratingBefore = rating;
    $('sq-done').classList.add('hidden');
    $('sq-msg').textContent = '';
    renderMap(); renderHead(); renderStep();
  }

  function renderStep() {
    renderHead();
    var stage = $('sq-stage'); stage.innerHTML = '';
    var head = document.createElement('div'); head.className = 'sq-shop';
    head.innerHTML = '<span class="sq-avatar">🏪</span><div><strong>' + STAGE[task.band] + '</strong><br><small>' +
      t('Goal: earn ' + fmt(task.target) + ' coins profit today and keep your rating up',
        'ہدف: آج ' + fmt(task.target) + ' سکے منافع کمائیں اور درجہ بندی برقرار رکھیں') +
      '</small></div>';
    stage.appendChild(head);
    var q = document.createElement('p'); q.className = 'sq-q'; q.textContent = STEP_Q[stepIdx];
    stage.appendChild(q);
    var wrap = document.createElement('div'); wrap.className = 'sq-choices';
    task.steps[stepIdx].options.forEach(function (opt) {
      var b = document.createElement('button');
      b.className = 'sq-choice'; b.textContent = UR ? opt.u : opt.e;
      b.onclick = function () { choose(opt, b); };
      wrap.appendChild(b);
    });
    stage.appendChild(wrap);
  }

  function choose(opt, btn) {
    qualities.push(opt.q);
    btn.classList.add(opt.q === 2 ? 'sq-right' : opt.q === 0 ? 'sq-wrong' : 'sq-ok');
    var all = document.querySelectorAll('.sq-choice');
    all.forEach(function (x) { x.disabled = true; });
    $('sq-msg').textContent = opt.q === 2
      ? t('🌟 Great shopkeeper choice!', '🌟 بہترین دکاندار انتخاب!')
      : opt.q === 1 ? t('😐 That works, but it is not your best.', '😐 چل جائے گا، مگر بہترین نہیں۔')
      : t('⚠️ Greedy shortcut! Coins may jump, but your rating will fall…', '⚠️ لالچی شارٹ کٹ! سکے بڑھ سکتے ہیں، مگر درجہ بندی گرے گی…');
    setTimeout(function () {
      stepIdx++;
      if (stepIdx < 3) { $('sq-msg').textContent = ''; renderStep(); }
      else finish();
    }, 950);
  }

  function finish() {
    var r = score(level, qualities);
    var newRating = Math.max(0, Math.min(100, rating + r.ratingDelta));
    var ratingDead = newRating <= 0;
    var pass = r.pass && !ratingDead;
    var done = $('sq-done');
    if (pass) {
      coins += r.profit; rating = newRating;
      if (!starsMap[level] || r.stars > starsMap[level]) starsMap[level] = r.stars;
      if (level >= unlocked && level < MAX) unlocked = level + 1;
      save('coins', coins); save('rating', rating); save('stars', starsMap); save('unlocked', unlocked);
      $('sq-done-title').textContent = '🎉 Level ' + level + ' Complete!' + (UR ? ' لیول مکمل!' : '');
      $('sq-done-stats').innerHTML =
        '🪙 +' + fmt(r.profit) + t(' coins profit', ' سکے منافع') + ' · 😊 ' + fmt(r.happy) + t(' happy customers', ' خوش گاہک') +
        '<br>' + t('Shop rating ', 'دکان کی درجہ بندی ') + ratingStars() +
        '<br>' + '⭐'.repeat(r.stars) +
        (level === MAX ? '<br>🏆 ' + t('The Biggest Shop in Town is yours — built on happy customers!', 'شہر کی سب سے بڑی دکان آپ کی — خوش گاہکوں پر بنی!') : '');
      $('sq-next').style.display = level < MAX ? '' : 'none';
      $('sq-next').textContent = t('Next level →', 'اگلا لیول ←');
      $('sq-again').textContent = t('Play again', 'دوبارہ کھیلیں');
    } else {
      rating = ratingBefore; // kind retry: rating restored, nothing lost
      $('sq-done-title').textContent = t('📉 Not this time', '📉 اس بار نہیں');
      $('sq-done-stats').innerHTML =
        '🪙 ' + fmt(r.profit) + ' / ' + fmt(r.target) + t(' coins profit', ' سکے منافع') + ' · 😊 ' + fmt(r.happy) + t(' happy customers', ' خوش گاہک') +
        '<br>' + (ratingDead
          ? t('Your rating hit zero — cheating emptied your shop. Try fair choices!', 'درجہ بندی صفر ہو گئی — دھوکے نے دکان خالی کر دی۔ منصفانہ انتخاب آزمائیں!')
          : t('Close! Fair prices and kind service bring profit that lasts. Try again — nothing is lost.', 'قریب! مناسب قیمت اور مہربان خدمت پائیدار منافع لاتی ہے۔ دوبارہ کوشش کریں — کچھ ضائع نہیں ہوا۔'));
      $('sq-next').style.display = 'none';
      $('sq-again').textContent = t('Try again', 'دوبارہ کوشش کریں');
    }
    done.classList.remove('hidden');
    renderMap(); renderHead();
  }

  $('sq-next').onclick = function () { if (level < MAX) { level++; save('current', level); startLevel(); } };
  $('sq-again').onclick = function () { startLevel(); };
  $('sq-restart').onclick = function () { startLevel(); };
  startLevel();
})();
