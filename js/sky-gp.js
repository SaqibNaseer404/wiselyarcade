// Sky GP — Wisely Arcade
// Original 3D flying-car Grand Prix. Own name, own art, own code.
// Career: 10 levels, 3 laps vs 5 AI flying cars through golden rings.
// Time Trial: solo against the clock — every ring adds +2 seconds.
// Points buy Engine / Wings / Boost upgrades in the garage.
// Progress in localStorage (skygp_*).
(function () {
  'use strict';
  if (!window.THREE) return;

  /* ================= Config & persistence ================= */
  var LEVELS = 100, LAPS = 3, RIDERS = 6;
  var POINTS = [100, 75, 60, 45, 30, 20]; // by finishing position
  var UPS = {
    engine: { name: 'Engine', desc: '+7% top speed per stage. Pure sky-straight fury.', costs: [60, 120, 200, 300, 450] },
    wings:  { name: 'Wings',  desc: '+12% handling and climb rate per stage. Carve the sky.', costs: [50, 100, 170, 260, 380] },
    boost:  { name: 'Boost',  desc: '+25% boost power per stage. Longer, stronger burn.', costs: [50, 100, 170, 260, 380] }
  };
  function loadNum(k, d) { try { var v = parseInt(localStorage.getItem(k), 10); return isNaN(v) ? d : v; } catch (e) { return d; } }
  function saveNum(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function loadUp() {
    try {
      var u = JSON.parse(localStorage.getItem('skygp_upg') || 'null');
      if (u) return { engine: u.engine | 0, wings: u.wings | 0, boost: u.boost | 0 };
    } catch (e) {}
    return { engine: 0, wings: 0, boost: 0 };
  }
  var store = {
    level: Math.min(Math.max(loadNum('skygp_level', 1), 1), LEVELS),
    points: loadNum('skygp_points', 0),
    best: loadNum('skygp_best', 0), // best time-trial ring count
    up: loadUp()
  };
  function saveStore() {
    saveNum('skygp_level', store.level); saveNum('skygp_points', store.points);
    saveNum('skygp_best', store.best);
    try { localStorage.setItem('skygp_upg', JSON.stringify(store.up)); } catch (e) {}
  }
  function carStats() {
    return {
      topSpeed: 56 * (1 + 0.07 * store.up.engine),
      accel: 27 * (1 + 0.04 * store.up.engine),
      latRate: 30 * (1 + 0.12 * store.up.wings),   // max lateral m/s
      climbRate: 11 * (1 + 0.12 * store.up.wings), // max climb m/s
      boostPower: 1 + 0.25 * store.up.boost
    };
  }

  /* ================= Renderer / scene ================= */
  var canvas = document.getElementById('ag');
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  } catch (e) { return; }
  /* Graphics quality (wave 2, visuals only): Auto = Medium on mobile/coarse
     pointers, High on desktop. Toggle cycles Auto/High/Medium/Low. */
  var isMobileQ = window.innerWidth < 800 ||
    !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var qMode = 'auto', qTier = isMobileQ ? 'medium' : 'high';
  var texList = [];
  function aniso() {
    var want = qTier === 'high' ? 16 : (qTier === 'medium' ? 8 : 2);
    var max = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : want;
    return Math.min(want, max);
  }
  function regTex(t) { texList.push(t); t.anisotropy = aniso(); return t; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qTier === 'high' ? 2 : 1.5));
  renderer.setSize(960, 600, false);
  if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
  if (THREE.ACESFilmicToneMapping !== undefined) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18; }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87bfe8);
  scene.fog = new THREE.Fog(0x87bfe8, 380, 2400); // far, light haze — clarity first

  var camera = new THREE.PerspectiveCamera(62, 960 / 600, 0.5, 4500);
  scene.add(camera); // camera-child effects (wind streaks) must render

  var hemi = new THREE.HemisphereLight(0xbfdcff, 0x8a9a6a, 1.05);
  scene.add(hemi);
  var sunLight = new THREE.DirectionalLight(0xfff2d8, 1.15);
  sunLight.position.set(300, 420, -520);
  sunLight.castShadow = qTier !== 'low';
  sunLight.shadow.mapSize.set(qTier === 'high' ? 2048 : 1024, qTier === 'high' ? 2048 : 1024);
  sunLight.shadow.camera.left = -75; sunLight.shadow.camera.right = 75;
  sunLight.shadow.camera.top = 75; sunLight.shadow.camera.bottom = -75;
  sunLight.shadow.camera.near = 80; sunLight.shadow.camera.far = 760;
  sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.5;
  scene.add(sunLight);
  scene.add(sunLight.target); // shadow frustum follows the player (see frame loop)

  function applyQuality(tier) {
    qTier = tier;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,
      tier === 'high' ? 2 : (tier === 'medium' ? 1.5 : 1)));
    renderer.setSize(960, 600, false);
    sunLight.castShadow = tier !== 'low';
    var sz = tier === 'high' ? 2048 : (tier === 'medium' ? 1024 : 512);
    if (sunLight.shadow.mapSize.x !== sz) {
      sunLight.shadow.mapSize.set(sz, sz);
      if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
    }
    texList.forEach(function (t) { t.anisotropy = aniso(); t.needsUpdate = true; });
    if (typeof clouds !== 'undefined' && clouds) {
      clouds.forEach(function (c, i) { c.g.visible = tier !== 'low' || i % 2 === 0; });
    }
    if (typeof wisps !== 'undefined' && wisps) {
      wisps.forEach(function (w) { w.g.visible = tier !== 'low'; });
    }
  }
  // ⚙ quality toggle (top-left, under the HUD)
  var qBtn = document.createElement('button');
  qBtn.id = 'ag-quality-btn'; qBtn.type = 'button';
  qBtn.textContent = '⚙A';
  qBtn.title = 'Graphics quality: Auto';
  qBtn.setAttribute('aria-label', 'Graphics quality: Auto');
  qBtn.addEventListener('click', function () {
    var modes = ['auto', 'high', 'medium', 'low'];
    qMode = modes[(modes.indexOf(qMode) + 1) % modes.length];
    applyQuality(qMode === 'auto' ? (isMobileQ ? 'medium' : 'high') : qMode);
    qBtn.textContent = '⚙' + qMode.charAt(0).toUpperCase();
    qBtn.title = 'Graphics quality: ' + qMode.charAt(0).toUpperCase() + qMode.slice(1);
    qBtn.setAttribute('aria-label', qBtn.title);
  });
  if (canvas.parentNode) canvas.parentNode.appendChild(qBtn);

  // visible sun disc + glow (fixed in the sky, fog-proof)
  (function buildSun() {
    var dir = new THREE.Vector3(0.42, 0.46, -0.72).normalize();
    var glow = new THREE.Mesh(new THREE.CircleGeometry(210, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff7cf, transparent: true, opacity: 0.35, fog: false }));
    glow.position.copy(dir).multiplyScalar(2600); glow.lookAt(0, 0, 0); scene.add(glow);
    var disc = new THREE.Mesh(new THREE.CircleGeometry(95, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false }));
    disc.position.copy(dir).multiplyScalar(2550); disc.lookAt(0, 0, 0); scene.add(disc);
    var glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xfff0b3, transparent: true, opacity: 0.55, fog: false, depthWrite: false }));
    glare.position.copy(dir).multiplyScalar(2450); glare.scale.set(1050, 1050, 1); scene.add(glare);
  })();

  // gradient sky dome (deep zenith -> bright horizon), re-tinted per theme.
  // Colours are set with Color.set(...) only — never Color.copy(number).
  var skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x3f83c4) },
      horizon: { value: new THREE.Color(0xcfe8fa) },
      bottom: { value: new THREE.Color(0xe6f0dc) }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position;' +
      ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom;' +
      ' varying vec3 vP; void main(){ float h = normalize(vP).y;' +
      ' vec3 c = h > 0.0 ? mix(horizon, top, pow(h, 0.5))' +
      '                  : mix(horizon, bottom, pow(-h, 0.55));' +
      ' gl_FragColor = vec4(c, 1.0); }'
  });
  var skyDome = new THREE.Mesh(new THREE.SphereGeometry(3300, 24, 16), skyDomeMat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);
  function setSkyTheme(th) {
    scene.background.set(th.sky);
    scene.fog.color.set(th.sky);
    hemi.color.set(th.hemi);
    skyDomeMat.uniforms.horizon.value.set(th.sky).lerp(new THREE.Color(0xffffff), 0.38);
    skyDomeMat.uniforms.top.value.set(th.sky).offsetHSL(0, 0.10, -0.17);
    skyDomeMat.uniforms.bottom.value.set(th.sky).lerp(new THREE.Color(0xdfeecf), 0.55);
  }

  /* ================= Track (floating spline) ================= */
  var SAMPLES = 900;
  var BASE_CTRL = [ // [x, z, altitude] — a gentle sky circuit, y ≈ 62–92
    [0, -200, 78], [110, -195, 66], [190, -150, 84], [215, -70, 72], [170, -10, 90],
    [180, 70, 68], [120, 130, 82], [30, 110, 64], [-50, 140, 86], [-90, 80, 74],
    [-160, 90, 92], [-200, 20, 70], [-160, -60, 84], [-170, -140, 64], [-90, -170, 80]
  ];
  // deterministic per-level randomness: same map on every visit
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // every level is its own sky: own layout, own DAYTIME theme
  var THEMES = [
    { name: 'Morning Blue',      sky: 0x87bfe8, hemi: 0xbfdcff, accent: '#0284c7', accentN: 0x38bdf8 },
    { name: 'Dawn Glow',         sky: 0xf6cf9e, hemi: 0xffd9b0, accent: '#ea580c', accentN: 0xfb923c },
    { name: 'Fresh Sky',         sky: 0x8fd3e8, hemi: 0xc4ecf5, accent: '#0d9488', accentN: 0x2dd4bf },
    { name: 'Midday Bright',     sky: 0x5fb2ec, hemi: 0xbfe0ff, accent: '#2563eb', accentN: 0x60a5fa },
    { name: 'Azure Coast',       sky: 0x67c6de, hemi: 0xc2ecf2, accent: '#0891b2', accentN: 0x22d3ee },
    { name: 'Golden Afternoon',  sky: 0xf2cd8f, hemi: 0xffe3ae, accent: '#d97706', accentN: 0xfbbf24 },
    { name: 'Peach Sky',         sky: 0xf6c6c8, hemi: 0xffdfe0, accent: '#db2777', accentN: 0xf472b6 },
    { name: 'Crystal Clear',     sky: 0xa5dcf2, hemi: 0xd8f3ff, accent: '#0284c7', accentN: 0x38bdf8 },
    { name: 'Tropical Noon',     sky: 0x5fc9d9, hemi: 0xc0f2e8, accent: '#059669', accentN: 0x34d399 },
    { name: "Champion's Sunrise", sky: 0xffd9a0, hemi: 0xffe7bd, accent: '#b45309', accentN: 0xf59e0b }
  ];
  // Levels 11-100 cycle the 10 skies in harder rounds (Azure Bay II, III...)
  function themeFor(lv) {
    if (lv <= 10) return THEMES[lv - 1];
    var base = THEMES[(lv - 1) % 10];
    var cyc = Math.floor((lv - 1) / 10);
    var ROMAN = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    var copy = {}; for (var k in base) copy[k] = base[k];
    copy.name = base.name + ' ' + (ROMAN[cyc - 1] || ('+' + cyc));
    return copy;
  }
  function layoutFor(lv) {
    if (lv === 1) return BASE_CTRL.map(function (p) { return new THREE.Vector3(p[0], p[2], p[1]); });
    var rand = rng(lv * 7919 + 101);
    var rot = rand() * Math.PI * 2, cos = Math.cos(rot), sin = Math.sin(rot);
    var mirror = (lv % 2 === 0) ? -1 : 1;
    var raw = BASE_CTRL.map(function (p, i) {
      var x = p[0] * (0.84 + rand() * 0.36) * mirror;
      var z = p[1] * (0.84 + rand() * 0.36);
      var y = 74 + Math.sin(i * 1.93 + lv * 2.7) * 11 + (rand() * 8 - 4);
      y = Math.max(56, Math.min(96, y));
      return [x * cos - z * sin, x * sin + z * cos, y];
    });
    var n = raw.length;
    return raw.map(function (p, i) {
      var a = raw[(i + n - 1) % n], b = raw[(i + 1) % n];
      return new THREE.Vector3(
        p[0] * 0.7 + (a[0] + b[0]) * 0.15,
        p[2] * 0.7 + (a[2] + b[2]) * 0.15,
        p[1] * 0.7 + (a[1] + b[1]) * 0.15);
    });
  }
  var curve = null, pts = [], tans = [], curvs = [], trackLen = 0, segLen = 1;
  function computeTrack(ctrl) {
    curve = new THREE.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.6);
    pts = curve.getSpacedPoints(SAMPLES);
    trackLen = curve.getLength();
    segLen = trackLen / SAMPLES;
    tans = []; curvs = [];
    for (var i = 0; i < SAMPLES; i++) {
      var a = pts[i], b = pts[(i + 1) % SAMPLES], c = pts[(i + 2) % SAMPLES];
      var t1 = new THREE.Vector3().subVectors(b, a).normalize();
      var t2 = new THREE.Vector3().subVectors(c, b).normalize();
      tans.push(t1.clone());
      var cross = t1.x * t2.z - t1.z * t2.x;
      var dot = Math.max(-1, Math.min(1, t1.dot(t2)));
      curvs.push(Math.atan2(cross, dot) / segLen);
    }
  }
  // s = arclength, lat = lateral metres (left +), alt = metres above the spline
  function trackPoint(s, lat, alt, out) {
    s = ((s % trackLen) + trackLen) % trackLen;
    var f = s / segLen, i0 = Math.floor(f) % SAMPLES, fr = f - Math.floor(f);
    var p0 = pts[i0], p1 = pts[(i0 + 1) % SAMPLES];
    out = out || new THREE.Vector3();
    out.lerpVectors(p0, p1, fr);
    var t = tans[i0];
    var nx = -t.z, nz = t.x, nl = Math.sqrt(nx * nx + nz * nz) || 1;
    out.x += (nx / nl) * lat;
    out.z += (nz / nl) * lat;
    out.y += alt || 0;
    return out;
  }
  function trackTangent(s, out) {
    s = ((s % trackLen) + trackLen) % trackLen;
    out = out || new THREE.Vector3();
    return out.copy(tans[Math.floor(s / segLen) % SAMPLES]);
  }
  function trackCurve(s) {
    s = ((s % trackLen) + trackLen) % trackLen;
    return curvs[Math.floor(s / segLen) % SAMPLES];
  }
  function canvasTex(w, h, draw, rx, ry) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rx) t.repeat.set(rx, ry || 1);
    if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
    return regTex(t);
  }

  /* ================= Visual helpers (overhaul) ================= */
  var _softTex = null;
  function softTex() {
    if (_softTex) return _softTex;
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    _softTex = regTex(new THREE.CanvasTexture(c));
    return _softTex;
  }
  var _skyEnv = null;
  function skyEnv() {
    if (_skyEnv) return _skyEnv;
    function face(top, mid, bot) {
      var c = document.createElement('canvas'); c.width = 4; c.height = 64;
      var x = c.getContext('2d');
      var g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot);
      x.fillStyle = g; x.fillRect(0, 0, 4, 64);
      return c;
    }
    var side = face('#3f8fd2', '#a8d4f5', '#e8f3e2');
    var up = face('#2f7fc4', '#6fb3e8', '#a8d4f5');
    var dn = face('#7d9c5f', '#67914e', '#55793f');
    _skyEnv = new THREE.CubeTexture([side, side, up, dn, side, side]);
    _skyEnv.needsUpdate = true;
    return _skyEnv;
  }
  function photoTex(file, rx, ry, onload) {
    try {
      new THREE.TextureLoader().load('../images/textures/' + file, function (t) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if (rx) t.repeat.set(rx, ry || 1);
        if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
        regTex(t); // anisotropy 16/8/2 by quality tier
        if (onload) onload(t);
      });
    } catch (e) {}
  }

  /* ================= Sky-lane (faint holo ribbon + glow edges) ================= */
  function buildLane(grp, th) {
    function ribbon(lat0, lat1, yOff, mat) {
      var pos = [], idx = [];
      for (var i = 0; i <= SAMPLES; i++) {
        var s = (i % SAMPLES) * segLen;
        var pL = trackPoint(s, lat0, yOff), pR = trackPoint(s, lat1, yOff);
        pos.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
        if (i < SAMPLES) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      var nor = [];
      for (var ni = 0; ni < pos.length / 3; ni++) nor.push(0, 1, 0); // up: shadow catcher needs normals
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      var m = new THREE.Mesh(g, mat);
      grp.add(m);
      return m;
    }
    // soft shadow catcher just under the holo lane (quality-gated sun shadows)
    var catcher = ribbon(-17, 17, -1.78, new THREE.ShadowMaterial({
      opacity: 0.26, side: THREE.DoubleSide }));
    catcher.receiveShadow = true;
    ribbon(-17, 17, -1.6, new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
    var edgeMat = new THREE.MeshBasicMaterial({
      color: th.accentN, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide });
    ribbon(-17.7, -16.5, -1.6, edgeMat);
    ribbon(16.5, 17.7, -1.6, edgeMat);
    // centre guide dashes + glowing edge buoys (instanced: 3 draw calls total)
    var dummy = new THREE.Object3D();
    var dashN = Math.floor(trackLen / 18);
    var dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 6.5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38,
        depthWrite: false, side: THREE.DoubleSide }), dashN);
    for (var di = 0; di < dashN; di++) {
      var ds = di * 18;
      var dp = trackPoint(ds, 0, -1.52), dt2 = trackTangent(ds, new THREE.Vector3());
      dummy.position.copy(dp);
      dummy.lookAt(dp.x + dt2.x, dp.y + dt2.y, dp.z + dt2.z);
      dummy.rotateX(-Math.PI / 2);
      dummy.updateMatrix();
      dashes.setMatrixAt(di, dummy.matrix);
    }
    grp.add(dashes);
    var buoyN = Math.floor(trackLen / 55);
    var buoys = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 10, 8),
      new THREE.MeshBasicMaterial({ color: th.accentN }), buoyN * 2);
    var caps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.27, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff }), buoyN * 2);
    for (var bi = 0; bi < buoyN; bi++) {
      [-17.2, 17.2].forEach(function (lat, side) {
        var bp = trackPoint(bi * 55, lat, -0.4);
        dummy.position.copy(bp); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        buoys.setMatrixAt(bi * 2 + side, dummy.matrix);
        dummy.position.y += 0.62; dummy.updateMatrix();
        caps.setMatrixAt(bi * 2 + side, dummy.matrix);
      });
    }
    grp.add(buoys); grp.add(caps);
  }

  // Start gate: floating pylons + banner + golden start ring
  function buildStart(grp, th) {
    var mid = trackPoint(0, 0, 0), t = trackTangent(0, new THREE.Vector3());
    var n = new THREE.Vector3(-t.z, 0, t.x).normalize();
    var poleM = new THREE.MeshPhongMaterial({ color: 0x8d99ae, shininess: 60, specular: 0xbcd2e8 });
    photoTex('metal-color.jpg', 1, 3, function (t) { poleM.map = t; poleM.color.setHex(0xdfe6ee); poleM.needsUpdate = true; });
    [-21, 21].forEach(function (lat) {
      var pole = new THREE.Mesh(new THREE.BoxGeometry(1.6, 26, 1.6), poleM);
      pole.position.set(mid.x + n.x * lat, mid.y + 3, mid.z + n.z * lat);
      pole.rotation.y = Math.atan2(t.x, t.z);
      grp.add(pole);
      var tip = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10),
        new THREE.MeshBasicMaterial({ color: th.accentN }));
      tip.position.set(pole.position.x, mid.y + 16.5, pole.position.z);
      grp.add(tip);
    });
    var banner = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_BANNER, 3.4, 0.6),
      new THREE.MeshPhongMaterial({ map: canvasTex(1024, 128, function (x, w, h) {
        x.fillStyle = '#0b3d63'; x.fillRect(0, 0, w, h);
        for (var cx = 0; cx < w; cx += 32) { // chequered trim, top and bottom
          x.fillStyle = (cx / 32) % 2 ? '#ffffff' : '#111827';
          x.fillRect(cx, 0, 32, 16); x.fillRect(cx, h - 16, 32, 16);
        }
        x.fillStyle = th.accent; x.fillRect(0, 20, w, 5); x.fillRect(0, h - 25, w, 5);
        x.fillStyle = '#ffffff'; x.font = '900 62px Nunito, sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('SKY GP  •  WISELY ARCADE', w / 2, h / 2 + 2);
      }) }));
    banner.position.set(mid.x, mid.y + 14.5, mid.z);
    banner.rotation.y = Math.atan2(t.x, t.z);
    grp.add(banner);
    // readable START boards on both pylons (both faces)
    var startTex = canvasTex(320, 200, function (x, w, h) {
      x.fillStyle = '#0b3d63'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#ffd23c'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = '#ffd23c'; x.font = '900 84px Nunito, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('START', w / 2, h / 2 - 18);
      x.fillStyle = '#ffffff'; x.font = '800 34px Nunito, sans-serif';
      x.fillText('3 LAPS · 5 RIVALS', w / 2, h / 2 + 52);
    });
    [-21, 21].forEach(function (lat) {
      [0, Math.PI].forEach(function (flip) {
        var sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.9),
          new THREE.MeshBasicMaterial({ map: startTex }));
        sign.position.set(mid.x + n.x * lat, mid.y + 9.5, mid.z + n.z * lat);
        sign.rotation.y = Math.atan2(t.x, t.z) + flip;
        sign.translateZ(0.95);
        grp.add(sign);
      });
    });
  }
  var ROAD_HALF_BANNER = 43;

  // Floating sponsor-style billboards beside the lane (visual only, off-line).
  function buildBillboards(grp, th) {
    var boards = [
      ['SKY GP', 'FLY CALM · AIM HIGH'],
      ['WISELY ARCADE', 'PLAY · LEARN · REPEAT'],
      ['GOLDEN RINGS', 'THREAD ONE = + BOOST'],
      ['AIM HIGH', 'LAND PATIENT']
    ];
    boards.forEach(function (b, i) {
      var s = trackLen * (0.16 + i * 0.24);
      var lat = (i % 2 ? 37 : -37);
      var p = trackPoint(s, lat, 5), tp = trackPoint(s, 0, 5);
      var tex = canvasTex(640, 240, function (x, w, h) {
        x.fillStyle = '#0b2c47'; x.fillRect(0, 0, w, h);
        x.fillStyle = th.accent; x.fillRect(0, 0, w, 18); x.fillRect(0, h - 18, w, 18);
        x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 6;
        x.strokeRect(14, 14, w - 28, h - 28);
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = '#ffffff'; x.font = '900 76px Nunito, sans-serif';
        x.fillText(b[0], w / 2, h / 2 - 34);
        x.fillStyle = '#ffd23c'; x.font = '800 40px Nunito, sans-serif';
        x.fillText(b[1], w / 2, h / 2 + 48);
      });
      var sideM = new THREE.MeshPhongMaterial({ color: 0x334155, shininess: 40 });
      var faceM = new THREE.MeshBasicMaterial({ map: tex });
      var board = new THREE.Mesh(new THREE.BoxGeometry(17, 6.4, 0.5),
        [sideM, sideM, sideM, sideM, faceM, faceM]);
      board.position.copy(p);
      board.lookAt(tp.x, tp.y, tp.z);
      grp.add(board);
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 20, 8),
        new THREE.MeshPhongMaterial({ color: 0x8d99ae, shininess: 60, specular: 0xbcd2e8 }));
      pole.position.set(p.x, p.y - 12.5, p.z);
      grp.add(pole);
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd23c }));
      lamp.position.set(p.x, p.y + 3.8, p.z);
      grp.add(lamp);
    });
  }

  /* ================= Rings ================= */
  var RING_RADIUS = 7;
  var rings = []; // {s, lat, alt, mesh, mat, flashT}
  var nextRingIdx = 0, ringLapBase = 0, ringsHit = 0;
  function buildRings(grp, rand) {
    rings = [];
    var count = Math.max(6, Math.round(trackLen / 200));
    var spacing = trackLen / count;
    for (var i = 0; i < count; i++) {
      var s = (i + 0.5) * spacing + (rand() - 0.5) * 50;
      var lat = (rand() * 2 - 1) * 13;
      var alt = 2 + rand() * 15;
      var mat = new THREE.MeshPhongMaterial({ color: 0x9a7b24, emissive: 0x2e2305, shininess: 90, specular: 0xffe9a8, envMap: skyEnv(), reflectivity: 0.5 });
      var mesh = new THREE.Mesh(new THREE.TorusGeometry(RING_RADIUS, 0.5, 16, 44), mat);
      var p = trackPoint(s, lat, alt), t = trackTangent(s, new THREE.Vector3());
      mesh.position.copy(p);
      mesh.lookAt(p.clone().add(t));
      var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffd23c, transparent: true, opacity: 0.08, depthWrite: false }));
      glow.scale.set(RING_RADIUS * 3.6, RING_RADIUS * 3.6, 1);
      mesh.add(glow);
      var disc = new THREE.Mesh(new THREE.CircleGeometry(RING_RADIUS - 0.7, 36),
        new THREE.MeshBasicMaterial({ map: softTex(), color: 0xffdf7e, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }));
      mesh.add(disc);
      grp.add(mesh);
      rings.push({ s: s, lat: lat, alt: alt, mesh: mesh, mat: mat, flashT: 0, glow: glow });
    }
    nextRingIdx = 0; ringLapBase = 0; ringsHit = 0;
    highlightRings();
  }
  function highlightRings() {
    rings.forEach(function (r, i) {
      if (r.flashT > 0) return;
      r.mat.color.setHex(i === nextRingIdx ? 0xffd23c : 0x9a7b24);
      if (r.mat.emissive) r.mat.emissive.setHex(i === nextRingIdx ? 0x8a6400 : 0x2e2305);
      if (r.glow) r.glow.material.opacity = (i === nextRingIdx) ? 0.55 : 0.08;
    });
  }

  /* ================= Clouds ================= */
  var clouds = [], wisps = [];
  function buildClouds(grp, rand) {
    clouds = []; wisps = [];
    var topM = new THREE.SpriteMaterial({ map: softTex(), color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false });
    var botM = new THREE.SpriteMaterial({ map: softTex(), color: 0xc9dcee, transparent: true, opacity: 0.7, depthWrite: false });
    for (var i = 0; i < 34; i++) {
      var cl = new THREE.Group();
      var puffs = 3 + Math.floor(rand() * 3);
      for (var j = 0; j < puffs; j++) {
        var r = 3.5 + rand() * 5.5;
        var sp = new THREE.Sprite(j % 2 ? topM : botM);
        sp.position.set((rand() - 0.5) * 11, (rand() - 0.5) * 2.4, (rand() - 0.5) * 6);
        var ss = r * 2.15;
        sp.scale.set(ss, ss * 0.52, 1);
        cl.add(sp);
      }
      var s = rand() * trackLen;
      var side = rand() < 0.5 ? -1 : 1;
      var lat = side * (30 + rand() * 110);
      var alt = -58 + rand() * 100; // some below the lane, some above
      var p = trackPoint(s, lat, alt);
      cl.position.copy(p);
      var sc = 0.8 + rand() * 1.3; cl.scale.set(sc, sc, sc);
      grp.add(cl);
      clouds.push({ g: cl, spd: 0.5 + rand() * 1.1 });
    }
    // wispy high clouds — own fixed-seed rng, so the world rand sequence is untouched
    var wrand = rng(424243);
    var wmat = new THREE.SpriteMaterial({ map: softTex(), color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false, fog: false });
    for (var w = 0; w < 9; w++) {
      var ws = new THREE.Sprite(wmat);
      ws.position.set((wrand() - 0.5) * 3200, 150 + wrand() * 130, (wrand() - 0.5) * 3200);
      var wsc = 260 + wrand() * 220;
      ws.scale.set(wsc, wsc * 0.30, 1);
      grp.add(ws);
      wisps.push({ g: ws, spd: 1.2 + wrand() * 1.4 });
    }
  }
  function stepClouds(dt) {
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      c.g.position.x += c.spd * dt;
      if (c.g.position.x > 850) c.g.position.x = -850;
    }
    for (var w = 0; w < wisps.length; w++) {
      var wp = wisps[w];
      wp.g.position.x += wp.spd * dt;
      if (wp.g.position.x > 1900) wp.g.position.x = -1900;
    }
    // wind streaks only live in race/countdown camera space — fade them out elsewhere
    if (streaks && state !== 'race' && state !== 'countdown' && streaks.material.opacity > 0) {
      streaks.material.opacity = Math.max(0, streaks.material.opacity - dt * 2);
      if (streaks.material.opacity === 0) streaks.visible = false;
    }
  }

  /* ================= Ground far below ================= */
  function buildGround(grp, rand) {
    // patchwork of fields with photographic grass grain (the live grass photo
    // texture is drawn into every cell once it loads, tinted per field)
    var gc = document.createElement('canvas'); gc.width = gc.height = 2048;
    var gx = gc.getContext('2d');
    function drawPatchwork(img) {
      var R = rng(777);
      var palette = ['#7cab58', '#8fb964', '#6f9c4e', '#a9bd72', '#c9bc82', '#9db873', '#86a860', '#b5a06b'];
      var cell = 128;
      gx.fillStyle = '#7cab58'; gx.fillRect(0, 0, 2048, 2048);
      for (var r = 0; r < 16; r++) for (var c = 0; c < 16; c++) {
        var col = palette[Math.floor(R() * palette.length)];
        var px = c * cell, py = r * cell;
        if (img) {
          gx.save(); gx.beginPath(); gx.rect(px, py, cell, cell); gx.clip();
          gx.globalAlpha = 0.55;
          var sc = 300 + R() * 320;
          gx.drawImage(img, px - R() * 140, py - R() * 140, sc, sc);
          gx.restore();
          gx.globalAlpha = 0.36; gx.fillStyle = col; gx.fillRect(px, py, cell, cell);
          gx.globalAlpha = 1;
        } else {
          gx.fillStyle = col; gx.fillRect(px, py, cell, cell);
        }
        var kind = R();
        if (kind < 0.30) { // crop rows
          gx.strokeStyle = 'rgba(70,90,40,.35)'; gx.lineWidth = 4;
          for (var lx = px + 16; lx < px + cell; lx += 24) { gx.beginPath(); gx.moveTo(lx, py + 6); gx.lineTo(lx, py + cell - 6); gx.stroke(); }
        } else if (kind < 0.42) { // ploughed diagonals
          gx.strokeStyle = 'rgba(110,88,52,.38)'; gx.lineWidth = 6;
          for (var d = -cell; d < cell; d += 28) { gx.beginPath(); gx.moveTo(px + d, py + cell); gx.lineTo(px + d + cell, py); gx.stroke(); }
        } else if (kind < 0.48) { // copse of trees
          gx.fillStyle = 'rgba(46,84,36,.8)';
          for (var tr = 0; tr < 7; tr++) { gx.beginPath(); gx.arc(px + 16 + R() * (cell - 32), py + 16 + R() * (cell - 32), 7 + R() * 6, 0, 7); gx.fill(); }
        }
        gx.strokeStyle = 'rgba(96,84,58,.5)'; gx.lineWidth = 4;
        gx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
        if (R() < 0.32) { gx.fillStyle = 'rgba(122,102,72,.55)'; gx.fillRect(px, py + cell / 2 - 4, cell, 8); }
      }
      // winding river + a pale main road across the patchwork
      gx.lineCap = 'round';
      function riverPath() {
        gx.beginPath(); gx.moveTo(-40, 1024);
        gx.bezierCurveTo(420, 760, 760, 1280, 1120, 1024);
        gx.bezierCurveTo(1460, 780, 1760, 1260, 2100, 1024);
      }
      gx.strokeStyle = 'rgba(84,160,205,.85)'; gx.lineWidth = 54;
      riverPath(); gx.stroke();
      gx.strokeStyle = 'rgba(165,216,242,.9)'; gx.lineWidth = 30;
      riverPath(); gx.stroke();
      gx.strokeStyle = 'rgba(226,222,210,.95)'; gx.lineWidth = 22;
      gx.beginPath(); gx.moveTo(-40, 2088); gx.lineTo(2088, -40); gx.stroke();
      gx.strokeStyle = 'rgba(120,116,104,.8)'; gx.lineWidth = 4; gx.setLineDash([36, 30]);
      gx.beginPath(); gx.moveTo(-40, 2088); gx.lineTo(2088, -40); gx.stroke();
      gx.setLineDash([]);
    }
    drawPatchwork(null);
    var gtex = regTex(new THREE.CanvasTexture(gc));
    gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(7, 7);
    if (THREE.sRGBEncoding !== undefined) gtex.encoding = THREE.sRGBEncoding;
    photoTex('grass-color.jpg', 1, 1, function (t) { drawPatchwork(t.image); gtex.needsUpdate = true; });
    var g = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200),
      new THREE.MeshLambertMaterial({ map: gtex }));
    g.rotation.x = -Math.PI / 2; g.position.y = -140;
    g.receiveShadow = true;
    grp.add(g);
    // instanced cone trees scattered over the fields (own rng: world sequence untouched)
    var trand = rng(987654);
    var trees = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 8, 7),
      new THREE.MeshLambertMaterial({ color: 0x2a5226 }), 260);
    var tdummy = new THREE.Object3D();
    for (var ti = 0; ti < 260; ti++) {
      var tx = (trand() - 0.5) * 1900, tz = (trand() - 0.5) * 1900;
      if (Math.abs(tx - 120) < 190 && Math.abs(tz - 60) < 190) { tx += 420; } // keep the city clear
      var tsc = 0.8 + trand() * 1.1;
      tdummy.position.set(tx, -140 + 4 * tsc, tz);
      tdummy.scale.set(tsc, tsc, tsc);
      tdummy.rotation.y = trand() * 6.28;
      tdummy.updateMatrix();
      trees.setMatrixAt(ti, tdummy.matrix);
    }
    grp.add(trees);
    // city cluster: windowed facades + detailed roofs
    var facadeTex = canvasTex(512, 512, function (x, w, h) {
      x.fillStyle = '#a7b1bd'; x.fillRect(0, 0, w, h);
      for (var r2 = 0; r2 < 16; r2++) for (var c2 = 0; c2 < 10; c2++) {
        var v = Math.random();
        x.fillStyle = v < 0.16 ? '#eef6fc' : (v < 0.52 ? '#5d7186' : '#35485e');
        x.fillRect(16 + c2 * 49, 16 + r2 * 30, 34, 19);
        x.fillStyle = 'rgba(255,255,255,.35)';
        x.fillRect(16 + c2 * 49, 16 + r2 * 30, 34, 4);
      }
    });
    var roofTex = canvasTex(256, 256, function (x, w, h) {
      x.fillStyle = '#90969d'; x.fillRect(0, 0, w, h);
      for (var i2 = 0; i2 < 900; i2++) { x.fillStyle = 'rgba(52,56,62,' + (Math.random() * 0.22) + ')'; x.fillRect(Math.random() * w, Math.random() * h, 5, 5); }
      x.strokeStyle = 'rgba(42,46,52,.55)'; x.lineWidth = 12; x.strokeRect(0, 0, w, h);
      x.fillStyle = '#7d838b'; x.fillRect(w * 0.3, h * 0.32, w * 0.24, h * 0.2);
      x.fillStyle = '#848b93'; x.fillRect(w * 0.62, h * 0.6, w * 0.16, h * 0.14);
    });
    var facadeM = [0xffffff, 0xdfe5ea, 0xf0e7d3].map(function (tint) {
      return new THREE.MeshLambertMaterial({ map: facadeTex, color: tint });
    });
    var roofM = new THREE.MeshLambertMaterial({ map: roofTex });
    for (var i = 0; i < 140; i++) {
      var bw = 14 + rand() * 20, bd = 14 + rand() * 20, bh = 12 + rand() * 42;
      var fm = facadeM[i % facadeM.length];
      var b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [fm, fm, roofM, roofM, fm, fm]);
      b.position.set(120 + (rand() - 0.5) * 320, -140 + bh / 2, 60 + (rand() - 0.5) * 320);
      grp.add(b);
    }
  }

  /* ================= Birds ================= */
  var flocks = [];
  function makeBird() {
    var g = new THREE.Group();
    var dark = new THREE.MeshLambertMaterial({ color: 0x2f3844 });
    var light = new THREE.MeshLambertMaterial({ color: 0xe9e5da });
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), dark);
    body.scale.set(0.8, 0.7, 2.3); g.add(body);
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 6), light);
    belly.scale.set(0.72, 0.55, 2.0); belly.position.set(0, -0.1, 0.05); g.add(belly);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), dark);
    head.position.set(0, 0.08, 0.75); g.add(head);
    var throat = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), light);
    throat.position.set(0, -0.03, 0.82); g.add(throat);
    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.46, 6),
      new THREE.MeshLambertMaterial({ color: 0xf59e0b }));
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.08, 1.08); g.add(beak);
    var tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.55), dark);
    tail.position.set(0, 0.03, -0.95); tail.rotation.x = -0.15; g.add(tail);
    function wing(side) {
      var wg = new THREE.Group();
      var geo = new THREE.BoxGeometry(1.6, 0.06, 0.55);
      geo.translate(side * 0.8, 0, 0);
      var w = new THREE.Mesh(geo, dark);
      wg.add(w);
      var tipGeo = new THREE.BoxGeometry(0.5, 0.05, 0.5);
      tipGeo.translate(side * 1.78, 0, -0.02);
      var tip = new THREE.Mesh(tipGeo, light);
      wg.add(tip);
      wg.position.set(side * 0.15, 0.12, 0);
      g.add(wg); return wg;
    }
    g.userData.wl = wing(-1);
    g.userData.wr = wing(1);
    g.traverse(function (n) { if (n.isMesh) n.castShadow = true; });
    return g;
  }
  function buildBirds(grp, rand) {
    flocks = [];
    for (var f = 0; f < 3; f++) {
      var g = new THREE.Group();
      var birds = [];
      var offs = [[0, 0, 0]];
      for (var k = 1; k <= 3; k++) { offs.push([-1.7 * k, 0.25 * k, -1.5 * k]); offs.push([1.7 * k, 0.25 * k, -1.5 * k]); }
      for (var b = 0; b < offs.length; b++) {
        var bird = makeBird();
        bird.position.set(offs[b][0], offs[b][1], offs[b][2]);
        g.add(bird);
        birds.push({ g: bird, off: new THREE.Vector3(offs[b][0], offs[b][1], offs[b][2]), phase: rand() * 6.28 });
      }
      grp.add(g);
      var anchorS = (f / 3) * trackLen + rand() * 120;
      flocks.push({
        g: g, birds: birds,
        anchor: trackPoint(anchorS, (rand() - 0.5) * 10, 5),
        radius: 17 + rand() * 8, ang: rand() * 6.28,
        angSpd: (0.055 + rand() * 0.035) * (f % 2 ? -1 : 1),
        scatterT: 0, cooldown: 0
      });
    }
  }
  var _bv = new THREE.Vector3();
  function stepBirds(dt, t) {
    for (var f = 0; f < flocks.length; f++) {
      var fl = flocks[f];
      fl.ang += fl.angSpd * dt;
      var cx = fl.anchor.x + Math.cos(fl.ang) * fl.radius;
      var cz = fl.anchor.z + Math.sin(fl.ang) * fl.radius;
      var cy = fl.anchor.y + Math.sin(fl.ang * 0.9) * 3.5;
      fl.g.position.set(cx, cy, cz);
      var dirx = -Math.sin(fl.ang) * Math.sign(fl.angSpd), dirz = Math.cos(fl.ang) * Math.sign(fl.angSpd);
      fl.g.rotation.y = Math.atan2(dirx, dirz);
      if (fl.scatterT > 0) fl.scatterT = Math.max(0, fl.scatterT - dt * 0.8);
      if (fl.cooldown > 0) fl.cooldown -= dt;
      for (var b = 0; b < fl.birds.length; b++) {
        var bd = fl.birds[b];
        var sc = 1 + fl.scatterT * 0.9;
        bd.g.position.set(bd.off.x * sc, bd.off.y + fl.scatterT * 2.2 + Math.sin(t * 8.6 + bd.phase) * 0.07, bd.off.z * sc);
        var flap = Math.sin(t * 8.6 + bd.phase) * 0.5 + Math.sin(t * 17.2 + bd.phase) * 0.06;
        bd.g.userData.wl.rotation.z = -flap;
        bd.g.userData.wr.rotation.z = flap;
      }
    }
  }
  function birdHitCheck(p) {
    if (!p || p.done) return;
    for (var f = 0; f < flocks.length; f++) {
      var fl = flocks[f];
      if (fl.cooldown > 0) continue;
      for (var b = 0; b < fl.birds.length; b++) {
        fl.birds[b].g.getWorldPosition(_bv);
        if (_bv.distanceToSquared(p.mesh.position) < 17.6) { // ~4.2 m
          p.speed *= 0.55;
          fl.scatterT = 1; fl.cooldown = 2;
          toast('🪶 BIRDS! Watch the flock!');
          beep(196, 0.22);
          return;
        }
      }
    }
  }

  /* ================= Airplanes (ambient, no collision) ================= */
  var planes = [];
  function makePlane() {
    var g = new THREE.Group();
    var env = skyEnv();
    var white = new THREE.MeshPhongMaterial({ color: 0xf4f7fa, shininess: 46, specular: 0xbdd2e4, envMap: env, reflectivity: 0.35 });
    var blue = new THREE.MeshPhongMaterial({ color: 0x2563eb, shininess: 60, specular: 0xcfe2ff, envMap: env, reflectivity: 0.4 });
    var fus = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 24, 14), white);
    fus.rotation.x = Math.PI / 2; g.add(fus);
    var nose = new THREE.Mesh(new THREE.SphereGeometry(2.0, 12, 10), white);
    nose.position.z = 12; nose.scale.z = 1.4; g.add(nose);
    var cockpit = new THREE.Mesh(new THREE.SphereGeometry(1.55, 10, 8),
      new THREE.MeshPhongMaterial({ color: 0x1d2c3a, shininess: 120, specular: 0xeaf6ff, envMap: env, reflectivity: 0.9 }));
    cockpit.position.set(0, 0.72, 11.6); cockpit.scale.set(0.92, 0.55, 1.1); g.add(cockpit);
    var tail = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.0, 5, 12), white);
    tail.rotation.x = Math.PI / 2; tail.position.z = -14; g.add(tail);
    // window band + cheatline, standing just proud of the fuselage
    var band = new THREE.Mesh(new THREE.BoxGeometry(4.08, 0.52, 19),
      new THREE.MeshPhongMaterial({ color: 0x24384c, shininess: 90, specular: 0xd8ecff, envMap: env, reflectivity: 0.6 }));
    band.position.y = 0.5; g.add(band);
    var cheat = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.3, 23.5), blue);
    cheat.position.y = -0.18; g.add(cheat);
    var wing = new THREE.Mesh(new THREE.BoxGeometry(27, 0.35, 4.6), white);
    wing.position.set(0, -0.4, 1); g.add(wing);
    [-13.5, 13.5].forEach(function (x) {
      var wl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 3.4), blue);
      wl.position.set(x, 0.25, 1); g.add(wl);
    });
    var fin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 3.6), blue);
    fin.position.set(0, 3.2, -14.5); g.add(fin);
    var finTip = new THREE.Mesh(new THREE.BoxGeometry(0.37, 1.1, 3.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff }));
    finTip.position.set(0, 5.6, -14.5); g.add(finTip);
    var hstab = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.3, 3), white);
    hstab.position.set(0, 1.2, -14.5); g.add(hstab);
    [-7.5, 7.5].forEach(function (x) {
      var eng = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3.4, 10), blue);
      eng.rotation.x = Math.PI / 2; eng.position.set(x, -1.3, 1.6); g.add(eng);
      var intake = new THREE.Mesh(new THREE.CircleGeometry(0.68, 10),
        new THREE.MeshBasicMaterial({ color: 0x0c1016 }));
      intake.position.set(x, -1.3, 3.32); g.add(intake);
    });
    // segmented, fading contrails — one per engine, soft-edged ribbons
    var trailTex = canvasTex(64, 64, function (x, w, h) {
      x.fillStyle = 'rgba(255,255,255,0.92)'; x.fillRect(0, 0, w, h);
      var gr = x.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(0.3, 'rgba(0,0,0,0)');
      gr.addColorStop(0.7, 'rgba(0,0,0,0)');
      gr.addColorStop(1, 'rgba(0,0,0,1)');
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
      var gv = x.createLinearGradient(0, 0, 0, h);
      gv.addColorStop(0, 'rgba(0,0,0,0.75)');
      gv.addColorStop(0.25, 'rgba(0,0,0,0)');
      gv.addColorStop(0.75, 'rgba(0,0,0,0)');
      gv.addColorStop(1, 'rgba(0,0,0,0.75)');
      x.fillStyle = gv; x.fillRect(0, 0, w, h);
    });
    [-7.5, 7.5].forEach(function (ex) {
      for (var i = 0; i < 5; i++) {
        var sm = new THREE.MeshBasicMaterial({ map: trailTex, transparent: true, opacity: 0.30 * (1 - i * 0.16), depthWrite: false, side: THREE.DoubleSide, fog: false });
        var seg = new THREE.Mesh(new THREE.PlaneGeometry(2.6 + i * 1.2, 27), sm);
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(ex, -1.6 - i * 0.4, -30 - i * 24);
        g.add(seg);
      }
    });
    // readable livery decal: WISELY AIR titles, window row, doors (both sides)
    var livery = canvasTex(1024, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      x.fillStyle = '#17456e'; x.font = '900 52px Nunito, sans-serif';
      x.textAlign = 'left'; x.textBaseline = 'middle';
      x.fillText('WISELY AIR', 300, 34);
      x.fillStyle = '#22384c';
      for (var wx = 60; wx < w - 60; wx += 34) {
        if (wx > 280 && wx < 760) continue; // keep the titles clear
        x.beginPath(); x.arc(wx, 92, 9, 0, 7); x.fill();
      }
      x.strokeStyle = 'rgba(23,69,110,.8)'; x.lineWidth = 4;
      [110, 880].forEach(function (dx) { x.strokeRect(dx, 58, 34, 62); });
    });
    livery.wrapS = livery.wrapT = THREE.ClampToEdgeWrapping;
    [-1, 1].forEach(function (sd) {
      var decal = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.5),
        new THREE.MeshBasicMaterial({ map: livery, transparent: true }));
      decal.position.set(sd * 2.04, 0.5, 0.6);
      decal.rotation.y = sd * Math.PI / 2;
      if (sd < 0) decal.scale.x = -1; // titles read nose-forward on both sides
      g.add(decal);
    });
    // engine fan spinners + wing flap lines + tail roundels + nav lights
    [-7.5, 7.5].forEach(function (x) {
      var spinner = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8), white);
      spinner.rotation.x = Math.PI / 2; spinner.position.set(x, -1.3, 3.5); g.add(spinner);
      var flap = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 0.5),
        new THREE.MeshLambertMaterial({ color: 0x9fb2c4 }));
      flap.position.set(x * 1.35, -0.18, -1.15); g.add(flap);
    });
    [-1, 1].forEach(function (sd) {
      var roundel = new THREE.Mesh(new THREE.CircleGeometry(1.05, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff }));
      roundel.position.set(sd * 0.2, 3.6, -14.5);
      roundel.rotation.y = sd * Math.PI / 2;
      g.add(roundel);
      var dot = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      dot.position.set(sd * 0.22, 3.6, -14.5);
      dot.rotation.y = sd * Math.PI / 2;
      g.add(dot);
    });
    [[-13.6, 0xff3b30], [13.6, 0x34e07a]].forEach(function (nl) {
      var nsp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: nl[1],
        transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
      nsp.scale.set(2.2, 2.2, 1); nsp.position.set(nl[0], 0.1, 1);
      g.add(nsp);
    });
    g.traverse(function (n) {
      if (n.isMesh && n.material && !n.material.transparent) n.castShadow = true;
    });
    // blinking belly beacon (pulsed in stepPlanes)
    var bc = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xff4040, transparent: true, opacity: 0.08, depthWrite: false, fog: false }));
    bc.scale.set(3.4, 3.4, 1); bc.position.set(0, -2.3, -2);
    g.add(bc);
    g.userData.beacon = bc;
    return g;
  }
  function buildPlanes() {
    planes = [];
    var defs = [
      { R: 500, alt: 215, spd: 52, phase: 0.4, dir: 1 },
      { R: 660, alt: 255, spd: 46, phase: 2.6, dir: -1 }
    ];
    defs.forEach(function (d) {
      var m = makePlane();
      m.scale.set(1.5, 1.5, 1.5);
      scene.add(m);
      planes.push({ mesh: m, R: d.R, alt: d.alt, spd: d.spd, ang: d.phase, dir: d.dir });
    });
  }
  buildPlanes();
  function stepPlanes(dt) {
    for (var i = 0; i < planes.length; i++) {
      var p = planes[i];
      p.ang += (p.spd / p.R) * p.dir * dt;
      var x = Math.cos(p.ang) * p.R, z = Math.sin(p.ang) * p.R;
      p.mesh.position.set(x, p.alt, z);
      var na = p.ang + 0.02 * p.dir;
      p.mesh.lookAt(Math.cos(na) * p.R, p.alt, Math.sin(na) * p.R);
      var bc = p.mesh.userData.beacon;
      if (bc) bc.material.opacity = (Math.sin(performance.now() * 0.005 + i * 2.1) > 0.55) ? 0.95 : 0.06;
    }
  }

  /* ================= Flying cars ================= */
  function makeFlyCar(color) {
    var g = new THREE.Group();
    var env = skyEnv();
    var paint = new THREE.MeshPhongMaterial({ color: color, shininess: 85, specular: 0xd6e6f5, envMap: env, reflectivity: 0.55 });
    var paintDk = new THREE.MeshPhongMaterial({ color: new THREE.Color(color).multiplyScalar(0.7), shininess: 70, specular: 0xbdd2e4, envMap: env, reflectivity: 0.45 });
    var dark = new THREE.MeshLambertMaterial({ color: 0x14161c });
    var glass = new THREE.MeshPhongMaterial({ color: 0x274b63, shininess: 130, specular: 0xeaf6ff, envMap: env, reflectivity: 0.95, transparent: true, opacity: 0.94 });
    var metal = new THREE.MeshPhongMaterial({ color: 0xb9c1cf, shininess: 110, specular: 0xffffff, envMap: env, reflectivity: 0.8 });
    var accent = new THREE.MeshBasicMaterial({ color: 0xffffff });
    function box(w, h, d, m, x, y, z) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z); g.add(b); return b;
    }
    // sleek car body (nose +Z)
    box(2.0, 0.55, 4.4, paint, 0, 0.75, 0);
    box(1.8, 0.3, 4.0, paintDk, 0, 0.46, 0);
    var nose = box(1.7, 0.42, 1.3, paint, 0, 0.66, 2.55); nose.rotation.x = 0.1;
    box(1.0, 0.16, 0.5, dark, 0, 0.5, 3.05);                    // nose intake
    box(0.6, 0.14, 1.1, paintDk, 0, 1.07, 1.15);                // hood scoop
    box(1.45, 0.55, 1.7, glass, 0, 1.2, -0.2);                  // glass canopy
    box(1.2, 0.1, 1.1, paint, 0, 1.52, -0.25);                  // roof panel
    box(1.7, 0.32, 1.0, paint, 0, 1.05, -1.6);                  // rear deck
    box(0.5, 0.03, 4.42, accent, 0, 1.05, 0);                   // racing stripe
    box(0.03, 0.16, 3.4, accent, -1.01, 0.72, 0);               // side decals
    box(0.03, 0.16, 3.4, accent, 1.01, 0.72, 0);
    box(0.35, 0.4, 1.3, paintDk, -1.06, 0.6, -0.9);             // intake pods
    box(0.35, 0.4, 1.3, paintDk, 1.06, 0.6, -0.9);
    box(2.02, 0.03, 0.04, dark, 0, 0.97, 0.95);                 // panel seams
    box(2.02, 0.03, 0.04, dark, 0, 0.97, -1.05);
    // main wing: two swept halves + endplates + winglets; canards up front
    [-1, 1].forEach(function (sd) {
      var wng = box(2.8, 0.12, 1.15, paint, sd * 1.45, 0.62, -0.55);
      wng.rotation.y = sd * 0.16;
      box(0.08, 0.36, 1.1, paintDk, sd * 2.82, 0.72, -0.78);
      box(0.07, 0.42, 0.6, paint, sd * 2.82, 0.95, -0.85);
      var cn = box(1.35, 0.09, 0.7, paint, sd * 0.72, 0.66, 2.2);
      cn.rotation.y = sd * 0.12;
    });
    // tail fin + rear wing
    box(0.14, 1.05, 0.9, paint, 0, 1.5, -2.0);
    box(0.16, 0.2, 0.7, accent, 0, 2.02, -2.0);
    box(2.2, 0.12, 0.55, paint, 0, 1.95, -2.05);
    box(0.06, 0.3, 0.55, paintDk, -1.1, 1.95, -2.05);
    box(0.06, 0.3, 0.55, paintDk, 1.1, 1.95, -2.05);
    box(0.05, 0.3, 0.4, paintDk, 0, 1.66, -0.85);               // antenna fin
    // mirrors
    box(0.22, 0.12, 0.08, metal, -0.86, 1.3, 0.55);
    box(0.22, 0.12, 0.08, metal, 0.86, 1.3, 0.55);
    // tucked wheels + metal hubs
    var wg = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 14);
    [[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]].forEach(function (wp) {
      var wh = new THREE.Mesh(wg, dark);
      wh.rotation.z = Math.PI / 2; wh.position.set(wp[0], 0.42, wp[1]); g.add(wh);
      var hub = new THREE.Mesh(new THREE.CircleGeometry(0.2, 10), metal);
      hub.position.set(wp[0] + (wp[0] > 0 ? 0.19 : -0.19), 0.42, wp[1]);
      hub.rotation.y = wp[0] > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(hub);
    });
    // lights: LED headlights + full-width tail bar
    var hlM = new THREE.MeshBasicMaterial({ color: 0xfff6c8 });
    box(0.35, 0.16, 0.1, hlM, -0.6, 0.78, 3.18);
    box(0.35, 0.16, 0.1, hlM, 0.6, 0.78, 3.18);
    box(1.1, 0.09, 0.06, hlM, 0, 0.9, 3.16);
    box(1.5, 0.12, 0.06, new THREE.MeshBasicMaterial({ color: 0xff2d40 }), 0, 0.92, -2.21);
    // wingtip nav-light glows (port red / starboard green)
    [[-2.86, 0xff3b30], [2.86, 0x34e07a]].forEach(function (nl) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: nl[1], transparent: true, opacity: 0.85, depthWrite: false }));
      sp.scale.set(1.15, 1.15, 1); sp.position.set(nl[0], 0.68, -0.8);
      g.add(sp);
    });
    // thruster housings + glowing discs + animated flame cones
    var thM = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    var flM = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    var thr = [], fls = [];
    [-0.55, 0.55].forEach(function (x) {
      var hs = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.55, 10), metal);
      hs.rotation.x = Math.PI / 2; hs.position.set(x, 0.62, -2.12); g.add(hs);
      var disc = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), thM);
      disc.position.set(x, 0.62, -2.42); disc.rotation.y = Math.PI;
      g.add(disc); thr.push(disc);
      var fl = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.7, 10), flM);
      fl.rotation.x = -Math.PI / 2; fl.position.set(x, 0.62, -3.25);
      g.add(fl); fls.push(fl);
    });
    // wave-2 detail: splitter, diffuser, canopy pillars, door roundels, DRL glow
    box(2.15, 0.1, 0.85, dark, 0, 0.3, 2.95);                    // front splitter
    box(2.05, 0.14, 0.3, accent, 0, 0.36, 3.32);                 // splitter lip
    for (var df = -1.5; df <= 1.5; df += 1) {
      box(0.07, 0.34, 0.55, dark, df * 0.42, 0.34, -2.25);       // diffuser fins
    }
    [-1, 1].forEach(function (sd) {
      var pillar = box(0.09, 0.62, 0.12, dark, sd * 0.72, 1.22, 0.62);
      pillar.rotation.x = -0.35;                                  // A-pillars
      box(0.06, 0.2, 3.6, accent, sd * 1.03, 0.38, 0);           // side skirts
      var roundel = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff }));
      roundel.position.set(sd * 1.02, 0.78, 0.15);
      roundel.rotation.y = sd * Math.PI / 2;
      g.add(roundel);
      var rdot = new THREE.Mesh(new THREE.CircleGeometry(0.19, 16), paintDk);
      rdot.position.set(sd * 1.03, 0.78, 0.15);
      rdot.rotation.y = sd * Math.PI / 2;
      g.add(rdot);
      var drl = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xfff2b8,
        transparent: true, opacity: 0.55, depthWrite: false }));
      drl.scale.set(0.85, 0.85, 1); drl.position.set(sd * 0.6, 0.78, 3.25);
      g.add(drl);
    });
    g.traverse(function (n) {
      if (n.isMesh && n.material && !n.material.transparent) n.castShadow = true;
    });
    g.userData.thrusters = thr;
    g.userData.flames = fls;
    return g;
  }

  /* ================= Riders & flight physics ================= */
  var RIDER_COLORS = [0xe63946, 0x2563eb, 0xf59e0b, 0x8b5cf6, 0x10b981, 0xec4899];
  var riders = [];
  var stats = carStats();
  var level = 1, mode = 'career'; // 'career' | 'tt'

  function resetRiders(lv, solo) {
    level = lv; stats = carStats();
    riders.forEach(function (r) { scene.remove(r.mesh); });
    riders = [];
    var n = solo ? 1 : RIDERS;
    for (var i = 0; i < n; i++) {
      var isPlayer = (i === 0);
      var mesh = makeFlyCar(isPlayer ? 0xe63946 : RIDER_COLORS[i % RIDER_COLORS.length]);
      scene.add(mesh);
      var row = Math.floor(i / 2), col = (i % 2) ? 5 : -5;
      riders.push({
        mesh: mesh, isPlayer: isPlayer,
        s: -(2 - row) * 11, lat: col, alt: row * 3, speed: 0,
        latV: 0, altV: 0, steerSm: 0, altSm: 0, roll: 0, pitch: 0,
        lap: 1, done: false, finishTime: 0,
        wob: Math.random() * 10, skill: level > 60 ? 0.97 + Math.random() * 0.11
          : level > 20 ? 0.93 + Math.random() * 0.16
          : 0.9 + Math.random() * 0.2,
        boost: 1
      });
    }
  }
  function aiLevel() { // L1-20 unchanged; modest bump past 20, hard cap 1.45 so 100 stays beatable
    if (level <= 10) return 0.8 + (level - 1) * 0.022;
    if (level <= 20) return 0.998 + (level - 10) * 0.004;
    if (level <= 60) return 1.038 + (level - 20) * 0.005;        // was 0.004 slope
    return Math.min(1.45, 1.238 + (level - 60) * 0.006);         // L100: 1.45 (was 1.358)
  }

  var _p = new THREE.Vector3(), _t = new THREE.Vector3(), _p2 = new THREE.Vector3(), _look = new THREE.Vector3();
  var _white = new THREE.Color(0xffffff);
  function placeRider(r) {
    trackPoint(r.s, r.lat, r.alt, _p);
    trackTangent(r.s, _t);
    r.mesh.position.copy(_p);
    _look.copy(_p).add(_t);
    r.mesh.lookAt(_look);
    r.mesh.rotateZ(r.roll || 0);       // banking
    r.mesh.rotateX(r.pitch || 0);      // climb/dive visual
    var th = r.mesh.userData.thrusters;
    if (th) {
      var pulse = 0.8 + Math.min(1.6, r.speed / 40) + Math.sin(performance.now() * 0.03) * 0.12;
      th.forEach(function (d) { d.scale.set(pulse, pulse, 1); });
    }
    var fl = r.mesh.userData.flames;
    if (fl) {
      var th2 = Math.min(1.25, r.speed / 60) * (r.boosting ? 1.45 : 1);
      var flick = 0.9 + Math.sin(performance.now() * 0.045 + r.wob) * 0.1;
      fl.forEach(function (f) { f.scale.set(0.75 + th2 * 0.3, Math.max(0.25, th2) * flick, 0.75 + th2 * 0.3); });
    }
  }

  function stepPlayer(r, dt, input) {
    var st = stats;
    var boosting = (input.boost && r.boost > 0.03 && r.speed > 5);
    r.boosting = boosting; // visual only: camera kick + thruster flames
    var top = st.topSpeed * (boosting ? (1 + 0.16 * st.boostPower) : 1);
    if (r.speed < top) r.speed += st.accel * (boosting ? 1.5 * st.boostPower : 1) * dt;
    else r.speed = Math.max(top, r.speed - 34 * dt);
    r.speed -= r.speed * 0.06 * dt; // light air drag
    if (boosting) r.boost = Math.max(0, r.boost - dt / (4.5 + st.boostPower));
    else r.boost = Math.min(1, r.boost + dt / 9);
    // lateral (smoothed, like Nitro's steering fix)
    var steerT = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    r.steerSm += (steerT - r.steerSm) * Math.min(1, dt * 7);
    r.latV += ((r.steerSm * st.latRate) - r.latV) * Math.min(1, dt * 6);
    r.lat += r.latV * dt;
    if (r.lat > 16.5) { r.lat = 16.5; r.latV *= 0.3; }
    if (r.lat < -16.5) { r.lat = -16.5; r.latV *= 0.3; }
    // altitude (smoothed)
    var altT = (input.up ? 1 : 0) - (input.down ? 1 : 0);
    r.altSm += (altT - r.altSm) * Math.min(1, dt * 7);
    r.altV += ((r.altSm * st.climbRate) - r.altV) * Math.min(1, dt * 6);
    r.alt += r.altV * dt;
    if (r.alt > 20) { r.alt = 20; r.altV = Math.min(0, r.altV); }
    if (r.alt < -6) { r.alt = -6; r.altV = Math.max(0, r.altV); }
    // visuals: bank into the move, nose follows the climb
    r.roll += ((r.steerSm * 0.55) - r.roll) * Math.min(1, dt * 8);
    r.pitch += ((-r.altV * 0.016) - r.pitch) * Math.min(1, dt * 8);
    r.s += r.speed * dt;
  }

  function stepAI(r, dt, elapsed) {
    var st = stats;
    var aiTop = st.topSpeed * aiLevel() * r.skill;
    var pl = riders[0];
    var gap = (pl.lap - 1) * trackLen + pl.s - ((r.lap - 1) * trackLen + r.s);
    var gapLim = level > 60 ? 130 : 90;
    var target = aiTop * (gap > gapLim ? (level > 60 ? 1.04 : 1.06)
                        : gap < -gapLim ? (level > 60 ? 0.98 : 0.95) : 1);
    if (r.speed < target) r.speed += 24 * dt; else r.speed -= 34 * dt;
    r.speed = Math.max(0, Math.min(aiTop * 1.05, r.speed));
    // wander the sky: slow sinusoidal line + altitude, avoid the car ahead
    var latT = Math.sin(elapsed * 0.35 + r.wob) * 9;
    var altT = 7 + Math.sin(elapsed * 0.27 + r.wob * 1.3) * 5.5;
    for (var i = 0; i < riders.length; i++) {
      var o = riders[i]; if (o === r) continue;
      var ds = o.s - r.s; if (ds < 0) ds += trackLen;
      if (ds < 9 && ds > 0 && Math.abs(o.lat - r.lat) < 5 && Math.abs(o.alt - r.alt) < 4) {
        latT = o.lat > r.lat ? o.lat - 8 : o.lat + 8; altT = o.alt + 5; break;
      }
    }
    var prevLat = r.lat;
    r.lat += Math.max(-st.latRate * 0.7 * dt, Math.min(st.latRate * 0.7 * dt, latT - r.lat));
    r.alt += Math.max(-st.climbRate * 0.8 * dt, Math.min(st.climbRate * 0.8 * dt, altT - r.alt));
    r.lat = Math.max(-15.5, Math.min(15.5, r.lat));
    r.alt = Math.max(-4, Math.min(19, r.alt));
    r.roll += ((-(r.lat - prevLat) * 2.2) - r.roll) * Math.min(1, dt * 6);
    r.pitch = 0;
    r.s += r.speed * dt;
  }

  function collide() {
    for (var i = 0; i < riders.length; i++) for (var j = i + 1; j < riders.length; j++) {
      var a = riders[i], b = riders[j];
      var ds = Math.abs(a.s - b.s); if (ds > trackLen / 2) ds = trackLen - ds;
      var dl = a.lat - b.lat, da = a.alt - b.alt;
      if (ds < 4.4 && Math.abs(dl) < 4.6 && Math.abs(da) < 2.6) {
        var push = (4.6 - Math.abs(dl)) * 0.14 * Math.sign(dl || (Math.random() - 0.5));
        a.lat += push; b.lat -= push;
        var avg = (a.speed + b.speed) / 2;
        a.speed += (avg - a.speed) * 0.3; b.speed += (avg - b.speed) * 0.3;
        if ((a.isPlayer || b.isPlayer) && Math.random() < 0.1) toast('Bumped! Hold your line.');
      }
    }
  }

  /* ================= Rings (player only) ================= */
  function checkRings(r) {
    if (!rings.length) return;
    var nextAbs = ringLapBase + rings[nextRingIdx].s;
    if (r.s < nextAbs) return;
    var ring = rings[nextRingIdx];
    var dl = r.lat - ring.lat, da = r.alt - ring.alt;
    if (Math.sqrt(dl * dl + da * da) < RING_RADIUS) {
      ringsHit++;
      ring.flashT = 0.6;
      ring.mat.color.setHex(0x37e08b);
      r.boost = Math.min(1, r.boost + 0.35);
      chime();
      if (mode === 'tt') { ttTime += 2; toast('⏱️ +2s — ring ' + ringsHit + '!'); }
      else if (ringsHit % 3 === 0) toast('💍 ' + ringsHit + ' rings!');
    }
    nextRingIdx++;
    if (nextRingIdx >= rings.length) { nextRingIdx = 0; ringLapBase += trackLen; }
    highlightRings();
  }

  /* ================= Camera ================= */
  var camPos = new THREE.Vector3(0, 90, -160);
  function updateCamera(r, dt) {
    trackPoint(r.s, r.lat, r.alt, _p);
    trackTangent(r.s, _t);
    _p2.copy(_p).addScaledVector(_t, -17); _p2.y += 6.5;
    _p2.x += -_t.z * r.roll * 4; _p2.z += _t.x * r.roll * 4;
    camPos.lerp(_p2, Math.min(1, dt * 5));
    camera.position.copy(camPos);
    _p.addScaledVector(_t, 24); _p.y += 1.5;
    camera.lookAt(_p);
    camera.rotateZ(-(r.roll || 0) * 0.16); // lean gently into the bank
    var targetFov = 62 + Math.min(1, r.speed / 78) * 13 + (r.boosting ? 4 : 0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3);
    camera.updateProjectionMatrix();
    // high air is thinner and brighter: lift the fog toward white with altitude
    var th = themeFor(level);
    var lift = Math.max(0, Math.min(1, (r.alt + 6) / 26));
    scene.fog.color.setHex(th.sky).lerp(_white, lift * 0.12);
    updateStreaks(r, dt);
  }

  /* ================= Wind streaks (camera-space, visual only) ================= */
  var streaks = null, streakDat = [];
  (function buildStreaks() {
    var n = 36, pos = new Float32Array(n * 6);
    for (var i = 0; i < n; i++) {
      streakDat.push({ x: (Math.random() - 0.5) * 46, y: (Math.random() - 0.5) * 26, z: -6 - Math.random() * 70 });
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    streaks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
    streaks.frustumCulled = false;
    streaks.visible = false;
    camera.add(streaks);
  })();
  function updateStreaks(r, dt) {
    if (!streaks) return;
    var target = r.speed > 52 ? Math.min(0.5, (r.speed - 52) / 22) : 0;
    streaks.material.opacity += (target - streaks.material.opacity) * Math.min(1, dt * 4);
    if (streaks.material.opacity < 0.02) { streaks.visible = false; return; }
    streaks.visible = true;
    var pos = streaks.geometry.attributes.position.array;
    for (var i = 0; i < streakDat.length; i++) {
      var d = streakDat[i];
      d.z += r.speed * dt * 1.9;
      if (d.z > -3) { d.x = (Math.random() - 0.5) * 46; d.y = (Math.random() - 0.5) * 26; d.z = -60 - Math.random() * 20; }
      var len = 1.2 + r.speed * 0.05;
      pos[i * 6] = d.x; pos[i * 6 + 1] = d.y; pos[i * 6 + 2] = d.z;
      pos[i * 6 + 3] = d.x; pos[i * 6 + 4] = d.y; pos[i * 6 + 5] = d.z + len;
    }
    streaks.geometry.attributes.position.needsUpdate = true;
  }

  /* ================= HUD / minimap ================= */
  var el = function (id) { return document.getElementById(id); };
  var hud = el('ag-hud'), elPos = el('ag-pos'), elLap = el('ag-lap'),
      elTime = el('ag-time'), elSpeed = el('ag-speed'), elAlt = el('ag-alt'),
      elRings = el('ag-rings'), elBoost = el('ag-boostfill'),
      posChip = elPos.closest('.ag-chip'),
      mm = el('ag-minimap'), mmx = mm.getContext('2d'),
      toastEl = el('ag-toast'), countEl = el('ag-count');
  var toastT = null;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    if (toastT) clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 1600);
  }
  var ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
  function fmtTime(t) {
    var m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  var mmPts = [];
  function buildMinimap() {
    mmPts = [];
    var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (var i = 0; i < SAMPLES; i += 6) {
      var p = pts[i];
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
      mmPts.push(p);
    }
    mmPts.bbox = { minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ };
  }
  function drawMinimap() {
    var W = mm.width, H = mm.height, bb = mmPts.bbox;
    mmx.clearRect(0, 0, W, H);
    function X(x) { return 10 + (x - bb.minX) / (bb.maxX - bb.minX) * (W - 20); }
    function Z(z) { return 10 + (z - bb.minZ) / (bb.maxZ - bb.minZ) * (H - 20); }
    mmx.strokeStyle = 'rgba(255,255,255,.8)'; mmx.lineWidth = 5; mmx.lineJoin = 'round';
    mmx.beginPath();
    mmPts.forEach(function (p, i) { if (i === 0) mmx.moveTo(X(p.x), Z(p.z)); else mmx.lineTo(X(p.x), Z(p.z)); });
    mmx.closePath(); mmx.stroke();
    // next ring marker
    if (rings.length) {
      var rp = trackPoint(rings[nextRingIdx].s, rings[nextRingIdx].lat, 0);
      mmx.fillStyle = '#ffd23c';
      mmx.beginPath(); mmx.arc(X(rp.x), Z(rp.z), 4, 0, 7); mmx.fill();
    }
    riders.forEach(function (r) {
      trackPoint(r.s, r.lat, r.alt, _p);
      mmx.fillStyle = r.isPlayer ? '#ffd166' : '#a78bfa';
      mmx.beginPath(); mmx.arc(X(_p.x), Z(_p.z), r.isPlayer ? 4.5 : 3, 0, 7); mmx.fill();
    });
  }
  function updateHUD(player, elapsed) {
    var prog = riders.map(function (r) { return { r: r, p: (r.lap - 1) * trackLen + r.s }; });
    prog.sort(function (a, b) { return b.p - a.p; });
    var pos = 1;
    prog.forEach(function (e, i) { if (e.r === player) pos = i + 1; });
    elPos.textContent = ORD[pos - 1] || pos + 'th';
    elLap.textContent = mode === 'tt' ? ('LAP ' + player.lap) : (Math.min(player.lap, LAPS) + '/' + LAPS);
    elTime.textContent = mode === 'tt' ? fmtTime(Math.max(0, ttTime)) : fmtTime(elapsed);
    elTime.style.color = (mode === 'tt' && ttTime < 10) ? '#ff6b6b' : '';
    elSpeed.textContent = Math.round(player.speed * 3.6);
    trackPoint(player.s, 0, 0, _p);
    elAlt.textContent = Math.round(_p.y + player.alt);
    elRings.textContent = ringsHit;
    elBoost.style.width = Math.round(player.boost * 100) + '%';
    drawMinimap();
    return pos;
  }

  /* ================= World builder (one sky per level) ================= */
  var worldGroup = null, builtLevel = 0;
  function disposeWorld(o) {
    o.traverse(function (n) {
      if (n.geometry) n.geometry.dispose();
      if (n.material) {
        (Array.isArray(n.material) ? n.material : [n.material]).forEach(function (m) {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
  }
  function buildWorld(lv) {
    if (worldGroup) { scene.remove(worldGroup); disposeWorld(worldGroup); }
    var th = themeFor(lv);
    computeTrack(layoutFor(lv));
    setSkyTheme(th);
    worldGroup = new THREE.Group();
    var rand = rng(lv * 104729 + 7);
    buildLane(worldGroup, th);
    buildStart(worldGroup, th);
    buildBillboards(worldGroup, th);
    buildRings(worldGroup, rand);
    buildClouds(worldGroup, rand);
    buildGround(worldGroup, rand);
    buildBirds(worldGroup, rand);
    scene.add(worldGroup);
    buildMinimap();
    builtLevel = lv;
    applyQuality(qTier); // new world textures/clouds inherit the tier
  }

  /* ================= Input ================= */
  var input = { left: false, right: false, up: false, down: false, boost: false };
  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
                 ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
                 ShiftLeft: 'boost', ShiftRight: 'boost', Space: 'boost' };
  document.addEventListener('keydown', function (e) {
    var k = KEYMAP[e.code];
    if (k) { input[k] = true; e.preventDefault(); }
    if ((e.code === 'KeyP' || e.code === 'Escape') && (state === 'race' || state === 'paused')) togglePause();
  });
  document.addEventListener('keyup', function (e) {
    var k = KEYMAP[e.code];
    if (k) { input[k] = false; e.preventDefault(); }
  });
  function bindTouch(id, key) {
    var b = el(id); if (!b) return;
    function on(e) { e.preventDefault(); input[key] = true; b.classList.add('on'); }
    function off(e) { e.preventDefault(); input[key] = false; b.classList.remove('on'); }
    b.addEventListener('touchstart', on, { passive: false });
    b.addEventListener('touchend', off); b.addEventListener('touchcancel', off);
    b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off);
  }
  bindTouch('t-left', 'left'); bindTouch('t-right', 'right');
  bindTouch('t-up', 'up'); bindTouch('t-down', 'down'); bindTouch('t-boost', 'boost');

  /* ---- Tilt steering: tip the phone/tablet to steer (motion sensor) ---- */
  var tiltOn = false;
  function tiltRoll(e) {
    var ang = 0;
    if (screen.orientation && typeof screen.orientation.angle === 'number') ang = screen.orientation.angle;
    else if (typeof window.orientation === 'number') ang = window.orientation;
    var g = e.gamma || 0, b = e.beta || 0;
    if (ang === 90) return b;
    if (ang === -90 || ang === 270) return -b;
    return g;
  }
  window.addEventListener('deviceorientation', function (e) {
    if (!tiltOn || e.gamma === null || e.beta === null) return;
    var v = tiltRoll(e);
    input.left = v < -8;
    input.right = v > 8;
  });
  (function () {
    var btn = el('t-tilt');
    if (!btn) return;
    function setTilt(on) {
      tiltOn = on;
      btn.classList.toggle('on', on);
      if (!on) { input.left = false; input.right = false; }
    }
    btn.addEventListener('click', function () {
      if (tiltOn) { setTilt(false); return; }
      var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent || '') ||
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isIOS && typeof DeviceOrientationEvent !== 'undefined' &&
          typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (res) {
          if (res === 'granted') setTilt(true);
        }).catch(function () {});
      } else { setTilt(true); }
    });
  })();


  /* ================= Audio (engine hum + chimes) ================= */
  var AC = null, engOsc = null, engGain = null, muted = false;
  function initAudio() {
    if (AC) return;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      engOsc = AC.createOscillator(); engOsc.type = 'sawtooth';
      var filt = AC.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 380;
      engGain = AC.createGain(); engGain.gain.value = 0;
      engOsc.connect(filt); filt.connect(engGain); engGain.connect(AC.destination);
      engOsc.start();
    } catch (e) { AC = null; }
  }
  function engineSound(speed, on) {
    if (!AC || !engOsc) return;
    var t = AC.currentTime;
    engOsc.frequency.setTargetAtTime(50 + speed * 2.4, t, 0.06);
    engGain.gain.setTargetAtTime(!muted && on ? 0.045 + Math.min(0.045, speed / 1500) : 0, t, 0.1);
  }
  function beep(freq, dur) {
    if (!AC || muted) return;
    try {
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.16, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
      o.connect(g); g.connect(AC.destination);
      o.start(); o.stop(AC.currentTime + dur);
    } catch (e) {}
  }
  function chime() { beep(1046, 0.14); setTimeout(function () { beep(1568, 0.22); }, 90); }

  /* ================= Game flow ================= */
  var menuEl = el('ag-menu'), garageEl = el('ag-garage'), resEl = el('ag-results'),
      levelsEl = el('ag-levels'), pauseEl = el('ag-pause-ov');
  var state = 'menu'; // menu | garage | levels | countdown | race | paused | done
  var raceTime = 0, countT = 0, player = null, playerPos = 6;
  var ttTime = 0, TT_START = 50;

  function show(elm) {
    [menuEl, garageEl, resEl, levelsEl, pauseEl].forEach(function (m) { m.classList.add('hidden'); });
    if (elm) elm.classList.remove('hidden');
  }
  function refreshMenu() {
    el('ag-menu-level').textContent = store.level;
    el('ag-menu-sub').innerHTML =
      'Career Level <b>' + store.level + '</b> of ' + LEVELS + ' — <b>' + themeFor(store.level).name + '</b> · 3 laps · 5 rivals · golden rings' +
      '<br>⏱️ Time Trial best: <b>' + store.best + ' rings</b> · 💰 You have <b>' + store.points + '</b> points.' +
      '<br>📖 The lesson: <b>Aim high, but fly calm — panic crashes, patience lands.</b>';
  }
  function startRace(lv, md) {
    initAudio();
    if (AC && AC.state === 'suspended') AC.resume();
    mode = md;
    if (lv !== builtLevel) buildWorld(lv);
    rings.forEach(function (r) { r.flashT = 0; r.mat.color.setHex(0x9a7b24); });
    nextRingIdx = 0; ringLapBase = 0; ringsHit = 0; highlightRings();
    resetRiders(lv, mode === 'tt');
    player = riders[0];
    raceTime = 0; ttTime = TT_START;
    state = 'countdown'; countT = 0;
    show(null); hud.style.display = 'flex';
    el('ag-pause-btn').style.display = 'block';
    posChip.style.display = mode === 'tt' ? 'none' : '';
    countEl.classList.remove('hidden');
    toast(mode === 'tt'
      ? 'Time Trial — every ring = +2s. Go!'
      : 'Level ' + lv + ' — ' + themeFor(lv).name + ' · 3 laps. Fly calm!');
  }
  function doCountdown(dt) {
    countT += dt;
    var n = Math.floor(countT);
    var label = n < 3 ? String(3 - n) : 'GO!';
    if (countEl.textContent !== label) {
      countEl.textContent = label;
      beep(n < 3 ? 440 : 880, n < 3 ? 0.18 : 0.5);
      countEl.style.transform = 'scale(1.25)';
      setTimeout(function () { countEl.style.transform = 'scale(1)'; }, 120);
    }
    if (countT >= 3.4) { countEl.classList.add('hidden'); state = 'race'; }
  }
  function stepRace(dt) {
    raceTime += dt;
    if (mode === 'tt') {
      ttTime -= dt;
      if (ttTime <= 0) { ttTime = 0; finishTT(); return; }
    }
    riders.forEach(function (r) {
      if (r.done) return;
      if (r.isPlayer) stepPlayer(r, dt, input);
      else stepAI(r, dt, raceTime);
      placeRider(r);
      var lapNow = Math.floor(r.s / trackLen) + 1;
      if (lapNow > r.lap) {
        r.lap = lapNow;
        if (r.isPlayer && mode === 'career') {
          if (r.lap <= LAPS) { toast(r.lap === LAPS ? 'Final lap — send it!' : 'Lap ' + r.lap + '/' + LAPS); beep(660, 0.15); }
          else finishRace(r);
        } else if (mode === 'career' && lapNow > LAPS && !r.done) { r.done = true; r.finishTime = raceTime; }
      }
    });
    collide();
    checkRings(player);
    birdHitCheck(player);
    playerPos = updateHUD(player, raceTime);
    engineSound(player.speed, true);
    updateCamera(player, dt);
  }
  function finishRace(p) {
    p.done = true; p.finishTime = raceTime;
    state = 'done';
    engineSound(0, false);
    el('ag-pause-btn').style.display = 'none';
    var prog = riders.map(function (r) {
      return { r: r, p: (Math.min(r.lap, LAPS + 1) - 1) * trackLen + (r.s % trackLen) };
    });
    prog.sort(function (a, b) { return b.p - a.p; });
    var pos = 1;
    prog.forEach(function (e, i) { if (e.r === p) pos = i + 1; });
    var earned = POINTS[pos - 1] || 20;
    if (level < store.level) earned = Math.floor(earned / 2); // replaying an old level pays half
    store.points += earned;
    var unlocked = false;
    if (pos <= 3 && level === store.level && store.level < LEVELS) { store.level++; unlocked = true; }
    saveStore();
    var titles = ['🏆 Victory! King of the sky!', '🥈 So close — P2!', '🥉 Podium! P3!', '🏁 P4 — points in the bag!', '🏁 P5 — keep pushing!', '🏁 P6 — the sky forgives, the clock remembers.'];
    el('ag-res-title').textContent = titles[pos - 1];
    el('ag-res-sub').innerHTML = 'Level ' + level + ' (' + themeFor(level).name + ') · Time ' + fmtTime(raceTime) +
      ' · 💍 ' + ringsHit + ' rings' +
      '<br>💰 <b>+' + earned + ' points</b> (total ' + store.points + ')' +
      (unlocked ? '<br>🔓 <b>Level ' + store.level + ' unlocked!</b>' : (store.level >= LEVELS && pos <= 3 ? '<br>👑 You conquered all ' + LEVELS + ' skies — legend!' : '')) +
      '<br>📖 Aim high, but fly calm — panic crashes, patience lands.';
    el('ag-next').style.display = unlocked ? '' : 'none';
    show(resEl);
    refreshMenu();
  }
  function finishTT() {
    state = 'done';
    engineSound(0, false);
    el('ag-pause-btn').style.display = 'none';
    var earned = ringsHit * 5;
    store.points += earned;
    var newBest = ringsHit > store.best;
    if (newBest) store.best = ringsHit;
    saveStore();
    el('ag-res-title').textContent = '⏱️ Time\'s up!';
    el('ag-res-sub').innerHTML = '💍 <b>' + ringsHit + ' rings</b> · ' + (player.s / 1000).toFixed(2) + ' km flown' +
      (newBest ? '<br>⭐ <b>New personal best!</b>' : '<br>Best: ' + store.best + ' rings') +
      '<br>💰 <b>+' + earned + ' points</b> (total ' + store.points + ')' +
      '<br>📖 Aim high, but fly calm — panic crashes, patience lands.';
    el('ag-next').style.display = 'none';
    show(resEl);
    refreshMenu();
  }
  function togglePause() {
    if (state === 'race') {
      state = 'paused'; engineSound(0, false); show(pauseEl);
    } else if (state === 'paused') {
      state = 'race'; show(null);
    }
  }
  function quitToMenu() {
    state = 'menu';
    engineSound(0, false);
    hud.style.display = 'none';
    el('ag-pause-btn').style.display = 'none';
    countEl.classList.add('hidden');
    buildWorld(store.level);
    resetRiders(store.level, false);
    riders.forEach(function (r) { placeRider(r); });
    refreshMenu(); show(menuEl);
  }

  /* ================= Garage ================= */
  function renderGarage() {
    el('ag-points').textContent = store.points;
    el('ag-garage-level').textContent = store.level;
    var wrap = el('ag-upgrades'); wrap.innerHTML = '';
    Object.keys(UPS).forEach(function (key) {
      var u = UPS[key], lv = store.up[key], maxed = lv >= 5;
      var card = document.createElement('div'); card.className = 'up-card';
      var pips = '';
      for (var i = 0; i < 5; i++) pips += i < lv ? '●' : '○';
      var cost = maxed ? 'MAX' : u.costs[lv] + ' pts';
      card.innerHTML = '<h3>' + u.name + '</h3><div class="pips">' + pips + '</div><p>' + u.desc + '</p>';
      var btn = document.createElement('button');
      btn.className = 'btn' + (maxed || store.points < u.costs[lv] ? ' ghost' : '');
      btn.textContent = maxed ? 'Maxed out' : 'Upgrade — ' + cost;
      btn.disabled = maxed || store.points < u.costs[lv];
      btn.addEventListener('click', function () {
        if (store.points >= u.costs[lv] && store.up[key] < 5) {
          store.points -= u.costs[lv]; store.up[key]++; saveStore();
          beep(880, 0.2); renderGarage(); refreshMenu();
          toast(u.name + ' → stage ' + store.up[key] + '!');
        }
      });
      card.appendChild(btn); wrap.appendChild(card);
    });
  }

  /* ================= Level select ================= */
  function renderLevels() {
    var wrap = el('ag-level-grid'); wrap.innerHTML = '';
    for (var lv = 1; lv <= LEVELS; lv++) {
      (function (lv) {
        var b = document.createElement('button');
        b.className = 'btn lvl-btn' + (lv <= store.level ? '' : ' ghost');
        b.disabled = lv > store.level;
        b.innerHTML = (lv <= store.level ? '☁️' : '🔒') + ' Level ' + lv + '<small>' + themeFor(lv).name + '</small>';
        b.addEventListener('click', function () { startRace(lv, 'career'); });
        wrap.appendChild(b);
      })(lv);
    }
  }

  el('ag-start').addEventListener('click', function () { startRace(store.level, 'career'); });
  el('ag-tt-btn').addEventListener('click', function () { startRace(store.level, 'tt'); });
  el('ag-levels-btn').addEventListener('click', function () { state = 'levels'; renderLevels(); show(levelsEl); });
  el('ag-levels-back').addEventListener('click', function () { state = 'menu'; refreshMenu(); show(menuEl); });
  el('ag-garage-btn').addEventListener('click', function () { state = 'garage'; renderGarage(); show(garageEl); });
  el('ag-garage-back').addEventListener('click', function () { state = 'menu'; refreshMenu(); show(menuEl); });
  el('ag-garage-race').addEventListener('click', function () { startRace(store.level, 'career'); });
  el('ag-next').addEventListener('click', function () { startRace(store.level, 'career'); });
  el('ag-retry').addEventListener('click', function () { startRace(level, mode); });
  el('ag-res-garage').addEventListener('click', function () { state = 'garage'; renderGarage(); show(garageEl); });
  el('ag-res-menu').addEventListener('click', function () { quitToMenu(); });
  el('ag-pause-btn').addEventListener('click', function () { if (state === 'race' || state === 'paused') togglePause(); });
  el('ag-resume').addEventListener('click', function () { togglePause(); });
  el('ag-quit').addEventListener('click', function () { quitToMenu(); });

  /* ================= Main loop ================= */
  var last = performance.now(), idleT = 0;
  var qFrameAcc = 0, qFrameN = 0; // Auto-tier frame-time watch (race only)
  buildWorld(store.level);
  resetRiders(store.level, false);
  riders.forEach(function (r) { placeRider(r); });
  refreshMenu();

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (state !== 'paused') {
      stepClouds(dt);
      stepBirds(dt, now / 1000);
      stepPlanes(dt);
      // ring feedback: pulse the next ring, decay hit flashes
      if (rings.length) {
        var nr = rings[nextRingIdx];
        if (nr) { var sc = 1 + Math.sin(now * 0.005) * 0.06; nr.mesh.scale.set(sc, sc, sc); }
        rings.forEach(function (r) {
          if (r.flashT > 0) {
            r.flashT -= dt;
            var pop = 1 + Math.max(0, r.flashT) * 0.45;
            r.mesh.scale.set(pop, pop, pop);
            if (r.glow) r.glow.material.opacity = 0.85;
            if (r.flashT <= 0) { r.flashT = 0; r.mesh.scale.set(1, 1, 1); r.mat.color.setHex(r === nr ? 0xffd23c : 0x9a7b24); highlightRings(); }
          }
        });
      }
    }
    if (state === 'countdown') {
      riders.forEach(function (r) { placeRider(r); });
      if (player) updateCamera(player, dt);
      doCountdown(dt);
    } else if (state === 'race') {
      stepRace(dt);
    } else if (state === 'done') {
      idleT += dt * 0.3;
      var p = player || riders[riders.length - 1];
      if (p) {
        trackPoint(p.s, p.lat, p.alt, _p);
        camera.position.set(_p.x + Math.cos(idleT) * 30, _p.y + 12, _p.z + Math.sin(idleT) * 30);
        camera.lookAt(_p.x, _p.y + 2, _p.z);
      }
      engineSound(0, false);
    } else if (state !== 'paused') {
      // menu / garage / levels: cinematic pan over the grid
      idleT += dt * 0.12;
      trackPoint(-24, 0, 6, _p); trackTangent(-24, _t);
      camera.position.set(_p.x - _t.x * 27 + Math.cos(idleT) * 8, _p.y + 8, _p.z - _t.z * 27 + Math.sin(idleT) * 8);
      camera.lookAt(_p.x + _t.x * 14, _p.y + 2, _p.z + _t.z * 14);
      if (camera.fov !== 58) { camera.fov = 58; camera.updateProjectionMatrix(); }
    }
    // keep the sun shadow frustum centred on the player car
    var focus = (player && player.mesh) ? player.mesh.position
      : (riders[0] && riders[0].mesh) ? riders[0].mesh.position : null;
    if (focus) {
      sunLight.position.set(focus.x + 150, focus.y + 190, focus.z - 260);
      sunLight.target.position.set(focus.x, focus.y, focus.z);
      sunLight.target.updateMatrixWorld();
    }
    // Auto: sustained slow frames step the tier down (explicit modes untouched)
    if (qMode === 'auto' && state === 'race') {
      qFrameAcc += dt; qFrameN++;
      if (qFrameN >= 300) {
        if (qFrameAcc / qFrameN > 0.034 && qTier !== 'low') {
          applyQuality(qTier === 'high' ? 'medium' : 'low');
        }
        qFrameAcc = 0; qFrameN = 0;
      }
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  // minimal hook for automated smoke tests
  window.SKYGP_DEBUG = {
    get state() { return state; },
    get mode() { return mode; },
    get player() { return player; },
    get riders() { return riders; },
    get rings() { return rings; },
    get ringsHit() { return ringsHit; },
    get nextRing() { return rings[nextRingIdx]; },
    get ttTime() { return ttTime; },
    get flocks() { return flocks; },
    get trackLen() { return trackLen; },
    get camera() { return camera; },
    get quality() { return { mode: qMode, tier: qTier, anisotropy: aniso(),
      pixelRatio: renderer.getPixelRatio(), shadows: sunLight.castShadow,
      shadowMap: sunLight.shadow.mapSize.x }; },
    get renderer() { return renderer; },
    startCareer: function (lv) { startRace(lv || store.level, 'career'); },
    startTT: function (lv) { startRace(lv || store.level, 'tt'); }
  };
})();
