/* Creator Quest — Wisely Arcade
   An original video-channel tycoon game. One engine, two editions:
   English (window.CREATOR_LANG='en') and Urdu ('ur').
   100 levels; each level you publish one video through 3 decisions.
   Lesson: consistency and trust grow an audience — shortcuts and copying kill it. */
(function () {
  'use strict';
  var LANG = (typeof window !== 'undefined' && window.CREATOR_LANG === 'ur') ? 'ur' : 'en';
  var UR = LANG === 'ur';
  var P = UR ? 'wa_creatoru_' : 'wa_creator_';
  var MAX = 100;

  function t(en, ur) { return UR ? ur : en; }

  /* ---------- content pools: q = quality 2 best, 1 ok, 0 shortcut ---------- */
  // Step 1: topic choices. Each set has one strong, one okay, one weak topic.
  var TOPICS = [
    [{e:'Teach a drawing trick you practised all week',u:'وہ ڈرائنگ ترکیب سکھائیں جس کی آپ نے سارا ہفتہ مشق کی',q:2},{e:'Film whatever is nearby, no plan',u:'بغیر منصوبے کے جو سامنے ہو فلمائیں',q:1},{e:'Copy a famous creator\u2019s exact video',u:'مشہور کریئیٹر کی ویڈیو کی ہو بہو نقل کریں',q:0}],
    [{e:'Answer a question your viewers keep asking',u:'وہ سوال جواب دیں جو ناظرین بار بار پوچھتے ہیں',q:2},{e:'Talk about your day for 20 minutes',u:'اپنے دن کے بارے میں 20 منٹ بات کریں',q:1},{e:'Pretend something shocking happened',u:'جھوٹا دکھاوا کریں کہ کچھ چونکا دینے والا ہوا',q:0}],
    [{e:'Build a small robot and show each step',u:'چھوٹا روبوٹ بنائیں اور ہر قدم دکھائیں',q:2},{e:'Unbox a toy slowly, saying little',u:'کھلونا آہستہ کھولیں، کم بولیں',q:1},{e:'Use someone else\u2019s clips as your video',u:'کسی اور کی کلپس اپنی ویڈیو بنا لیں',q:0}],
    [{e:'Cook a family recipe with clear steps',u:'خاندانی ترکیب صاف قدموں کے ساتھ بنائیں',q:2},{e:'Film lunch with no explanation',u:'بغیر بتائے دوپہر کا کھانا فلمائیں',q:1},{e:'Claim a magic trick is real magic',u:'دعویٰ کریں کہ جادو کا کرتب اصل جادو ہے',q:0}],
    [{e:'Review a book you truly finished',u:'وہ کتاب بتائیں جو آپ نے واقعی ختم کی',q:2},{e:'Read the back cover out loud',u:'کتاب کا پچھلا صفحہ زور سے پڑھیں',q:1},{e:'Say a book is amazing without reading it',u:'بغیر پڑھے کہیں کتاب کمال کی ہے',q:0}],
    [{e:'Show how you fixed a broken toy',u:'دکھائیں ٹوٹا کھلونا کیسے ٹھیک کیا',q:2},{e:'Shake the toy and laugh',u:'کھلونا ہلائیں اور ہنسیں',q:1},{e:'Break a toy on purpose for views',u:'ویوز کے لیے جان بوجھ کر کھلونا توڑیں',q:0}],
    [{e:'Teach 5 Urdu words with funny examples',u:'5 اردو الفاظ مزے دار مثالوں سے سکھائیں',q:2},{e:'List words with no examples',u:'مثالوں کے بغیر الفاظ گنائیں',q:1},{e:'Mock how other people speak',u:'دوسروں کے بولنے کا مذاق اڑائیں',q:0}],
    [{e:'Plant a seed and film day one honestly',u:'بیج بوئیں اور پہلا دن سچائی سے فلمائیں',q:2},{e:'Film a plant sitting still',u:'پودے کو ساکت فلمائیں',q:1},{e:'Fake a month of growth in one day',u:'ایک دن میں مہینے کی بڑھوتری کا جھوٹ دکھائیں',q:0}]
  ];
  // Step 2: title + thumbnail
  var TITLES = [
    [{e:'Clear title: \u201CHow to Draw a Cat in 5 Steps\u201D + real drawing thumbnail',u:'صاف عنوان: "5 قدموں میں بلی کیسے بنائیں" + اصل ڈرائنگ والی تصویر',q:2},{e:'Vague title: \u201CMy New Video\u201D + blurry thumbnail',u:'دھندلا عنوان: "میری نئی ویڈیو" + دھندلی تصویر',q:1},{e:'Clickbait: \u201CYOU WON\u2019T BELIEVE THIS!!!\u201D + shocked face',u:'کلک بیٹ: "آپ یقین نہیں کریں گے!!!" + حیران چہرہ',q:0}],
    [{e:'Honest title naming exactly what viewers learn',u:'ایماندار عنوان جو بتائے ناظرین کیا سیکھیں گے',q:2},{e:'Title in ALL CAPS with ten exclamation marks',u:'بڑے حروف میں عنوان، دس فجائیہ نشان',q:1},{e:'Title promises a prize you will not give',u:'عنوان میں انعام کا وعدہ جو نہیں دیں گے',q:0}],
    [{e:'Thumbnail shows the finished result, big and bright',u:'تصویر میں تیار نتیجہ، بڑا اور روشن',q:2},{e:'Thumbnail is a dark screenshot mid-video',u:'تصویر ویڈیو کے بیچ کا اندھیرا منظر',q:1},{e:'Thumbnail shows something not in the video',u:'تصویر میں وہ چیز جو ویڈیو میں ہے ہی نہیں',q:0}],
    [{e:'Short title a kid can read in 3 seconds',u:'چھوٹا عنوان جو بچہ 3 سیکنڈ میں پڑھ لے',q:2},{e:'Very long title that gets cut off',u:'بہت لمبا عنوان جو کٹ جاتا ہے',q:1},{e:'Title copies a bigger channel word for word',u:'عنوان بڑے چینل کا لفظ بہ لفظ نقل',q:0}]
  ];
  // Step 3 by band: community / copyright / sponsor / energy / crisis
  var MOMENTS_EARLY = [
    [{e:'A kind comment arrives — thank them and pin it',u:'اچھا تبصرہ آیا — شکریہ کہیں اور اوپر لگائیں',q:2},{e:'Ignore all comments',u:'تمام تبصروں کو نظر انداز کریں',q:1},{e:'Argue with a viewer in the comments',u:'تبصروں میں ناظر سے بحث کریں',q:0}],
    [{e:'A viewer asks a question — answer it in a comment',u:'ناظر نے سوال پوچھا — تبصرے میں جواب دیں',q:2},{e:'Answer with only an emoji',u:'صرف ایموجی سے جواب دیں',q:1},{e:'Delete every question so you look perfect',u:'ہر سوال مٹا دیں تاکہ کامل لگیں',q:0}],
    [{e:'Use music you made yourself',u:'اپنی بنائی ہوئی موسیقی استعمال کریں',q:2},{e:'Use no music at all',u:'کوئی موسیقی نہ لگائیں',q:1},{e:'Use a famous song without permission',u:'مشہور گانا بغیر اجازت لگا دیں',q:0}],
    [{e:'Credit the friend who helped you film',u:'فلم بنانے میں مدد کرنے والے دوست کا نام لیں',q:2},{e:'Say nothing about your helper',u:'مددگار کا ذکر نہ کریں',q:1},{e:'Claim you did everything alone',u:'دعویٰ کریں سب اکیلے کیا',q:0}]
  ];
  var MOMENTS_PRO = [
    [{e:'A brand offers money — say clearly \u201Cthis is an ad\u201D',u:'برانڈ پیسے دے — صاف کہیں "یہ اشتہار ہے"',q:2},{e:'Mention the brand quietly at the end',u:'آخر میں آہستہ سے برانڈ کا ذکر کریں',q:1},{e:'Hide that it is an ad and praise it as your own idea',u:'چھپائیں کہ اشتہار ہے اور اپنی رائے کہہ کر تعریف کریں',q:0}],
    [{e:'You feel tired — rest today, post tomorrow',u:'تھکاوٹ ہے — آج آرام، کل پوسٹ کریں',q:2},{e:'Post a short honest update instead',u:'اس کے بجائے چھوٹی سچی خبر پوسٹ کریں',q:1},{e:'Force an all-night edit and snap at viewers',u:'ساری رات زبردستی ایڈٹ کریں اور ناظرین پر غصہ کریں',q:0}],
    [{e:'Copyright warning arrives — remove the clip and learn',u:'کاپی رائٹ وارننگ آئی — کلپ ہٹائیں اور سیکھیں',q:2},{e:'Leave it and hope nobody notices',u:'چھوڑ دیں، امید کریں کوئی نہ دیکھے',q:1},{e:'Re-upload the same clip on a second channel',u:'وہی کلپ دوسرے چینل پر دوبارہ لگا دیں',q:0}],
    [{e:'A rude comment appears — hide it calmly, stay kind',u:'بدتمیز تبصرہ آیا — سکون سے چھپائیں، مہربان رہیں',q:2},{e:'Read it out loud and laugh at the person',u:'زور سے پڑھیں اور اس شخص پر ہنسیں',q:1},{e:'Tell your viewers to attack that person',u:'ناظرین کو کہیں اس شخص پر حملہ کریں',q:0}]
  ];
  var MOMENTS_MASTER = [
    [{e:'Big launch day — thank your community by name',u:'بڑا لانچ دن — اپنی کمیونٹی کا نام لے کر شکریہ کہیں',q:2},{e:'Post and go silent for a week',u:'پوسٹ کر کے ہفتہ خاموش رہیں',q:1},{e:'Buy fake subscribers to look famous',u:'مشہور لگنے کے لیے جعلی سبسکرائبر خریدیں',q:0}],
    [{e:'A mistake slips into the video — pin a correction',u:'ویڈیو میں غلطی رہ گئی — درستگی اوپر لگا دیں',q:2},{e:'Hope nobody spots the mistake',u:'امید کریں کوئی غلطی نہ پکڑے',q:1},{e:'Delete the video and deny it existed',u:'ویڈیو مٹا کر انکار کر دیں کہ تھی ہی نہیں',q:0}],
    [{e:'A young fan asks for help — point them to a parent/teacher',u:'چھوٹا مداح مدد مانگے — والدین/استاد کی طرف بھیجیں',q:2},{e:'Ignore the message',u:'پیغام نظر انداز کریں',q:1},{e:'Ask the fan for personal details',u:'مداح سے ذاتی معلومات مانگیں',q:0}],
    [{e:'Golden Play Button day — celebrate the honest road',u:'سنہرا پلے بٹن دن — ایماندار سفر کا جشن منائیں',q:2},{e:'Celebrate alone without thanking viewers',u:'ناظرین کا شکریہ کیے بغیر اکیلے جشن منائیں',q:1},{e:'Sell the award story as a fake giveaway',u:'ایوارڈ کی کہانی جعلی انعام بنا کر بیچیں',q:0}]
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
    var rand = rng(level * 7919 + 13);
    var band = bandOf(level);
    var topic = TOPICS[Math.floor(rand() * TOPICS.length)];
    var title = TITLES[Math.floor(rand() * TITLES.length)];
    var pool = band <= 1 ? MOMENTS_EARLY : band === 2 ? MOMENTS_PRO : MOMENTS_MASTER;
    var moment = pool[Math.floor(rand() * pool.length)];
    var steps = [
      { kind: 'topic', options: shuffled(topic, rand) },
      { kind: 'title', options: shuffled(title, rand) },
      { kind: 'moment', options: shuffled(moment, rand) }
    ];
    // subscriber target for this video grows with level
    var target = Math.round(10 + level * level * 0.9);
    var baseViews = Math.round(120 + level * 55);
    return { level: level, band: band, steps: steps, target: target, baseViews: baseViews };
  }

  /* Pure scoring: qualities = [q1,q2,q3] each 0..2 */
  function score(level, qualities) {
    var task = makeTask(level);
    var sum = qualities[0] + qualities[1] + qualities[2];
    var shortcuts = qualities.filter(function (q) { return q === 0; }).length;
    // clickbait inflates views but not loyal subscribers
    var views = Math.round(task.baseViews * (0.55 + sum * 0.22 + shortcuts * 0.35));
    var subs = Math.round(task.target * (0.25 + sum * 0.17 - shortcuts * 0.12));
    var trustDelta = sum * 2 - shortcuts * 9 - 4; // best +8, all-shortcut -31
    var pass = subs >= task.target * 0.75;
    var stars = !pass ? 0 : sum >= 6 ? 3 : sum >= 4 ? 2 : 1;
    return { views: views, subs: Math.max(0, subs), trustDelta: trustDelta, pass: pass, stars: stars, target: task.target, sum: sum };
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
  var subs = load('subs', 0);
  var trust = load('trust', 70);
  var stepIdx = 0, qualities = [], task = null, trustBefore = trust;

  var STEP_Q = [
    [t('🎬 Step 1: Choose your video topic', '🎬 قدم 1: ویڈیو کا موضوع چنیں')],
    [t('🖼️ Step 2: Choose title + thumbnail', '🖼️ قدم 2: عنوان اور تصویر چنیں')],
    [t('💬 Step 3: A community moment…', '💬 قدم 3: کمیونٹی کا لمحہ…')]
  ];

  function fmt(n) { return n.toLocaleString(UR ? 'ur-PK' : 'en-US'); }
  function hearts() {
    var full = Math.round(trust / 20), s = '';
    for (var i = 0; i < 5; i++) s += i < full ? '❤️' : '🤍';
    return s;
  }
  function totalStars() { return Object.keys(starsMap).reduce(function (a, k) { return a + starsMap[k]; }, 0); }

  function renderMap() {
    var map = $('cq-map'); map.innerHTML = '';
    for (var i = 1; i <= MAX; i++) {
      (function (i) {
        var b = document.createElement('button');
        b.className = 'cq-lvl' + (i === level ? ' cq-cur' : starsMap[i] ? ' cq-done' : i > unlocked ? ' cq-lock' : '');
        b.innerHTML = i + (starsMap[i] ? '<small>' + '★'.repeat(starsMap[i]) + '</small>' : '');
        b.disabled = i > unlocked;
        b.onclick = function () { level = i; save('current', level); startLevel(); };
        map.appendChild(b);
      })(i);
    }
  }

  function renderHead() {
    $('cq-level-now').textContent = level;
    $('cq-progress-note').textContent = t(
      '👥 ' + fmt(subs) + ' subscribers · Trust ' + hearts() + ' (' + trust + ')',
      '👥 ' + fmt(subs) + ' سبسکرائبر · اعتماد ' + hearts() + ' (' + trust + ')');
    $('cq-round').textContent = Math.min(3, stepIdx + 1) + ' / 3';
    $('cq-score').textContent = totalStars();
    $('cq-best').textContent = starsMap[level] ? '★'.repeat(starsMap[level]) : '—';
  }

  function startLevel() {
    task = makeTask(level); stepIdx = 0; qualities = []; trustBefore = trust;
    $('cq-done').classList.add('hidden');
    $('cq-msg').textContent = '';
    renderMap(); renderHead(); renderStep();
  }

  function renderStep() {
    renderHead();
    var stage = $('cq-stage'); stage.innerHTML = '';
    var head = document.createElement('div'); head.className = 'cq-channel';
    head.innerHTML = '<span class="cq-avatar">🎥</span><div><strong>' +
      t('Your Channel', 'آپ کا چینل') + '</strong><br><small>' +
      t('Goal: gain ' + fmt(task.target) + ' new subscribers with this video', 'ہدف: اس ویڈیو سے ' + fmt(task.target) + ' نئے سبسکرائبر حاصل کریں') +
      '</small></div>';
    stage.appendChild(head);
    var q = document.createElement('p'); q.className = 'cq-q'; q.textContent = STEP_Q[stepIdx][0];
    stage.appendChild(q);
    var wrap = document.createElement('div'); wrap.className = 'cq-choices';
    task.steps[stepIdx].options.forEach(function (opt) {
      var b = document.createElement('button');
      b.className = 'cq-choice'; b.textContent = UR ? opt.u : opt.e;
      b.onclick = function () { choose(opt, b); };
      wrap.appendChild(b);
    });
    stage.appendChild(wrap);
  }

  function choose(opt, btn) {
    qualities.push(opt.q);
    btn.classList.add(opt.q === 2 ? 'cq-right' : opt.q === 0 ? 'cq-wrong' : 'cq-ok');
    var all = document.querySelectorAll('.cq-choice');
    all.forEach(function (x) { x.disabled = true; });
    $('cq-msg').textContent = opt.q === 2
      ? t('🌟 Great creator choice!', '🌟 بہترین کریئیٹر انتخاب!')
      : opt.q === 1 ? t('😐 That works, but it is not your best.', '😐 چل جائے گا، مگر بہترین نہیں۔')
      : t('⚠️ Shortcut! Views may jump, but trust will fall…', '⚠️ شارٹ کٹ! ویوز بڑھ سکتے ہیں، مگر اعتماد گرے گا…');
    setTimeout(function () {
      stepIdx++;
      if (stepIdx < 3) { $('cq-msg').textContent = ''; renderStep(); }
      else finish();
    }, 950);
  }

  function finish() {
    var r = score(level, qualities);
    var newTrust = Math.max(0, Math.min(100, trust + r.trustDelta));
    var trustDead = newTrust <= 0;
    var pass = r.pass && !trustDead;
    var done = $('cq-done');
    if (pass) {
      subs += r.subs; trust = newTrust;
      if (!starsMap[level] || r.stars > starsMap[level]) starsMap[level] = r.stars;
      if (level >= unlocked && level < MAX) unlocked = level + 1;
      save('subs', subs); save('trust', trust); save('stars', starsMap); save('unlocked', unlocked);
      $('cq-done-title').textContent = '🎉 Level ' + level + ' Complete!' + (UR ? ' لیول مکمل!' : '');
      $('cq-done-stats').innerHTML =
        '👀 ' + fmt(r.views) + t(' views', ' ویوز') + ' · 👥 +' + fmt(r.subs) + t(' subscribers', ' سبسکرائبر') +
        '<br>' + t('Trust ', 'اعتماد ') + hearts() + ' (' + trust + ')' +
        '<br>' + '⭐'.repeat(r.stars) +
        (level === MAX ? '<br>🏆 ' + t('The Golden Play Button is yours — earned honestly!', 'سنہرا پلے بٹن آپ کا — ایمانداری سے کمایا!') : '');
      $('cq-next').style.display = level < MAX ? '' : 'none';
      $('cq-next').textContent = t('Next level →', 'اگلا لیول ←');
      $('cq-again').textContent = t('Play again', 'دوبارہ کھیلیں');
    } else {
      trust = trustBefore; // kind retry: trust restored, nothing lost
      $('cq-done-title').textContent = t('📉 Not this time', '📉 اس بار نہیں');
      $('cq-done-stats').innerHTML =
        '👀 ' + fmt(r.views) + t(' views', ' ویوز') + ' · 👥 +' + fmt(r.subs) + ' / ' + fmt(r.target) + t(' subscribers', ' سبسکرائبر') +
        '<br>' + (trustDead
          ? t('Trust hit zero — shortcuts emptied your channel. Try honest choices!', 'اعتماد صفر ہو گیا — شارٹ کٹ نے چینل خالی کر دیا۔ ایماندار انتخاب آزمائیں!')
          : t('Close! Clear, honest choices bring loyal subscribers. Try again — nothing is lost.', 'قریب! صاف، ایماندار انتخاب وفادار سبسکرائبر لاتے ہیں۔ دوبارہ کوشش کریں — کچھ ضائع نہیں ہوا۔'));
      $('cq-next').style.display = 'none';
      $('cq-again').textContent = t('Try again', 'دوبارہ کوشش کریں');
    }
    done.classList.remove('hidden');
    renderMap(); renderHead();
  }

  $('cq-next').onclick = function () { if (level < MAX) { level++; save('current', level); startLevel(); } };
  $('cq-again').onclick = function () { startLevel(); };
  $('cq-restart').onclick = function () { startLevel(); };
  startLevel();
})();
