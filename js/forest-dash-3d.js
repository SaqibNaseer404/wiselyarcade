/* Forest Dash 3D v8 (graphics wave 3, clarity pass) — bright daylight sky
   grades, far/light fog, anisotropy 16/8/2, big navy trail + hurdle signs,
   lane guides, detailed geometry, and a ⚙ Auto/High/Medium/Low quality
   toggle (Auto = Medium on mobile; pixel ratio 2/1.5/1, shadows gated).
   VISUALS ONLY: gameplay, levels, saves, difficulty unchanged from v7.
   Forest Dash 3D v7 — real-time 3D endless runner (Three.js).
   v7 "poster" pass: the world rebuilt to match the game's poster art —
   a kid in a GREEN HOOD running through a magical glowing forest.
   Twisted ancient trees (stacked, bent bark segments), teal-and-gold
   light grade, fake god-ray shafts through the canopy, a dense ambient
   firefly field, glowing mushroom clusters at tree bases, dappled light
   spots on the trail, and the runner rebuilt as the poster kid (green
   hood + short cloak, warm brown tunic, leather satchel).
   VISUALS ONLY: every gameplay function (physics, hitboxes, scoring,
   speed curve, spawns, storage) is byte-identical to v6.
   v6 "grown-up graphics" pass (Apex GP treatment): photo textures from
   ambientCG (CC0) — dirt trail, bark, grass — ACES tone mapping + sRGB,
   pines rebuilt from layered foliage blobs (no more cones), a two-segment
   runner with knees/elbows, per-level sky grading from golden morning to
   deep dusk, dust puffs at the runner's feet, dark-glass pro UI.
   VISUALS ONLY: gameplay, hitboxes, scoring and speed curve are
   byte-identical to v5.
   Levels: each mountain reached unlocks a deeper, darker, faster forest.
   Fog is kept light so hurdles stay readable even at full speed.
   Lesson: keep going — every obstacle passes. */
(function () {
  'use strict';

  var canvas = document.getElementById('dash');
  var elScore = document.getElementById('f-score');
  var elFlies = document.getElementById('f-flies');
  var elBest = document.getElementById('f-best');
  var elMtn = document.getElementById('f-mtn');
  var elLevel = document.getElementById('f-level');
  var overBox = document.getElementById('f-over');
  var overStats = document.getElementById('f-over-stats');
  var startBox = document.getElementById('f-start');
  var BEST_KEY = 'fd3d_best';

  function showBest(v) { elBest.textContent = v > 0 ? v : '—'; }

  var best = 0;
  try { best = parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) {}

  // ---- 100-level campaign: each run starts at your campaign level.
  // Reach the mountain once to clear it. Stars by fireflies caught on the
  // clearing leg: 10+ = 3 stars, 5+ = 2 stars, clear = 1 star.
  var MAX_LEVEL = 100;
  var camp = 1, campUnlocked = 1, campStars = {}, clearedThisRun = false, pendingNext = false, levelFliesStart = 0;
  try {
    camp = parseInt(localStorage.getItem('wa_fd_current') || '1', 10) || 1;
    campUnlocked = parseInt(localStorage.getItem('wa_fd_unlocked') || '1', 10) || 1;
    campStars = JSON.parse(localStorage.getItem('wa_fd_stars') || '{}') || {};
  } catch (e) {}
  if (camp < 1) camp = 1; if (camp > MAX_LEVEL) camp = MAX_LEVEL;
  if (campUnlocked < camp) campUnlocked = camp; if (campUnlocked > MAX_LEVEL) campUnlocked = MAX_LEVEL;
  function saveCampaign() {
    try {
      localStorage.setItem('wa_fd_current', String(camp));
      localStorage.setItem('wa_fd_unlocked', String(campUnlocked));
      localStorage.setItem('wa_fd_stars', JSON.stringify(campStars));
    } catch (e) {}
  }
  function tierName(l) { return l <= 15 ? 'Sunny trails' : l <= 35 ? 'Deeper woods' : l <= 55 ? 'Misty heights' : l <= 75 ? 'Thunder country' : l <= 90 ? 'Storm peaks' : 'Legend of the forest'; }
  function buildMap() {
    var map = document.getElementById('f-map'); if (!map) return;
    map.innerHTML = '';
    for (var l = 1; l <= MAX_LEVEL; l++) {
      (function (l) {
        var b = document.createElement('button');
        b.type = 'button';
        if (campStars[l] != null && l !== camp) { b.className = 'fd-lvl fd-done'; b.textContent = l + (campStars[l] >= 3 ? ' ⭐' : ''); }
        else if (l === camp) { b.className = 'fd-lvl fd-cur'; b.textContent = l; }
        else if (l <= campUnlocked) { b.className = 'fd-lvl'; b.textContent = l; }
        else { b.className = 'fd-lvl fd-lock'; b.textContent = '🔒'; }
        b.disabled = l > campUnlocked;
        b.setAttribute('aria-label', 'Level ' + l);
        b.addEventListener('click', function () {
          if (l <= campUnlocked && state !== 'playing') { camp = l; saveCampaign(); level = camp; cfg = levelConfig(camp); applyTheme(cfg); elLevel.textContent = camp; buildMap(); }
        });
        map.appendChild(b);
      })(l);
    }
    var ln = document.getElementById('f-level-now'); if (ln) ln.textContent = camp;
    var pn = document.getElementById('f-progress-note');
    if (pn) { var dc = 0; for (var k in campStars) dc++; pn.textContent = tierName(camp) + ' · ' + dc + ' of 100 levels completed'; }
  }
  showBest(best);

  /* ---------------- v5: auto quality scaling — weak phones stay smooth ----------------
     High-graphics look comes from art direction (lighting, color, texture), not
     raw GPU power. The pipeline stays light: we scale pixel ratio, shadow
     resolution and particle counts to the device. No post-processing anywhere. */
  var IS_MOBILE = /Mobi|Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '') ||
                  (window.innerWidth || 420) < 700;
  /* v8: ⚙ quality toggle — Auto (Medium on mobile, High on desktop) /
     High / Medium / Low. Counts are built once at High and gated by draw
     range / visibility in applyQuality(), so cycling never rebuilds. */
  var Q_MODES = ['Auto', 'High', 'Medium', 'Low'];
  var qMode = 'Auto';
  try { var _qm = localStorage.getItem('wa_fd_quality'); if (Q_MODES.indexOf(_qm) >= 0) qMode = _qm; } catch (e) {}
  function qEffective() { return qMode === 'Auto' ? (IS_MOBILE ? 'Medium' : 'High') : qMode; }
  var QT = qEffective() === 'High' ? 'high' : qEffective() === 'Medium' ? 'med' : 'low';
  var Q_PIXEL_RATIO = 1, Q_SHADOW = 1024, Q_ANISO = 8;
  var Q_AA = true;
  var Q_DUST = 130, Q_FLIES = 26, Q_LEAVES = 42;

  if (!window.THREE) {
    startBox.querySelector('p').textContent = 'Sorry — your browser could not load the 3D engine. Try a recent Chrome, Safari, or Firefox.';
    document.getElementById('f-play').style.display = 'none';
    return;
  }

  /* ---------------- Levels: light haze only, hurdles always readable ---------------- */
  var LEVELS = [
    { name: 'Sunny Grove',    leg: 800,  speed: 9,  max: 16, near: 26, far: 20, bushes: 16, tufts: 26, fog: 0xd4e9f5, fogNear: 55, fogFar: 240, grass: 0x69b45e, gap: 26 },
    { name: 'Deep Woods',     leg: 900,  speed: 13, max: 20, near: 34, far: 26, bushes: 24, tufts: 38, fog: 0xc6dfee, fogNear: 48, fogFar: 215, grass: 0x5aa855, gap: 22 },
    { name: 'Misty Pines',    leg: 1000, speed: 16, max: 24, near: 40, far: 30, bushes: 30, tufts: 48, fog: 0xc2d2dc, fogNear: 42, fogFar: 195, grass: 0x4f9c50, gap: 19 },
    { name: 'Thunder Forest', leg: 1100, speed: 19, max: 28, near: 46, far: 34, bushes: 36, tufts: 56, fog: 0xb4c3d4, fogNear: 38, fogFar: 180, grass: 0x47924c, gap: 16 }
  ];
  function levelConfig(n) { // n = 1-based; scales endlessly past the named levels
    var i = Math.min(n, LEVELS.length) - 1;
    var c = LEVELS[i];
    if (n <= LEVELS.length) return c;
    var extra = n - LEVELS.length;
    var late = Math.max(0, n - 20); // toughness pass: zero effect at or below L20
    return {
      name: c.name + ' +' + extra,
      leg: Math.min(2200 + late * 25, c.leg + extra * 60 + late * 25),
      speed: Math.min(30 + Math.min(6, late * 0.1), c.speed + extra * 2), max: Math.min(34 + Math.min(8, late * 0.15), c.max + extra * 2),
      near: c.near, far: c.far, bushes: c.bushes, tufts: c.tufts,
      fog: c.fog, fogNear: c.fogNear, fogFar: c.fogFar, grass: c.grass,
      gap: Math.max(12 - Math.min(3, Math.floor(late / 25)), c.gap - extra)
    };
  }

  /* ---------------- Renderer / scene / camera ---------------- */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: Q_AA });
  } catch (e) {
    startBox.querySelector('p').textContent = 'Sorry — 3D could not start on this device.';
    document.getElementById('f-play').style.display = 'none';
    return;
  }
  renderer.setPixelRatio(Q_PIXEL_RATIO);
  renderer.shadowMap.enabled = true; // v8: gated in applyQuality()
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // v6: cinematic output — sRGB + ACES filmic tone mapping (Apex treatment)
  if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
  if (THREE.ACESFilmicToneMapping !== undefined) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16; // v8: bright daylight
  }

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd4e9f5);
  scene.fog = new THREE.Fog(0xd4e9f5, 55, 240);

  /* ---- Round 1: gradient sky dome (pastel dawn) + glow texture helper ---- */
  function makeGlowTexture(inner, outer) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  /* v5: subtle speckle texture — flat colors become "dirt" and "grass".
     One 256x256 canvas, tiled; far cheaper than real textures. */
  function makeNoiseTexture(base, speckA, speckB, count) {
    var c = document.createElement('canvas');
    c.width = c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = base;
    x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < (count || 900); i++) {
      x.fillStyle = Math.random() < 0.5 ? speckA : speckB;
      x.globalAlpha = 0.22 + Math.random() * 0.3;
      var s = 1 + Math.random() * 3;
      x.fillRect(Math.random() * 256, Math.random() * 256, s, s);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  /* v6: per-level sky gradients — the run arcs from golden morning to deep
     dusk. One small canvas texture per level, swapped in applyTheme. */
  function makeSkyTexture(stops) {
    var sc = document.createElement('canvas');
    sc.width = 2; sc.height = 256;
    var sx = sc.getContext('2d');
    var g = sx.createLinearGradient(0, 0, 0, 256);
    for (var si = 0; si < stops.length; si++) g.addColorStop(stops[si][0], stops[si][1]);
    sx.fillStyle = g;
    sx.fillRect(0, 0, 2, 256);
    var t = new THREE.CanvasTexture(sc);
    if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  /* v7: poster grade — deep teal up top melting into warm gold at the
     horizon, keeping the morning -> dusk arc across levels */
  var SKY_TEX = [
    makeSkyTexture([[0, '#2E7FD9'], [0.42, '#6FB6EC'], [0.7, '#BFE3F7'], [0.88, '#FFF3C4'], [1, '#FFF8DC']]),
    makeSkyTexture([[0, '#2A74C9'], [0.42, '#63A8E4'], [0.7, '#AEDCF2'], [0.88, '#FFEFC0'], [1, '#FFF6D8']]),
    makeSkyTexture([[0, '#3A6FB8'], [0.4, '#7FA8D8'], [0.68, '#C9C9A8'], [0.88, '#FFC98A'], [1, '#FFE3B0']]),
    makeSkyTexture([[0, '#2C4E86'], [0.4, '#5E7FB0'], [0.68, '#B08A72'], [0.88, '#F59A5C'], [1, '#FFC98C']])
  ];
  /* v8: bright daylight light grade per level (visual only) */
  var SKY_GRADE = [
    { sun: 0xfff2d0, sunI: 1.25, hemiI: 0.95, disc: 0xfff0b0, flyGlow: 1.1 },
    { sun: 0xffedb8, sunI: 1.18, hemiI: 0.9, disc: 0xffe9a3, flyGlow: 1.25 },
    { sun: 0xffc98a, sunI: 1.1, hemiI: 0.8, disc: 0xffb066, flyGlow: 1.55 },
    { sun: 0xffa866, sunI: 1.0, hemiI: 0.7, disc: 0xff9a4d, flyGlow: 1.9 }
  ];
  var flyGlow = 1;
  var skyDomeMat = new THREE.MeshBasicMaterial({
    map: SKY_TEX[0],
    side: THREE.BackSide, fog: false, depthWrite: false
  });
  var skyDome = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16), skyDomeMat);
  skyDome.renderOrder = -10;
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  var camera = new THREE.PerspectiveCamera(58, 2, 0.1, 500);
  camera.position.set(0, 4.4, 8.2);
  camera.lookAt(0, 1.4, -10);

  // v7 poster light: warm gold key from the sun side, teal ambient bounce
  var hemi = new THREE.HemisphereLight(0xd8f0ff, 0x4a8a4a, 0.95);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffecc8, 1.0);
  sun.position.set(16, 30, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(Q_SHADOW, Q_SHADOW);
  sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -32;
  sun.shadow.camera.far = 100;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target); // v6: shadow camera tracks the runner
  var fill = new THREE.DirectionalLight(0xbfe3ff, 0.35); // v7: teal bounce from the canopy
  fill.position.set(-12, 18, -6);
  scene.add(fill);
  // v5: soft rim light from behind-left — gives the runner and trees edge
  // definition (the "high-graphics" look) for almost zero GPU cost
  // v7: rim warmed to gold so edges catch the poster glow
  var rim = new THREE.DirectionalLight(0xffd9a0, 0.42);
  rim.position.set(-8, 10, -20);
  scene.add(rim);

  function resize() {
    var w = canvas.clientWidth || 420;
    var h = canvas.clientHeight || Math.round(w * 1.52);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  /* ---------------- Rich, realistic materials ---------------- */
  // v5: ground and path get subtle canvas speckle textures (tiled) instead of
  // flat colors — the single biggest "high graphics" win for ~zero GPU cost.
  // Grass texture is luminance-only (near-white) so the per-level color tint
  // in applyTheme keeps working exactly as before.
  var grassTex = makeNoiseTexture('#ffffff', '#dfe8df', '#f4faf4', 1100);
  grassTex.repeat.set(30, 30);
  var pathTex = makeNoiseTexture('#d9b47c', '#c49a63', '#e8c78f', 800);
  pathTex.repeat.set(2, 42);
  if (THREE.sRGBEncoding !== undefined) { grassTex.encoding = THREE.sRGBEncoding; pathTex.encoding = THREE.sRGBEncoding; }
  grassTex.anisotropy = pathTex.anisotropy = 8;
  /* v6: authored hex colors are sRGB — convert them to linear so the sRGB
     output pass reproduces them faithfully instead of washing them out */
  function std(o) {
    if (o && typeof o.color === 'number') o.color = new THREE.Color(o.color).convertSRGBToLinear();
    return new THREE.MeshStandardMaterial(o);
  }
  function lam(o) {
    if (o && typeof o.color === 'number') o.color = new THREE.Color(o.color).convertSRGBToLinear();
    return new THREE.MeshLambertMaterial(o);
  }
  var M = {
    grass: std({ color: 0xffffff, map: grassTex, roughness: 1, metalness: 0 }),
    grassDark: std({ color: 0x3f7d38, roughness: 1, metalness: 0 }),
    path: std({ color: 0xffffff, map: pathTex, roughness: 1, metalness: 0 }),
    pathEdge: std({ color: 0x9a7d58, map: pathTex, roughness: 1, metalness: 0 }),
    trunk: std({ color: 0xffffff, roughness: 1, metalness: 0 }),
    trunkDark: std({ color: 0xbcae9f, roughness: 1, metalness: 0 }),
    /* v7: canopy palette pushed teal-green to match the poster forest */
    pine: std({ color: 0x2a8a5c, roughness: 1, metalness: 0, flatShading: true }),
    pine2: std({ color: 0x35a06c, roughness: 1, metalness: 0, flatShading: true }),
    pine3: std({ color: 0x1f6b4a, roughness: 1, metalness: 0, flatShading: true }),
    pineTip: std({ color: 0x5cc984, roughness: 1, metalness: 0, flatShading: true }),
    leaf: std({ color: 0x3aa876, roughness: 1, metalness: 0, flatShading: true }),
    leaf2: std({ color: 0x2a8a62, roughness: 1, metalness: 0, flatShading: true }),
    leafLit: std({ color: 0x7ad492, roughness: 1, metalness: 0, flatShading: true }),
    bush: std({ color: 0x3a9e66, roughness: 1, metalness: 0, flatShading: true }),
    tuft: std({ color: 0x3fa065, roughness: 1, metalness: 0 }),
    fern: std({ color: 0x2a7a52, roughness: 1, metalness: 0, side: THREE.DoubleSide }),
    treeline: std({ color: 0x3f7d68, roughness: 1, metalness: 0, flatShading: true }),
    /* v7 poster props: vines, deep-fog silhouette trees, moss */
    vine: std({ color: 0x1e5c3a, roughness: 1, metalness: 0 }),
    deepTree: std({ color: 0x24584c, roughness: 1, metalness: 0, flatShading: true }),
    moss: std({ color: 0x4fae62, roughness: 1, metalness: 0, flatShading: true }),
    rock: std({ color: 0x8d99a8, roughness: 0.95, metalness: 0, flatShading: true }),
    rockDark: std({ color: 0x646e7e, roughness: 0.95, metalness: 0, flatShading: true }),
    snow: std({ color: 0xffffff, roughness: 0.55, metalness: 0 }),
    wood: std({ color: 0xd8c6b2, roughness: 1, metalness: 0 }),
    branch: std({ color: 0xa08b76, roughness: 1, metalness: 0 }),
    cloud: lam({ color: 0xffffff, transparent: true, opacity: 0.92 }),
    sunDisc: new THREE.MeshBasicMaterial({ color: 0xffe9a3, fog: false }),
    fly: new THREE.MeshBasicMaterial({ color: 0xffe066 }),
    /* v7: the runner is the poster kid now — green hood, warm brown tunic,
       brown trousers and boots, leather satchel (was: teal shirt + pink cap) */
    skin: std({ color: 0xf2c49b, roughness: 0.75, metalness: 0 }),
    shirt: std({ color: 0x8a5a33, roughness: 0.85, metalness: 0 }),
    shirtDark: std({ color: 0x2e8b47, roughness: 0.85, metalness: 0 }),
    shorts: std({ color: 0x5d4630, roughness: 0.9, metalness: 0 }),
    pantsDark: std({ color: 0x4a3823, roughness: 0.9, metalness: 0 }),
    cap: std({ color: 0x2e8b47, roughness: 0.75, metalness: 0 }),
    cloak: std({ color: 0x256b3a, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
    hair: std({ color: 0x4a3423, roughness: 0.95, metalness: 0 }),
    shoe: std({ color: 0x6e4a2c, roughness: 0.65, metalness: 0 }),
    shoeAccent: std({ color: 0x3d2a18, roughness: 0.65, metalness: 0 }),
    pack: std({ color: 0x7a4a26, roughness: 0.85, metalness: 0 }),
    packDark: std({ color: 0x54331a, roughness: 0.85, metalness: 0 }),
    /* v7: scattered shrooms glow like the poster's — soft teal magic */
    shroomCap: std({ color: 0x37c8ae, roughness: 0.5, metalness: 0, emissive: 0x1a9c84, emissiveIntensity: 0.55 }),
    glowTeal: std({ color: 0x2fd8c0, roughness: 0.45, metalness: 0, emissive: 0x17bfa4, emissiveIntensity: 0.85 }),
    glowGold: std({ color: 0xffcf5e, roughness: 0.45, metalness: 0, emissive: 0xe8a91c, emissiveIntensity: 0.8 }),
    shroomStem: std({ color: 0xf3e6cf, roughness: 0.9, metalness: 0 }),
    warn: new THREE.MeshBasicMaterial({ color: 0xffd23f })
  };
  /* v6: photo textures (ambientCG, CC0) swapped onto materials when loaded;
     the canvas textures above stay as the instant fallback if a file 404s.
     Grass reuses Apex GP's already-live grass textures. */
  var ALL_TEX = []; // v8: every texture, for quality anisotropy 16/8/2
  var _texLoader = new THREE.TextureLoader();
  function loadPhoto(mat, colorFile, normalFile, rx, ry) {
    _texLoader.load('../images/textures/' + colorFile, function (ctex) {
      ctex.wrapS = ctex.wrapT = THREE.RepeatWrapping;
      ctex.repeat.set(rx, ry); ctex.anisotropy = Q_ANISO; ALL_TEX.push(ctex);
      if (THREE.sRGBEncoding !== undefined) ctex.encoding = THREE.sRGBEncoding;
      mat.map = ctex; mat.needsUpdate = true;
      if (normalFile) _texLoader.load('../images/textures/' + normalFile, function (ntex) {
        ntex.wrapS = ntex.wrapT = THREE.RepeatWrapping;
        ntex.repeat.set(rx, ry); ntex.anisotropy = Q_ANISO; ALL_TEX.push(ntex);
        mat.normalMap = ntex;
        mat.normalScale = new THREE.Vector2(1.0, 1.0);
        mat.needsUpdate = true;
      });
    });
  }
  loadPhoto(M.grass, 'grass-color.jpg', 'grass-normal.jpg', 30, 30);
  loadPhoto(M.path, 'forest-floor-color.jpg', 'forest-floor-normal.jpg', 2, 42);
  loadPhoto(M.pathEdge, 'forest-floor-color.jpg', 'forest-floor-normal.jpg', 1, 42);
  loadPhoto(M.trunk, 'bark-color.jpg', 'bark-normal.jpg', 1, 2);
  loadPhoto(M.trunkDark, 'bark-color.jpg', 'bark-normal.jpg', 1, 2);
  loadPhoto(M.wood, 'bark-color.jpg', 'bark-normal.jpg', 2, 1);
  loadPhoto(M.branch, 'bark-color.jpg', 'bark-normal.jpg', 1, 1);
  var PINES = [M.pine, M.pine2, M.pine3];
  var LEAVES = [M.leaf, M.leaf2, M.leafLit];
  var G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(0.5, 18, 14),
    cone: new THREE.ConeGeometry(0.5, 1, 14),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
    circle: new THREE.CircleGeometry(0.5, 20),
    ico: new THREE.IcosahedronGeometry(0.5, 1),
    dodec: new THREE.DodecahedronGeometry(0.5, 0),
    trunkGeo: new THREE.CylinderGeometry(0.3, 0.5, 1, 11),
    plane: new THREE.PlaneGeometry(1, 1)
  };
  function mesh(geo, mat, sx, sy, sz, shadow) {
    var m = new THREE.Mesh(geo, mat);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = shadow !== false;
    return m;
  }

  /* ---------------- Ground, path, sun, clouds ---------------- */
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), M.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -80;
  ground.receiveShadow = true;
  scene.add(ground);

  var path = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 280), M.path);
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.02, -80);
  path.receiveShadow = true;
  scene.add(path);
  // soft worn edges along the path
  [-4.1, 4.1].forEach(function (x) {
    var edge = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 280), M.pathEdge);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(x, 0.015, -80);
    edge.receiveShadow = true;
    scene.add(edge);
  });

  /* v8: bright lane guides — white edge lines + faint lane dividers so the
     three lanes read instantly at speed (pure decor, no hitbox change) */
  var laneMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  [-3.55, 3.55].forEach(function (lx) {
    var strip = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 280), laneMat);
    strip.rotation.x = -Math.PI / 2; strip.position.set(lx, 0.035, -80); scene.add(strip);
  });
  var laneMat2 = new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.4 });
  [-1.1, 1.1].forEach(function (lx) {
    var div = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 280), laneMat2);
    div.rotation.x = -Math.PI / 2; div.position.set(lx, 0.033, -80); scene.add(div);
  });

  var sunDisc = new THREE.Mesh(new THREE.CircleGeometry(7, 24), M.sunDisc);
  sunDisc.position.set(38, 34, -160);
  scene.add(sunDisc);
  // Round 1: additive sun glow sprite (skipped on low tier — one less overdraw)
  { var sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeGlowTexture('rgba(255,240,200,1)', 'rgba(255,240,200,0)'),
      blending: THREE.AdditiveBlending, fog: false, depthWrite: false,
      transparent: true, opacity: 0.9
    }));
    sunGlow.position.set(sunDisc.position.x, sunDisc.position.y, sunDisc.position.z);
    sunGlow.scale.set(52, 52, 1);
    scene.add(sunGlow);
  }

  var clouds = [];
  for (var ci = 0; ci < 7; ci++) {
    var cg = new THREE.Group();
    for (var cj = 0; cj < 4; cj++) {
      var puff = new THREE.Mesh(G.sphere, M.cloud);
      puff.castShadow = false;
      puff.scale.set(2.6 + Math.random() * 2, 1.5 + Math.random(), 1.6);
      puff.position.set(cj * 2.1 - 3.1 + Math.random(), Math.random() * 0.6, Math.random());
      cg.add(puff);
    }
    cg.position.set((Math.random() - 0.5) * 90, 15 + Math.random() * 9, -40 - Math.random() * 90);
    scene.add(cg);
    clouds.push(cg);
  }

  /* ---------------- The mountain (the goal) ---------------- */
  var mountain = new THREE.Group();
  var mBase = mesh(G.cone, M.rock, 62, 82, 62); mBase.position.y = 41; mountain.add(mBase);
  var mSnow = mesh(G.cone, M.snow, 22, 28, 22); mSnow.position.y = 76; mountain.add(mSnow);
  var mBase2 = mesh(G.cone, M.rockDark, 34, 48, 34); mBase2.position.set(34, 24, 8); mountain.add(mBase2);
  var mSnow2 = mesh(G.cone, M.snow, 12, 16, 12); mSnow2.position.set(34, 44, 8); mountain.add(mSnow2);
  var mBase3 = mesh(G.cone, M.rockDark, 26, 36, 26); mBase3.position.set(-32, 18, 10); mountain.add(mBase3);
  // v5: rock strata bands — layered look, two extra cones, zero animation cost
  var mStrata = mesh(G.cone, M.rockDark, 44, 9, 44, false); mStrata.position.y = 52; mountain.add(mStrata);
  var mStrata2 = mesh(G.cone, M.rock, 52, 7, 52, false); mStrata2.position.y = 34; mountain.add(mStrata2);
  var MTN_FAR = -170, MTN_NEAR = -36;
  mountain.position.set(-6, 0, MTN_FAR);
  scene.add(mountain);

  /* ---------------- Distant treeline (horizon depth) ---------------- */
  var treeline = [];
  for (var di = 0; di < 26; di++) {
    var dt2 = mesh(G.ico, M.treeline, 7 + Math.random() * 6, 16 + Math.random() * 14, 7 + Math.random() * 6, false);
    dt2.position.set(-70 + di * 5.6 + (Math.random() - 0.5) * 4, 6, -125 - Math.random() * 25);
    scene.add(dt2);
    treeline.push(dt2);
  }

  /* ---------------- Forest walls: near detail + far depth ---------------- */
  var nearTrees = [], farTrees = [], bushes = [], tufts = [], canopy = [], patches = [];

  /* v7: TWISTED ancient trunks — stacked bark segments, each rotated and
     offset a little further than the last, so the trunk bends and corkscrews
     like the poster's trees. Pure render geometry: tree positions, scale and
     recycling are exactly as before (trees never collide with the runner). */
  function twistedTrunk(g, h, baseS, detail) {
    var segs = detail ? 4 : 3;
    var segH = h / segs;
    var bendA = Math.random() * Math.PI * 2;
    var bendAmt = 0.2 + Math.random() * 0.2;
    var twist = (Math.random() - 0.5) * 0.75;
    var ox = 0, oz = 0, topX = 0, topZ = 0;
    for (var sg = 0; sg < segs; sg++) {
      var k = sg / segs;
      var s = baseS * (1 - k * 0.45);
      var seg = mesh(G.trunkGeo, Math.random() < 0.5 ? M.trunk : M.trunkDark, s, segH * 1.12, s, detail);
      seg.position.set(ox, segH * (sg + 0.5), oz);
      seg.rotation.set(Math.cos(bendA) * bendAmt * k, twist * k, Math.sin(bendA) * bendAmt * k);
      g.add(seg);
      ox += Math.sin(bendA) * bendAmt * segH * 0.9;
      oz += Math.cos(bendA) * bendAmt * segH * 0.9;
      topX = ox; topZ = oz;
    }
    // root flares gripping the ground
    var roots = detail ? 3 : 0;
    for (var r2 = 0; r2 < roots; r2++) {
      var ra = (r2 / roots) * Math.PI * 2 + Math.random() * 0.8;
      var root = mesh(G.cone, M.trunkDark, baseS * 0.5, 0.85, baseS * 0.5, detail);
      root.position.set(Math.cos(ra) * baseS * 0.42, 0.3, Math.sin(ra) * baseS * 0.42);
      root.rotation.set(Math.sin(ra) * 0.6, 0, -Math.cos(ra) * 0.6);
      g.add(root);
    }
    // one bare branch stub reaching out of the bend
    if (detail) {
      var stub = mesh(G.trunkGeo, M.trunkDark, baseS * 0.4, 1.15, baseS * 0.4, detail);
      stub.position.set(topX * 0.8 + 0.4, h * 0.82, topZ * 0.8);
      stub.rotation.z = -1.05;
      stub.rotation.y = Math.random() * 3;
      g.add(stub);
    }
    return { x: topX, z: topZ };
  }
  /* v7: glowing mushroom cluster for a tree base — tiny emissive caps,
     teal and gold, on pale stems (the fireflies gather here visually) */
  function makeGlowShrooms() {
    var g = new THREE.Group();
    var n = 3;
    for (var i2 = 0; i2 < n; i2++) {
      var s = 0.55 + Math.random() * 0.6;
      var stem = mesh(G.cyl, M.shroomStem, 0.13 * s, 0.3 * s, 0.13 * s, false);
      stem.position.set((Math.random() - 0.5) * 0.55, 0.15 * s, (Math.random() - 0.5) * 0.55);
      g.add(stem);
      var capM = mesh(G.sphere, Math.random() < 0.6 ? M.glowTeal : M.glowGold, 0.4 * s, 0.24 * s, 0.4 * s, false);
      capM.position.set(stem.position.x, stem.position.y, stem.position.z);
      capM.position.y = 0.32 * s;
      g.add(capM);
    }
    return g;
  }
  /* v7: hanging vine strand — thin stem + leaf blob tip */
  function makeVine(len) {
    var g = new THREE.Group();
    var stem = mesh(G.cyl, M.vine, 0.045, len, 0.045, false);
    stem.position.y = -len / 2;
    g.add(stem);
    var tipL = mesh(G.ico, M.leaf2, 0.34, 0.42, 0.34, false);
    tipL.position.y = -len;
    g.add(tipL);
    g.rotation.z = (Math.random() - 0.5) * 0.22;
    g.rotation.x = (Math.random() - 0.5) * 0.22;
    return g;
  }
  /* v6: pines rebuilt — no more cones. Layered, drooping foliage tiers of
     flat-shaded icosahedron blobs. v7: on a twisted ancient trunk, canopy
     pushed teal, vines + glowing mushrooms on the near trees. */
  function makePine(detail) {
    var g = new THREE.Group();
    var top = twistedTrunk(g, 3.6, 0.88, detail);
    var pm = PINES[(Math.random() * PINES.length) | 0];
    var pm2 = PINES[(Math.random() * PINES.length) | 0];
    var tiers = detail ? 5 : 3; // v8: fuller detailed pines
    var perTier = detail ? 4 : 1;
    for (var t = 0; t < tiers; t++) {
      var ty = 3.1 + t * 1.2;
      var tr = 2.5 - t * 0.42;
      var tm = t % 2 ? pm2 : pm;
      var cx = top.x * (0.35 + t * 0.2), cz = top.z * (0.35 + t * 0.2);
      var center = mesh(G.ico, tm, tr * 1.7, tr * 0.78, tr * 1.7, detail);
      center.position.set(cx, ty, cz);
      center.rotation.y = Math.random() * 3;
      g.add(center);
      for (var b = 0; b < perTier; b++) {
        var ang = (b / perTier) * Math.PI * 2 + t * 1.1 + Math.random() * 0.7;
        var sat = mesh(G.ico, tm, tr * 1.05, tr * 0.62, tr * 1.05, detail);
        sat.position.set(cx + Math.cos(ang) * tr * 0.62, ty - 0.22, cz + Math.sin(ang) * tr * 0.62);
        sat.rotation.y = Math.random() * 3;
        g.add(sat);
      }
    }
    var tipB = mesh(G.ico, M.pineTip, 1.15, 1.5, 1.15, detail);
    tipB.position.set(top.x, 3.1 + tiers * 1.2 + 0.3, top.z);
    g.add(tipB);
    if (detail) {
      var vn = makeVine(1.5 + Math.random() * 1.1);
      vn.position.set(top.x + 1.1, 3.4, top.z + 0.5);
      g.add(vn);
      if (Math.random() < 0.55) {
        var sh2 = makeGlowShrooms();
        sh2.position.set(0.75, 0, 0.45);
        g.add(sh2);
      }
    }
    g.rotation.y = Math.random() * Math.PI * 2;
    return g;
  }
  function makeLeafy(detail) {
    var g = new THREE.Group();
    var top = twistedTrunk(g, 3.4, 0.82, detail);
    // v6: organic canopy — overlapping flat-shaded blobs with per-blob hue picks
    var main = mesh(G.ico, LEAVES[(Math.random() * LEAVES.length) | 0], 3.9, 3.3, 3.9, detail);
    main.position.set(top.x, 4.5, top.z);
    main.rotation.y = Math.random() * 3;
    g.add(main);
    var blobs = detail ? 7 : 2; // v8: fuller detailed canopies
    for (var b = 0; b < blobs; b++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = 1.1 + Math.random() * 0.9;
      var bl = mesh(G.ico, LEAVES[(Math.random() * LEAVES.length) | 0], 1.6 + Math.random() * 1.1, 1.4 + Math.random() * 0.9, 1.6 + Math.random() * 1.1, detail);
      bl.position.set(top.x + Math.cos(ang) * rad, 4.0 + Math.random() * 1.9, top.z + Math.sin(ang) * rad);
      bl.rotation.y = Math.random() * 3;
      g.add(bl);
    }
    if (detail) {
      var vn1 = makeVine(1.7 + Math.random() * 1.2);
      vn1.position.set(top.x - 1.3, 4.4, top.z + 0.6);
      g.add(vn1);
      var vn2 = makeVine(1.2 + Math.random() * 0.9);
      vn2.position.set(top.x + 1.5, 4.1, top.z - 0.7);
      g.add(vn2);
      if (Math.random() < 0.55) {
        var sh3 = makeGlowShrooms();
        sh3.position.set(-0.8, 0, 0.5);
        g.add(sh3);
      }
    }
    g.rotation.y = Math.random() * Math.PI * 2;
    return g;
  }
  function makeTree(detail) {
    var t = Math.random() < 0.55 ? makePine(detail) : makeLeafy(detail);
    var s = detail ? 0.95 + Math.random() * 0.75 : 1.1 + Math.random() * 0.9;
    t.scale.set(s, s, s);
    return t;
  }
  function forestX(min, max) {
    var side = Math.random() < 0.5 ? -1 : 1;
    return side * (min + Math.random() * (max - min));
  }
  var MAX_NEAR = 48, MAX_FAR = 36;
  var i;
  for (i = 0; i < MAX_NEAR; i++) {
    var nt = makeTree(true);
    nt.position.set(forestX(4.6, 9.5), 0, -90 + Math.random() * 102);
    scene.add(nt);
    nearTrees.push(nt);
  }
  for (i = 0; i < MAX_FAR; i++) {
    var ft = makeTree(false);
    ft.position.set(forestX(9.5, 17), 0, -90 + Math.random() * 102);
    scene.add(ft);
    farTrees.push(ft);
  }
  /* v7: a second, darker tree layer deeper in the fog — simple silhouettes
     riding as children of the far trees, so they scroll/recycle for free */
  for (i = 0; i < farTrees.length; i++) {
    if (Math.random() < 0.45) continue;
    var twin = new THREE.Group();
    var tTrunk = mesh(G.trunkGeo, M.deepTree, 0.9, 4.6, 0.9, false);
    tTrunk.position.y = 2.3;
    tTrunk.rotation.z = (Math.random() - 0.5) * 0.24;
    twin.add(tTrunk);
    var tCan = mesh(G.ico, M.deepTree, 5.2, 4.4, 5.2, false);
    tCan.position.y = 5.6;
    twin.add(tCan);
    twin.position.set((Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 2.5), 0, -4 - Math.random() * 4);
    farTrees[i].add(twin);
  }
  // bushes — v6: clusters of foliage blobs, not single spheres
  function makeBush() {
    var g = new THREE.Group();
    var n = 2 + ((Math.random() * 2) | 0);
    for (var b = 0; b < n; b++) {
      var bl = mesh(G.ico, Math.random() < 0.5 ? M.bush : M.leaf2, 1.5, 1.05, 1.5, false);
      bl.position.set((Math.random() - 0.5) * 1.1, 0.45 + Math.random() * 0.25, (Math.random() - 0.5) * 1.1);
      bl.rotation.y = Math.random() * 3;
      g.add(bl);
    }
    var bs = 0.8 + Math.random() * 1.0;
    g.scale.set(bs, bs, bs);
    return g;
  }
  for (i = 0; i < 40; i++) {
    var bu = makeBush();
    bu.position.set(forestX(4.0, 10.5), 0, -90 + Math.random() * 102);
    scene.add(bu);
    bushes.push(bu);
  }
  /* v6: scattered rocks, fallen leaves on the path, mushrooms (pure decor —
     recycled with the same scroll as the rest of the flora) */
  var rocks = [], litter = [], shrooms = [];
  for (i = 0; i < 22; i++) {
    var rk = mesh(G.dodec, Math.random() < 0.5 ? M.rock : M.rockDark, 1, 0.8, 1, false);
    var rs = 0.35 + Math.random() * 1.0;
    rk.scale.set(rs, rs * 0.8, rs);
    rk.position.set(forestX(3.9, 13), rs * 0.3, -90 + Math.random() * 102);
    rk.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    // v7: moss cap + a tiny glowing pebble — rocks belong to the magic forest
    if (Math.random() < 0.7) {
      var mossCap = mesh(G.ico, M.moss, 0.8, 0.35, 0.8, false);
      mossCap.position.y = 0.32;
      rk.add(mossCap);
    }
    if (Math.random() < 0.4) {
      var peb = mesh(G.sphere, Math.random() < 0.5 ? M.glowTeal : M.glowGold, 0.16, 0.16, 0.16, false);
      peb.position.set(0.45, -0.15, 0.3);
      rk.add(peb);
    }
    scene.add(rk);
    rocks.push(rk);
  }
  var LITTER_MATS = [0xd98e4a, 0xc96f35, 0xe0b34e, 0xb85c33].map(function (cc) { return lam({ color: cc }); });
  for (i = 0; i < 30; i++) {
    var lf = new THREE.Mesh(G.plane, LITTER_MATS[i % 4]);
    var ls = 0.2 + Math.random() * 0.22;
    lf.scale.set(ls, ls, 1);
    lf.rotation.x = -Math.PI / 2;
    lf.rotation.z = Math.random() * 3;
    lf.position.set((Math.random() - 0.5) * 6.2, 0.035, -90 + Math.random() * 102);
    scene.add(lf);
    litter.push(lf);
  }
  for (i = 0; i < 12; i++) {
    var sh = new THREE.Group();
    var stem = mesh(G.cyl, M.shroomStem, 0.16, 0.3, 0.16, false);
    stem.position.y = 0.15;
    sh.add(stem);
    var capM = mesh(G.sphere, M.shroomCap, 0.42, 0.26, 0.42, false);
    capM.position.y = 0.32;
    sh.add(capM);
    sh.position.set(forestX(3.8, 9), 0, -90 + Math.random() * 102);
    scene.add(sh);
    shrooms.push(sh);
  }
  // grass tufts + ferns — v6: ferns are crossed leaf planes; tufts get flower pops
  var FLOWER_MATS = [0xffd166, 0xff8fab, 0xffffff].map(function (cc) { return lam({ color: cc }); });
  for (i = 0; i < 60; i++) {
    var tg = new THREE.Group();
    if (Math.random() < 0.4) {
      for (var fp2 = 0; fp2 < 3; fp2++) {
        var frond = new THREE.Mesh(G.plane, M.fern);
        frond.scale.set(1.15, 0.85, 1);
        frond.position.y = 0.36;
        frond.rotation.set(-0.55, fp2 * Math.PI / 3, 0);
        tg.add(frond);
      }
    } else {
      for (var k = 0; k < 3; k++) {
        var blade = mesh(G.cone, M.tuft, 0.36, 1.0 + Math.random() * 0.6, 0.36, false);
        blade.position.set((Math.random() - 0.5) * 0.6, 0.45, (Math.random() - 0.5) * 0.6);
        blade.rotation.z = (Math.random() - 0.5) * 0.45;
        tg.add(blade);
      }
      if (Math.random() < 0.3) {
        for (var fw = 0; fw < 2; fw++) {
          var fl2 = new THREE.Mesh(G.sphere, FLOWER_MATS[(Math.random() * 3) | 0]);
          fl2.scale.set(0.11, 0.11, 0.11);
          fl2.position.set((Math.random() - 0.5) * 0.5, 0.55 + Math.random() * 0.3, (Math.random() - 0.5) * 0.5);
          tg.add(fl2);
        }
      }
    }
    tg.position.set(forestX(3.6, 12), 0, -90 + Math.random() * 102);
    scene.add(tg);
    tufts.push(tg);
  }
  // dark ground patches for texture
  for (i = 0; i < 44; i++) {
    var pa = new THREE.Mesh(G.circle, M.grassDark);
    pa.rotation.x = -Math.PI / 2;
    var ps = 1.5 + Math.random() * 3.5;
    pa.scale.set(ps, ps, 1);
    pa.position.set(forestX(3.5, 14), 0.012, -90 + Math.random() * 102);
    pa.receiveShadow = true;
    scene.add(pa);
    patches.push(pa);
  }
  // canopy clusters hanging over the track edges
  for (i = 0; i < 10; i++) {
    var cg2 = new THREE.Group();
    var cm = LEAVES[(Math.random() * LEAVES.length) | 0];
    for (var q2 = 0; q2 < 3; q2++) {
      var cl = mesh(G.ico, cm, 2.6, 1.8, 2.6, false);
      cl.rotation.y = Math.random() * 3;
      cl.position.set((Math.random() - 0.5) * 3.4, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 3);
      cg2.add(cl);
    }
    cg2.position.set(forestX(2.5, 6.5), 8.6 + Math.random() * 2.4, -90 + Math.random() * 102);
    scene.add(cg2);
    canopy.push(cg2);
  }

  /* v8: BIG readable signs — dark navy board, thick white border, bold
     white text. Trail signs scroll/recycle with the flora; the same board
     maker puts JUMP / SLIDE / SWITCH boards on the hurdles themselves. */
  function makeSignTexture(lines) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#0a1f44'; x.fillRect(0, 0, 512, 256);
    x.strokeStyle = '#ffffff'; x.lineWidth = 18; x.strokeRect(14, 14, 484, 228);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    function fit(text, weight, size) { // shrink until the line fits the board
      x.font = weight + ' ' + size + 'px Arial, sans-serif';
      while (x.measureText(text).width > 440 && size > 30) { size -= 4; x.font = weight + ' ' + size + 'px Arial, sans-serif'; }
    }
    if (lines.length === 1) { fit(lines[0], '900', 92); x.fillText(lines[0], 256, 132); }
    else {
      fit(lines[0], '900', 84); x.fillText(lines[0], 256, 82);
      fit(lines[1], '800', 58); x.fillStyle = '#ffd23f'; x.fillText(lines[1], 256, 178);
    }
    var t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8; ALL_TEX.push(t);
    return t;
  }
  var SIGN_TEX = {};
  function signBoard(key, lines, w, h) {
    if (!SIGN_TEX[key]) SIGN_TEX[key] = makeSignTexture(lines);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: SIGN_TEX[key] }));
    m.castShadow = false;
    return m;
  }
  var TRAIL_SIGNS = [
    ['keep', ['KEEP GOING', 'every obstacle passes']],
    ['jump', ['\u2191 JUMP', 'over the logs']],
    ['slide', ['\u2193 SLIDE', 'under branches']],
    ['switch', ['\u2190 SWITCH \u2192', 'for rock walls']],
    ['flies', ['\u2728 FIREFLIES', 'grab them all']],
    ['mtn', ['\u26F0 MOUNTAIN', 'reach the peak']]
  ];
  var signs = [];
  for (i = 0; i < 8; i++) {
    var sg = new THREE.Group();
    var def = TRAIL_SIGNS[i % TRAIL_SIGNS.length];
    [-0.85, 0.85].forEach(function (px) {
      var post = mesh(G.cyl, M.trunkDark, 0.16, 2.3, 0.16, false);
      post.position.set(px, 1.15, -0.06); sg.add(post);
    });
    var board = signBoard(def[0], def[1], 2.7, 1.35);
    board.position.set(0, 2.35, 0); sg.add(board);
    var back = mesh(G.box, M.trunkDark, 2.78, 1.43, 0.08, false);
    back.position.set(0, 2.35, -0.06); sg.add(back);
    sg.position.set((i % 2 ? 1 : -1) * 5.1, 0, -14 - i * 12);
    scene.add(sg); signs.push(sg);
  }

  /* ---------------- Dust motes drifting in the light ---------------- */
  var DUST_N = Q_DUST;
  var dustGeo = new THREE.BufferGeometry();
  var dustPos = new Float32Array(DUST_N * 3);
  var dustSeed = [];
  for (i = 0; i < DUST_N; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 24;
    dustPos[i * 3 + 1] = 0.5 + Math.random() * 6.5;
    dustPos[i * 3 + 2] = -60 + Math.random() * 70;
    dustSeed.push(Math.random() * 6.28);
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xfff6d8, size: 0.16, transparent: true, opacity: 0.65,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  scene.add(dust);

  /* ---- Round 1: ambient glow fireflies (additive points, gentle sine drift) ---- */
  var FLY_N = Q_FLIES;
  var flyGeo = new THREE.BufferGeometry();
  var flyPos = new Float32Array(FLY_N * 3);
  var flySeed = [];
  for (var ffi = 0; ffi < FLY_N; ffi++) {
    flyPos[ffi * 3] = (Math.random() - 0.5) * 18;
    flyPos[ffi * 3 + 1] = 0.8 + Math.random() * 4.5;
    flyPos[ffi * 3 + 2] = -55 + Math.random() * 60;
    flySeed.push(Math.random() * 6.28);
  }
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  var flyPts = new THREE.Points(flyGeo, new THREE.PointsMaterial({
    color: 0xffe27a, size: 0.42, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
    map: makeGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)')
  }));
  flyPts.frustumCulled = false;
  scene.add(flyPts);

  /* ---- v5: falling leaves — pooled points drifting down through the light ----
     Skipped entirely on low tier (Q_LEAVES = 0): one less system for weak GPUs. */
  var LEAF_N = Q_LEAVES, leafGeo = null, leafPts = null, leafSeed = [];
  if (LEAF_N > 0) {
    leafGeo = new THREE.BufferGeometry();
    var leafPos = new Float32Array(LEAF_N * 3);
    for (var li = 0; li < LEAF_N; li++) {
      leafPos[li * 3] = (Math.random() - 0.5) * 22;
      leafPos[li * 3 + 1] = Math.random() * 9;
      leafPos[li * 3 + 2] = -60 + Math.random() * 70;
      leafSeed.push(Math.random() * 6.28);
    }
    leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
    leafPts = new THREE.Points(leafGeo, new THREE.PointsMaterial({
      color: 0x86c96b, size: 0.34, transparent: true, opacity: 0.9, depthWrite: false
    }));
    leafPts.frustumCulled = false;
    scene.add(leafPts);
  }

  /* ---- v7 poster magic: dense fireflies, god rays, dappled light ----
     All render-only. Driven by its own rAF loop so the gameplay frame()
     stays byte-identical to v6; this loop only READS state/speed. */
  var MAGIC_GOLD_N = 80; // v8: built at High, draw-range gated
  var MAGIC_TEAL_N = 36;
  function magicSpawn(arr, ii, clustered) {
    var j = ii * 3;
    if (clustered && Math.random() < 0.45) {
      // low clusters near the tree line, where the glowing mushrooms grow
      arr[j] = (Math.random() < 0.5 ? -1 : 1) * (4.2 + Math.random() * 4.5);
      arr[j + 1] = 0.4 + Math.random() * 1.3;
    } else {
      arr[j] = (Math.random() - 0.5) * 17;
      arr[j + 1] = 0.5 + Math.random() * 5.2;
    }
    arr[j + 2] = -68 + Math.random() * 76;
  }
  function makeMagicPoints(n, color, size) {
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(n * 3);
    var seeds = [];
    for (var i2 = 0; i2 < n; i2++) { magicSpawn(pos, i2, true); seeds.push(Math.random() * 6.28); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: color, size: size, transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false,
      map: makeGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)')
    }));
    pts.frustumCulled = false;
    scene.add(pts);
    return { pts: pts, geo: geo, seeds: seeds, n: n };
  }
  var magicGold = makeMagicPoints(MAGIC_GOLD_N, 0xffd76a, 0.82);
  var magicTeal = makeMagicPoints(MAGIC_TEAL_N, 0x5ff2d0, 0.66);
  function updateMagic(sys, dt, t) {
    var arr = sys.geo.attributes.position.array;
    var scroll = (state === 'playing') ? speed * dt * 0.92 : 0;
    for (var i2 = 0; i2 < sys.n; i2++) {
      var j = i2 * 3;
      arr[j] += Math.sin(sys.seeds[i2] + t * 0.9) * dt * 0.55;
      arr[j + 1] += Math.cos(sys.seeds[i2] * 1.7 + t * 0.6) * dt * 0.35;
      arr[j + 2] += scroll;
      if (arr[j + 2] > 9) { magicSpawn(arr, i2, true); arr[j + 2] = -68 - Math.random() * 6; }
      if (arr[j + 1] < 0.25) arr[j + 1] = 0.25;
      if (arr[j + 1] > 6.4) arr[j + 1] = 6.4;
    }
    sys.geo.attributes.position.needsUpdate = true;
  }
  /* god rays: additive translucent shafts hanging from canopy clusters
     (they scroll + recycle with the canopy for free) + big distant shafts */
  var rayMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0.09,
    blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, fog: false
  });
  function makeShaft(w, len) {
    var m2 = new THREE.Mesh(G.plane, rayMat);
    m2.scale.set(w, len, 1);
    m2.castShadow = false;
    m2.renderOrder = 3;
    return m2;
  }
  for (var ci2 = 0; ci2 < canopy.length; ci2++) {
    if (ci2 % 2 !== 0) continue;
    var shaft = makeShaft(3.4, 13);
    shaft.position.set(0.6, -5.2, 0.4);
    shaft.rotation.set(0.22, 0.3, 0.42);
    canopy[ci2].add(shaft);
  }
  [[-13, -58, 7, 34], [4, -78, 9, 40], [14, -46, 6, 30]].forEach(function (cs) {
    var big = makeShaft(cs[2], cs[3]);
    big.position.set(cs[0], 13, cs[1]);
    big.rotation.set(0.18, 0.25, 0.42);
    scene.add(big);
  });
  /* dappled light: soft gold spots riding on the path litter, scrolling
     down the trail with the world like sunlight through leaves */
  var dappleMat = new THREE.MeshBasicMaterial({
    map: makeGlowTexture('rgba(255,232,160,0.9)', 'rgba(255,232,160,0)'),
    transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  for (var di2 = 0; di2 < litter.length; di2++) {
    if (di2 % 2 !== 0) continue;
    var dap = new THREE.Mesh(G.plane, dappleMat);
    dap.scale.set(6.5, 6.5, 1);
    dap.position.z = 0.02;
    dap.renderOrder = 1;
    litter[di2].add(dap);
  }
  var fxLast = 0, qFx = 1, qPuffs = true; // v8 quality gates
  function posterFx(tms) {
    requestAnimationFrame(posterFx);
    var t = tms / 1000;
    var dt = Math.min(0.05, fxLast ? (t - fxLast) : 0.016);
    fxLast = t;
    updateMagic(magicGold, dt, t);
    updateMagic(magicTeal, dt, t * 0.8 + 2);
    // slow twinkle / breathing on every magic layer
    magicGold.pts.material.opacity = 0.7 + 0.3 * Math.sin(t * 2.3);
    magicTeal.pts.material.opacity = 0.6 + 0.3 * Math.sin(t * 1.7 + 2);
    rayMat.opacity = (0.11 + 0.045 * Math.sin(t * 0.45)) * qFx;
    dappleMat.opacity = (0.13 + 0.05 * Math.sin(t * 0.8 + 1)) * qFx;
    M.glowTeal.emissiveIntensity = 0.75 + 0.3 * Math.sin(t * 2.0);
    M.glowGold.emissiveIntensity = 0.7 + 0.28 * Math.sin(t * 1.6 + 1.3);
    M.shroomCap.emissiveIntensity = 0.45 + 0.2 * Math.sin(t * 1.8 + 0.6);
  }
  requestAnimationFrame(posterFx);

  function applyTheme(cfg) {
    /* v8 clarity: fog pushed far + light so hurdles/trees stay readable;
       cfg fog distances themselves (level data) are untouched. */
    scene.fog.color.set(cfg.fog);
    scene.fog.near = cfg.fogNear + 30;
    scene.fog.far = cfg.fogFar + 120;
    scene.fog.color.lerp(new THREE.Color(0xd6ecfa), 0.62);
    scene.background.set(scene.fog.color.getHex());
    var ti = 0;
    for (var li3 = 0; li3 < LEVELS.length; li3++) if (LEVELS[li3].fog === cfg.fog) ti = li3;
    skyDomeMat.map = SKY_TEX[ti];
    skyDomeMat.color.set(0xffffff);
    skyDomeMat.needsUpdate = true;
    var gr = SKY_GRADE[ti];
    sun.color.set(gr.sun).convertSRGBToLinear();
    sun.intensity = gr.sunI;
    hemi.intensity = gr.hemiI;
    M.sunDisc.color.set(gr.disc).convertSRGBToLinear();
    flyGlow = gr.flyGlow;
    flyPts.material.size = 0.42 + 0.12 * (flyGlow - 1);
    M.grass.color.set(cfg.grass).lerp(new THREE.Color(0xffffff), 0.38);
    M.grass.color.convertSRGBToLinear();
    for (var n = 0; n < nearTrees.length; n++) nearTrees[n].visible = n < cfg.near;
    for (var f = 0; f < farTrees.length; f++) farTrees[f].visible = f < cfg.far;
    for (var b = 0; b < bushes.length; b++) bushes[b].visible = b < cfg.bushes;
    for (var t = 0; t < tufts.length; t++) tufts[t].visible = t < cfg.tufts;
  }
  var scrollDz = 0;
  function recycleFlora(list, min, max) {
    for (var r = 0; r < list.length; r++) {
      var o = list[r];
      if (!o.visible) continue;
      o.position.z += scrollDz;
      if (o.position.z > KILL_Z) {
        o.position.z -= 102;
        o.position.x = forestX(min, max);
      }
    }
  }

  /* ---------------- The runner ---------------- */
  var player = new THREE.Group();
  var legL, legR, armL, armR, torsoG, shinL, shinR, foreL, foreR;
  (function buildRunner() {
    var hipY = 0.78;
    /* v6: two-segment legs — thigh (shorts) + shin (skin) with a real knee;
       chunky sneakers ride on the shins so they swing with the run cycle */
    function buildLeg(sideX) {
      var leg = new THREE.Group();
      leg.position.set(sideX, hipY, 0);
      var thigh = mesh(G.box, M.shorts, 0.25, 0.42, 0.27);
      thigh.position.y = -0.21;
      leg.add(thigh);
      var shin = new THREE.Group();
      shin.position.y = -0.42;
      // v7: poster legs — bare shins under the shorts, GREEN socks, boots
      var shinM = mesh(G.box, M.skin, 0.2, 0.36, 0.22);
      shinM.position.y = -0.18;
      shin.add(shinM);
      var sock = mesh(G.box, M.cap, 0.21, 0.1, 0.23);
      sock.position.y = -0.33;
      shin.add(sock);
      var shoe = mesh(G.box, M.shoe, 0.27, 0.15, 0.46);
      shoe.position.set(0, -0.4, 0.06);
      shin.add(shoe);
      var sole = mesh(G.box, M.shoeAccent, 0.28, 0.05, 0.47);
      sole.position.set(0, -0.47, 0.06);
      shin.add(sole);
      leg.add(shin);
      player.add(leg);
      return { leg: leg, shin: shin };
    }
    var bl = buildLeg(-0.16); legL = bl.leg; shinL = bl.shin;
    var br = buildLeg(0.16); legR = br.leg; shinR = br.shin;

    torsoG = new THREE.Group();
    var torso = mesh(G.box, M.shirt, 0.6, 0.68, 0.34); torso.position.y = 0.34;
    torsoG.add(torso);
    var chest = mesh(G.box, M.shirtDark, 0.62, 0.2, 0.36); chest.position.y = 0.52;
    torsoG.add(chest);
    // v7 poster kid: a short green cloak over the shoulders, a leather
    // belt, and a little satchel on the hip with a strap across the back
    // (replaces the v6 backpack — same torso pivot, same silhouette zone)
    var cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.54, 0.66, 9, 1, true), M.cloak);
    cloak.castShadow = true;
    cloak.position.set(0, 0.42, -0.05);
    cloak.rotation.x = 0.16;
    torsoG.add(cloak);
    var belt = mesh(G.box, M.packDark, 0.62, 0.1, 0.36);
    belt.position.y = 0.05;
    torsoG.add(belt);
    var satchel = mesh(G.box, M.pack, 0.16, 0.3, 0.3);
    satchel.position.set(0.38, 0.14, -0.02);
    torsoG.add(satchel);
    var flap = mesh(G.box, M.packDark, 0.18, 0.14, 0.32);
    flap.position.set(0.38, 0.28, -0.02);
    torsoG.add(flap);
    var strap = mesh(G.box, M.packDark, 0.09, 0.98, 0.05);
    strap.position.set(0, 0.38, -0.19);
    strap.rotation.z = 0.62;
    torsoG.add(strap);
    torsoG.position.y = hipY;
    player.add(torsoG);

    /* v6: two-segment arms — sleeve + forearm + hand, elbows bent to run */
    function buildArm(sideX) {
      var arm = new THREE.Group();
      arm.position.set(sideX, hipY + 0.58, 0);
      var upper = mesh(G.box, M.cap, 0.19, 0.34, 0.2); // v7: green hoodie sleeves
      upper.position.y = -0.17;
      arm.add(upper);
      var fore = new THREE.Group();
      fore.position.y = -0.34;
      var foreM = mesh(G.box, M.skin, 0.16, 0.3, 0.17);
      foreM.position.y = -0.15;
      fore.add(foreM);
      var hand = mesh(G.sphere, M.skin, 0.17, 0.17, 0.17);
      hand.position.y = -0.34;
      fore.add(hand);
      fore.rotation.x = -0.65;
      arm.add(fore);
      player.add(arm);
      return { arm: arm, fore: fore };
    }
    var ba = buildArm(-0.41); armL = ba.arm; foreL = ba.fore;
    var bb = buildArm(0.41); armR = bb.arm; foreR = bb.fore;

    var neck = mesh(G.cyl, M.skin, 0.16, 0.14, 0.16); neck.position.y = hipY + 0.72;
    player.add(neck);
    var head = mesh(G.sphere, M.skin, 0.56, 0.6, 0.56); head.position.y = hipY + 1.02;
    player.add(head);
    [-0.29, 0.29].forEach(function (ex) {
      var ear = mesh(G.sphere, M.skin, 0.11, 0.13, 0.11);
      ear.position.set(ex, hipY + 1.02, 0);
      player.add(ear);
    });
    // v7: THE GREEN HOOD — shell over the top/back of the head with the
    // face open at the front, a soft point flopping behind, and the hood
    // drape down the back of the neck (the camera's main view, as poster)
    var hood = new THREE.Mesh(new THREE.SphereGeometry(0.335, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), M.cap);
    hood.castShadow = true;
    hood.position.set(0, hipY + 1.04, -0.02);
    hood.rotation.x = -0.25;
    player.add(hood);
    var hoodPoint = mesh(G.cone, M.cloak, 0.16, 0.42, 0.16);
    hoodPoint.position.set(0, hipY + 1.3, -0.2);
    hoodPoint.rotation.x = -0.9;
    player.add(hoodPoint);
    var hoodDrape = mesh(G.cone, M.cloak, 0.34, 0.5, 0.34);
    hoodDrape.position.set(0, hipY + 0.86, -0.2);
    hoodDrape.rotation.x = 0.35;
    player.add(hoodDrape);
    // brown fringe peeking out under the hood at the front
    var fringe = mesh(G.box, M.hair, 0.4, 0.12, 0.1);
    fringe.position.set(0, hipY + 1.2, 0.24);
    player.add(fringe);

    player.rotation.y = Math.PI; // face away from camera (running into the forest)
  })();
  scene.add(player);

  /* ---------------- Hurdles: bold, readable at speed ---------------- */
  var LANES = [-2.2, 0, 2.2];
  var SPAWN_Z = -72, KILL_Z = 12;

  function makeLog() {
    var g = new THREE.Group();
    var log = mesh(G.cyl, M.wood, 0.66, 2.2, 0.66);
    log.rotation.z = Math.PI / 2;
    log.position.y = 0.36;
    g.add(log);
    for (var i = -1; i <= 1; i += 2) {
      var ring = mesh(G.cyl, M.trunk, 0.68, 0.1, 0.68);
      ring.rotation.z = Math.PI / 2;
      ring.position.set(i * 1.06, 0.36, 0);
      g.add(ring);
    }
    // v6: cut end caps on the log
    [-1.11, 1.11].forEach(function (ex) {
      var cap2 = new THREE.Mesh(G.circle, M.trunkDark);
      cap2.scale.set(0.66, 0.66, 1);
      cap2.position.set(ex, 0.36, 0);
      cap2.rotation.y = ex > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(cap2);
    });
    // v5: unlit warning stripes — stay bright and readable at full speed
    var stripe = mesh(G.box, M.warn, 0.18, 0.7, 0.7);
    stripe.position.y = 0.36;
    stripe.castShadow = false;
    g.add(stripe);
    // v7 reskin: moss creeping over the log + tiny glowing shrooms on top
    // (decor only — the log's size, position and hitbox are unchanged)
    [-0.62, 0.55].forEach(function (mx) {
      var mo = mesh(G.ico, M.moss, 0.62, 0.3, 0.55, false);
      mo.position.set(mx, 0.62, 0.1);
      g.add(mo);
    });
    var lsh = makeGlowShrooms();
    lsh.scale.set(0.55, 0.55, 0.55);
    lsh.position.set(0.82, 0.52, -0.12);
    g.add(lsh);
    var logSign = signBoard('h-jump', ['\u2191 JUMP'], 1.5, 0.75); // v8 readable hurdle sign
    logSign.position.set(0, 1.28, 0.42); g.add(logSign);
    [-0.55, 0.55].forEach(function (px) {
      var lp = mesh(G.cyl, M.trunkDark, 0.09, 0.95, 0.09, false);
      lp.position.set(px, 0.75, 0.36); g.add(lp);
    });
    g.userData = { type: 'log' };
    return g;
  }
  function makeBranch() {
    var g = new THREE.Group();
    for (var i = -1; i <= 1; i += 2) {
      var post = mesh(G.cyl, M.trunk, 0.24, 2.0, 0.24);
      post.position.set(i * 1.1, 1.0, 0);
      g.add(post);
    }
    var plank = mesh(G.box, M.branch, 2.5, 0.36, 0.32);
    plank.position.y = 1.68;
    g.add(plank);
    for (var j = 0; j < 5; j++) {
      var leaf = mesh(G.ico, M.leaf, 0.75, 0.6, 0.75);
      leaf.position.set(-1.0 + j * 0.5, 2.02, (Math.random() - 0.5) * 0.3);
      g.add(leaf);
    }
    // v7 reskin: moss along the plank + short vines at the ends, clear of
    // the slide path through the middle (decor only, hitbox unchanged)
    var bmo = mesh(G.ico, M.moss, 1.5, 0.34, 0.42, false);
    bmo.position.set(-0.3, 1.92, 0);
    g.add(bmo);
    [-1.05, 1.05].forEach(function (vx) {
      var vv = makeVine(0.55);
      vv.position.set(vx, 1.55, 0.1);
      g.add(vv);
    });
    var brSign = signBoard('h-slide', ['\u2193 SLIDE'], 1.6, 0.8); // v8
    brSign.position.set(0, 2.62, 0.3); g.add(brSign);
    g.userData = { type: 'branch' };
    return g;
  }
  function makeWall() {
    var g = new THREE.Group();
    var wall = mesh(G.box, M.rock, 2.2, 2.0, 0.9);
    wall.position.y = 1.0;
    g.add(wall);
    var cap = mesh(G.box, M.rockDark, 2.35, 0.32, 1.0);
    cap.position.y = 2.1;
    g.add(cap);
    // moss on top so it belongs to the forest
    var moss = mesh(G.ico, M.bush, 1.6, 0.5, 0.8, false);
    moss.position.y = 2.3;
    g.add(moss);
    // v5: warning stripe across the wall face — readable at speed
    var wStripe = mesh(G.box, M.warn, 2.24, 0.28, 0.06);
    wStripe.position.set(0, 1.0, 0.46);
    wStripe.castShadow = false;
    g.add(wStripe);
    // v7 reskin: extra moss + glowing shrooms at the wall's feet (decor only)
    var wmo = mesh(G.ico, M.moss, 0.9, 0.4, 0.7, false);
    wmo.position.set(-0.8, 2.32, 0.1);
    g.add(wmo);
    var wsh = makeGlowShrooms();
    wsh.scale.set(0.7, 0.7, 0.7);
    wsh.position.set(0.95, 0, 0.55);
    g.add(wsh);
    var wallSign = signBoard('h-switch', ['\u2190 SWITCH \u2192'], 1.9, 0.95); // v8
    wallSign.position.set(0, 1.62, 0.52); g.add(wallSign);
    g.userData = { type: 'wall' };
    return g;
  }
  var hurdleMakers = [makeLog, makeBranch, makeWall];
  var hurdles = [];
  for (var hi = 0; hi < 18; hi++) {
    var h = hurdleMakers[hi % 3]();
    h.visible = false;
    scene.add(h);
    hurdles.push(h);
  }
  function freeHurdle() {
    for (var i = 0; i < hurdles.length; i++) if (!hurdles[i].visible) return hurdles[i];
    return null;
  }
  function spawnRow() {
    var lanes = [0, 1, 2].sort(function () { return Math.random() - 0.5; });
    var count = Math.random() < 0.45 ? 2 : 1;
    var usedWall = false;
    for (var i = 0; i < count; i++) {
      var h = freeHurdle();
      if (!h) return;
      if (h.userData.type === 'wall') {
        if (usedWall) continue;
        usedWall = true;
      }
      h.position.set(LANES[lanes[i]], 0, SPAWN_Z);
      h.visible = true;
    }
  }

  /* ---------------- Fireflies ---------------- */
  // v5: shared halo sprite — collectibles glow like premium pickups
  var flyHaloMat = new THREE.SpriteMaterial({
    map: makeGlowTexture('rgba(255,235,150,1)', 'rgba(255,235,150,0)'),
    blending: THREE.AdditiveBlending, depthWrite: false,
    transparent: true, opacity: 0.85
  });
  var flies = [];
  for (var fi = 0; fi < 14; fi++) {
    var f = new THREE.Mesh(G.sphere, M.fly);
    f.castShadow = false;
    f.scale.set(0.3, 0.3, 0.3);
    f.visible = false;
    var halo = new THREE.Sprite(flyHaloMat);
    halo.scale.set(1.5, 1.5, 1);
    f.add(halo);
    scene.add(f);
    flies.push({ m: f, active: false, ph: Math.random() * 6 });
  }
  function spawnFlies() {
    var lane = LANES[(Math.random() * 3) | 0];
    var n = 3 + ((Math.random() * 3) | 0);
    var placed = 0;
    for (var i = 0; i < flies.length && placed < n; i++) {
      if (flies[i].active) continue;
      flies[i].active = true;
      flies[i].m.visible = true;
      flies[i].m.position.set(lane, 1.1 + Math.random() * 0.7, SPAWN_Z - placed * 3.2);
      placed++;
    }
  }

  /* ---- v6: dust puffs at the runner's feet (soft sprites, pooled) ---- */
  var PUFF_N = 36; // v8: built at High, gated by quality visibility
  var puffs = [], puffTimer = 0;
  if (PUFF_N > 0) {
    var puffTex = makeGlowTexture('rgba(219,196,158,0.85)', 'rgba(219,196,158,0)');
    for (var pi = 0; pi < PUFF_N; pi++) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: puffTex, transparent: true, opacity: 0, depthWrite: false
      }));
      sp.visible = false;
      scene.add(sp);
      puffs.push({ s: sp, life: 0, max: 1, vx: 0, vy: 0, vz: 0 });
    }
  }
  function spawnPuff(x, y, z, big) {
    if (!qPuffs) return; // v8: Low quality gate
    for (var i2 = 0; i2 < puffs.length; i2++) {
      var p = puffs[i2];
      if (p.life > 0) continue;
      p.life = p.max = big ? 0.7 : 0.45 + Math.random() * 0.2;
      p.s.visible = true;
      p.s.position.set(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.2);
      var sc = big ? 0.55 : 0.3;
      p.s.scale.set(sc, sc, 1);
      p.vx = (Math.random() - 0.5) * 0.5;
      p.vy = 0.7 + Math.random() * 0.5;
      p.vz = 1.2 + Math.random() * 0.8;
      return;
    }
  }
  function puffBurst() {
    for (var i3 = 0; i3 < 6; i3++) spawnPuff(player.position.x, 0.18, 0.25, true);
  }
  function updatePuffs(dt) {
    if (!puffs.length) return;
    if (state === 'playing' && grounded && sliding <= 0) {
      puffTimer -= dt;
      if (puffTimer <= 0) {
        puffTimer = 0.07;
        spawnPuff(player.position.x, 0.14, 0.3, false);
      }
    }
    for (var i4 = 0; i4 < puffs.length; i4++) {
      var p = puffs[i4];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; p.s.material.opacity = 0; continue; }
      var k = 1 - p.life / p.max;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      p.s.position.z += p.vz * dt;
      var sc2 = p.s.scale.x + dt * 1.1;
      p.s.scale.set(sc2, sc2, 1);
      p.s.material.opacity = 0.34 * (1 - k);
    }
  }

  /* ---------------- Game state ---------------- */
  var state = 'ready'; // ready | playing | over
  var laneIdx = 1, targetX = 0;
  var py = 0, vy = 0, grounded = true;
  var sliding = 0;
  var dist = 0, flyCount = 0, score = 0, bonus = 0;
  var levelStart = 0;
  var speed = 9;
  var runT = 0;
  var nextRowAt = 30, nextFliesAt = 14;
  var toastTimer = null;
  var level = 1, cfg = levelConfig(1);

  function toast(msg) {
    var t = document.getElementById('f-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function resetWorld() {
    var i;
    for (i = 0; i < hurdles.length; i++) hurdles[i].visible = false;
    for (i = 0; i < flies.length; i++) { flies[i].active = false; flies[i].m.visible = false; }
    var lists = [[nearTrees, 4.6, 9.5], [farTrees, 9.5, 17], [bushes, 4.0, 10.5], [tufts, 3.6, 12], [canopy, 2.5, 6.5], [patches, 3.5, 14], [rocks, 3.9, 13], [litter, 0.2, 3.2], [shrooms, 3.8, 9], [signs, 5.1, 5.1]];
    for (var l = 0; l < lists.length; l++) {
      var arr = lists[l][0];
      for (i = 0; i < arr.length; i++) {
        arr[i].position.z = -90 + Math.random() * 102;
        arr[i].position.x = forestX(lists[l][1], lists[l][2]);
      }
    }
    mountain.position.z = MTN_FAR;
    level = camp;
    cfg = levelConfig(camp);
    applyTheme(cfg);
  }

  function startGame() {
    state = 'playing';
    laneIdx = 1; targetX = 0;
    player.position.set(0, 0, 0);
    py = 0; vy = 0; grounded = true; sliding = 0;
    dist = 0; flyCount = 0; score = 0; bonus = 0; runT = 0; levelStart = 0;
    clearedThisRun = false; pendingNext = false; levelFliesStart = 0;
    level = camp;
    cfg = levelConfig(camp);
    speed = cfg.speed;
    nextRowAt = 34; nextFliesAt = 16;
    resetWorld();
    overBox.classList.add('hidden');
    startBox.classList.add('hidden');
    elScore.textContent = '0';
    elFlies.textContent = '0';
    elMtn.textContent = '0%';
    elLevel.textContent = String(camp);
    buildMap();
  }

  function levelUp() {
    if (!clearedThisRun && level === camp) {
      clearedThisRun = true;
      var fliesLeg = flyCount - levelFliesStart;
      var stars = fliesLeg >= 10 ? 3 : fliesLeg >= 5 ? 2 : 1;
      if (campStars[camp] == null || stars > campStars[camp]) campStars[camp] = stars;
      if (camp === campUnlocked && campUnlocked < MAX_LEVEL) campUnlocked++;
      pendingNext = camp < MAX_LEVEL;
      saveCampaign();
      toast('🏆 Campaign Level ' + camp + ' cleared — ' + stars + ' stars!');
    }
    levelFliesStart = flyCount;
    level++;
    levelStart = dist;
    cfg = levelConfig(level);
    speed = cfg.speed;
    applyTheme(cfg);
    bonus += 250;
    elLevel.textContent = level;
    toast('🏔 Level ' + level + ': ' + cfg.name + '! +250');
  }

  function endGame() {
    state = 'over';
    if (score > best) {
      best = score;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {}
      showBest(best);
    }
    overStats.innerHTML = 'You reached <strong>Level ' + level + '</strong>, dashed <strong>' + Math.floor(dist) + ' m</strong> and caught <strong>' + flyCount + '</strong> fireflies.<br>Score: <strong>' + score + '</strong> · Best: <strong>' + best + '</strong>' +
      (clearedThisRun
        ? '<br>🏆 <strong>Campaign Level ' + camp + ' cleared — ' + campStars[camp] + ' stars!</strong>' + (camp < MAX_LEVEL ? ' Level ' + (camp + 1) + ' is unlocked.' : ' You dashed through all 100 levels!')
        : '<br>Reach the mountain to clear Campaign Level ' + camp + '.');
    var againBtn = document.getElementById('f-again');
    if (againBtn) againBtn.textContent = clearedThisRun && camp < MAX_LEVEL ? 'Next Level →' : 'Run again';
    buildMap();
    overBox.classList.remove('hidden');
  }

  /* ---------------- Input ---------------- */
  function doLeft() { if (state === 'playing' && laneIdx > 0) { laneIdx--; targetX = LANES[laneIdx]; } }
  function doRight() { if (state === 'playing' && laneIdx < 2) { laneIdx++; targetX = LANES[laneIdx]; } }
  function doJump() {
    if (state === 'ready') { startGame(); return; }
    if (state !== 'playing' || !grounded) return;
    grounded = false; vy = 8.2; sliding = 0;
  }
  function doSlide() {
    if (state !== 'playing' || !grounded || sliding > 0) return;
    sliding = 0.68;
  }
  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { doLeft(); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { doRight(); e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { doJump(); e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { doSlide(); e.preventDefault(); }
  });

  var tsX = 0, tsY = 0;
  canvas.addEventListener('touchstart', function (e) {
    var t = e.changedTouches[0];
    tsX = t.clientX; tsY = t.clientY;
  }, { passive: true });
  canvas.addEventListener('touchend', function (e) {
    var t = e.changedTouches[0];
    var dx = t.clientX - tsX, dy = t.clientY - tsY;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) { doJump(); return; } // tap = jump
    if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0) doRight(); else doLeft(); }
    else { if (dy < 0) doJump(); else doSlide(); }
    e.preventDefault();
  }, { passive: false });

  document.getElementById('f-play').addEventListener('click', startGame);
  buildMap();
  document.getElementById('f-again').addEventListener('click', function () {
    if (pendingNext && camp < MAX_LEVEL) { camp++; pendingNext = false; saveCampaign(); }
    startGame();
  });
  document.getElementById('f-restart').addEventListener('click', startGame);

  /* ---------------- Animation ---------------- */
  var clock = new THREE.Clock();

  var landDip = 0;
  function animateRunner(dt) {
    runT += dt * (5 + speed * 0.45);
    var s = Math.sin(runT), c = Math.cos(runT);
    if (!grounded) { // tuck legs in the air
      legL.rotation.x = -0.9; legR.rotation.x = 0.5;
      armL.rotation.x = -2.2; armR.rotation.x = -2.2;
      shinL.rotation.x = 1.0; shinR.rotation.x = 0.7; // v6: knees tuck in the air
      foreL.rotation.x = -0.4; foreR.rotation.x = -0.4;
    } else if (sliding > 0) {
      legL.rotation.x = -1.2; legR.rotation.x = -1.2;
      armL.rotation.x = 0.6; armR.rotation.x = 0.6;
      shinL.rotation.x = 0.15; shinR.rotation.x = 0.15;
      foreL.rotation.x = -0.3; foreR.rotation.x = -0.3;
    } else {
      legL.rotation.x = s * 0.95; legR.rotation.x = -s * 0.95;
      armL.rotation.x = -s * 0.8; armR.rotation.x = s * 0.8;
      // v6: knees bend as each leg swings back; forearms pump against the swing
      shinL.rotation.x = Math.max(0, -s) * 0.95;
      shinR.rotation.x = Math.max(0, s) * 0.95;
      foreL.rotation.x = -0.65 - Math.max(0, s) * 0.35;
      foreR.rotation.x = -0.65 - Math.max(0, -s) * 0.35;
    }
    // lane glide
    var px = player.position.x;
    player.position.x = px + (targetX - px) * Math.min(1, dt * 11);
    // vertical
    if (!grounded) {
      vy -= 26 * dt;
      py += vy * dt;
      if (py <= 0) { py = 0; vy = 0; grounded = true; landDip = 1; puffBurst(); }
    }
    if (sliding > 0) sliding -= dt;
    if (landDip > 0) landDip = Math.max(0, landDip - dt * 5);
    var squash = 1 - landDip * 0.1;
    player.scale.set(1, (sliding > 0 ? 0.62 : 1) * squash, 1);
    player.position.y = py + (grounded && sliding <= 0 ? Math.abs(c) * 0.07 : 0) - landDip * 0.06;
    torsoG.rotation.x = sliding > 0 ? -0.5 : 0.1 + Math.min(0.1, speed * 0.004);
    torsoG.rotation.z = (grounded && sliding <= 0) ? s * 0.045 : 0;
    // v6: camera — gentle follow + sway; the shadow sun tracks the runner
    camera.position.x = player.position.x * 0.38 + Math.sin(runT * 0.32) * 0.05;
    camera.position.y = 4.4 + Math.sin(runT * 0.47) * 0.05 - landDip * 0.12;
    camera.lookAt(player.position.x * 0.55, 1.4, -10);
    sun.position.x = 16 + player.position.x;
    sun.target.position.set(player.position.x, 0, -6);
  }

  function checkHit(h) {
    var dx = Math.abs(h.position.x - player.position.x);
    if (dx > 1.0) return false;
    if (Math.abs(h.position.z) > 0.75) return false;
    var type = h.userData.type;
    if (type === 'log') return py < 0.85;
    if (type === 'branch') return !(sliding > 0 && py < 0.3);
    return true; // wall: any touch = crash
  }

  function frame() {
    requestAnimationFrame(frame);
    var dt = Math.min(clock.getDelta(), 0.05);

    if (state === 'playing') {
      speed = Math.min(cfg.max, speed + dt * 0.22);
      var prevDist = dist;
      dist += speed * dt;
      score = Math.floor(dist) + flyCount * 25 + bonus;

      // subtle FOV kick with speed — sense of speed, hurdles stay readable
      var targetFov = 58 + (speed - 9) * 0.55;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 2);
        camera.updateProjectionMatrix();
      }

      // spawners
      if (dist > nextRowAt) { spawnRow(); nextRowAt = dist + cfg.gap - Math.min(6, dist / 300); }
      if (dist > nextFliesAt) { spawnFlies(); nextFliesAt = dist + 34 + Math.random() * 20; }

      // mountain approach — reaching it completes the level
      var intoLeg = dist - levelStart;
      var leg = intoLeg / cfg.leg;
      mountain.position.z = MTN_FAR + (MTN_NEAR - MTN_FAR) * Math.min(1, leg);
      elMtn.textContent = Math.floor(Math.min(1, leg) * 100) + '%';
      if (intoLeg >= cfg.leg) {
        levelUp();
      }

      // move world
      scrollDz = speed * dt;
      recycleFlora(nearTrees, 4.6, 9.5);
      recycleFlora(farTrees, 9.5, 17);
      recycleFlora(bushes, 4.0, 10.5);
      recycleFlora(tufts, 3.6, 12);
      recycleFlora(canopy, 2.5, 6.5);
      recycleFlora(patches, 3.5, 14);
      recycleFlora(rocks, 3.9, 13);
      recycleFlora(litter, 0.2, 3.2);
      recycleFlora(shrooms, 3.8, 9);
      recycleFlora(signs, 5.1, 5.1); // v8 trail signs
      var i, o;
      for (i = 0; i < clouds.length; i++) {
        o = clouds[i];
        o.position.z += scrollDz * 0.25;
        o.position.x += dt * 0.4;
        if (o.position.z > 20) { o.position.z = -130; o.position.x = (Math.random() - 0.5) * 90; }
      }
      // dust motes drift + scroll
      var dp = dustGeo.attributes.position.array;
      for (i = 0; i < DUST_N; i++) {
        var j3 = i * 3;
        dp[j3] += Math.sin(dustSeed[i] + runT * 0.4) * dt * 0.35;
        dp[j3 + 1] -= dt * 0.25;
        dp[j3 + 2] += scrollDz * 0.9;
        if (dp[j3 + 2] > 10) { dp[j3 + 2] = -60; dp[j3] = (Math.random() - 0.5) * 24; dp[j3 + 1] = 0.5 + Math.random() * 6.5; }
        if (dp[j3 + 1] < 0.3) dp[j3 + 1] = 7;
      }
      dustGeo.attributes.position.needsUpdate = true;
      // Round 1: ambient fireflies — gentle sine drift + scroll with the world
      var fp = flyGeo.attributes.position.array;
      for (i = 0; i < FLY_N; i++) {
        var f3 = i * 3;
        fp[f3] += Math.sin(flySeed[i] + runT * 0.9) * dt * 0.5;
        fp[f3 + 1] += Math.cos(flySeed[i] * 1.3 + runT * 0.7) * dt * 0.3;
        fp[f3 + 2] += scrollDz * 0.85;
        if (fp[f3 + 2] > 10) { fp[f3 + 2] = -55; fp[f3] = (Math.random() - 0.5) * 18; fp[f3 + 1] = 0.8 + Math.random() * 4.5; }
      }
      flyGeo.attributes.position.needsUpdate = true;
      flyPts.material.opacity = Math.min(1, (0.6 + 0.3 * Math.sin(runT * 2.2)) * flyGlow);
      // v5: falling leaves — drift down, sway, scroll with the world
      if (leafPts) {
        var lp = leafGeo.attributes.position.array;
        for (i = 0; i < LEAF_N; i++) {
          var l3 = i * 3;
          lp[l3] += Math.sin(leafSeed[i] + runT * 1.4) * dt * 0.9;
          lp[l3 + 1] -= dt * (0.9 + 0.5 * Math.sin(leafSeed[i] * 2.0));
          lp[l3 + 2] += scrollDz * 0.9;
          if (lp[l3 + 1] < 0.2 || lp[l3 + 2] > 10) {
            lp[l3] = (Math.random() - 0.5) * 22;
            lp[l3 + 1] = 7 + Math.random() * 2.5;
            lp[l3 + 2] = -60 + Math.random() * 20;
          }
        }
        leafGeo.attributes.position.needsUpdate = true;
      }

      for (i = 0; i < hurdles.length; i++) {
        o = hurdles[i];
        if (!o.visible) continue;
        o.position.z += scrollDz;
        if (o.position.z > KILL_Z) { o.visible = false; continue; }
        if (checkHit(o)) { endGame(); }
      }
      for (i = 0; i < flies.length; i++) {
        var fl = flies[i];
        if (!fl.active) continue;
        fl.m.position.z += scrollDz;
        fl.ph += dt * 5;
        fl.m.position.y += Math.sin(fl.ph) * dt * 0.6;
        var s2 = 0.3 + Math.sin(fl.ph * 1.7) * 0.05;
        fl.m.scale.set(s2, s2, s2);
        if (fl.m.position.z > KILL_Z) { fl.active = false; fl.m.visible = false; continue; }
        if (Math.abs(fl.m.position.z) < 0.9 &&
            Math.abs(fl.m.position.x - player.position.x) < 1.0 &&
            Math.abs(fl.m.position.y - (py + 1.2)) < 1.1) {
          fl.active = false; fl.m.visible = false;
          flyCount++;
          elFlies.textContent = flyCount;
        }
      }

      elScore.textContent = score;
    } else {
      // idle: gentle cloud drift behind the overlays
      for (var k = 0; k < clouds.length; k++) {
        clouds[k].position.z += 2.2 * dt * 0.25;
        if (clouds[k].position.z > 20) clouds[k].position.z = -130;
      }
    }

    updatePuffs(dt);
    animateRunner(dt);
    renderer.render(scene, camera);
  }

  /* v8: ⚙ quality toggle — pixel ratio 2/1.5/1, anisotropy 16/8/2,
     shadows 2048/1024/off, particle draw ranges gated. Visuals only. */
  function applyQuality() {
    var eff = qEffective();
    var cap = eff === 'High' ? 2 : eff === 'Medium' ? 1.5 : 1;
    Q_PIXEL_RATIO = Math.min(window.devicePixelRatio || 1, cap);
    renderer.setPixelRatio(Q_PIXEL_RATIO);
    Q_ANISO = eff === 'High' ? 16 : eff === 'Medium' ? 8 : 2;
    var maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : Q_ANISO;
    var aniso = Math.min(Q_ANISO, maxAniso);
    ALL_TEX.forEach(function (t) { t.anisotropy = aniso; t.needsUpdate = true; });
    grassTex.anisotropy = pathTex.anisotropy = aniso;
    Q_SHADOW = eff === 'High' ? 2048 : 1024;
    var shadowsOn = eff !== 'Low';
    if (renderer.shadowMap.enabled !== shadowsOn) {
      renderer.shadowMap.enabled = shadowsOn;
      scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
    }
    sun.castShadow = shadowsOn;
    if (sun.shadow.mapSize.x !== Q_SHADOW) {
      sun.shadow.mapSize.set(Q_SHADOW, Q_SHADOW);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    dustGeo.setDrawRange(0, eff === 'High' ? 130 : eff === 'Medium' ? 90 : 50);
    flyGeo.setDrawRange(0, eff === 'High' ? 26 : eff === 'Medium' ? 18 : 10);
    if (leafPts) { leafPts.visible = eff !== 'Low'; leafGeo.setDrawRange(0, eff === 'High' ? 42 : 24); }
    magicGold.geo.setDrawRange(0, eff === 'High' ? 80 : eff === 'Medium' ? 56 : 26);
    magicTeal.geo.setDrawRange(0, eff === 'High' ? 36 : eff === 'Medium' ? 26 : 12);
    qFx = eff === 'High' ? 1 : eff === 'Medium' ? 0.7 : 0.3;
    qPuffs = eff !== 'Low';
    if (typeof sunGlow !== 'undefined' && sunGlow) sunGlow.visible = eff !== 'Low';
    var btn = document.getElementById('f-quality');
    if (btn) btn.textContent = '\u2699 ' + qMode + (qMode === 'Auto' ? ' (' + eff + ')' : '');
    window.__fdQuality = { mode: qMode, effective: eff, pixelRatioCap: cap, pixelRatio: Q_PIXEL_RATIO, anisotropy: aniso, shadows: shadowsOn, shadowSize: shadowsOn ? Q_SHADOW : 0 };
    resize();
  }
  (function buildQualityButton() {
    var stage = canvas.parentNode;
    if (!stage) return;
    if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'f-quality';
    btn.setAttribute('aria-label', 'Graphics quality');
    btn.style.cssText = 'position:absolute;top:64px;right:10px;z-index:6;background:#0a1f44;color:#fff;' +
      'border:2px solid #fff;border-radius:999px;padding:8px 14px;font:inherit;font-weight:800;' +
      'font-size:.95rem;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)';
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      qMode = Q_MODES[(Q_MODES.indexOf(qMode) + 1) % Q_MODES.length];
      try { localStorage.setItem('wa_fd_quality', qMode); } catch (err) {}
      applyQuality();
    });
    stage.appendChild(btn);
  })();
  applyQuality();

  applyTheme(cfg);
  resize();
  setTimeout(resize, 60);
  frame();
})();
