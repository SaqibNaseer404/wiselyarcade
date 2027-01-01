/* Wisely Arcade service worker v25
   v24: readability, phone layout and parent-safety refresh (Claude part1 safe fixes, share buttons kept visible).
   v18: graphics wave 6 (Chess, Daily Sudoku, Math Quest, GK Quest) cache refresh.
   v17: graphics wave 5 (Creator Quest, Shopkeeper Quest, Chemistry Lab, Reaction Lab) cache refresh.
   v16: graphics wave 4 cache refresh.
   v12: Airport Fever game + big-screen + guide precached.
   v11: Train Fever game + big-screen + guide precached.
   v10: Business Fever game + big-screen + guide + guides hub precached;
   three.js CDN cached so 3D games also work offline after one visit.
   Network-first for HTML navigations (never show a stale page),
   stale-while-revalidate for same-origin CSS/JS/images.
   v8: adds the AI Agents page (/agents).
   v7: adds the Word Games That Teach Kids to Spell guide.
   v6: adds Letter Garden, Word Pet and Word Town.
   v5: precaches every page in the sitemap plus the CSS/JS files each
   page names (engines carry ?v= versions), so the whole arcade can be
   played offline after a single online visit. When the connection
   returns, pages load fresh from the network and cached assets refresh
   in the background, so players drift back up to date on their own. */
const CACHE = 'wiselyarcade-v25';
const CORE = ['/css/style.css?v=10', '/js/main.js', '/js/recommend.js',
  '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];
const PAGES = ['/', '/kids', '/teens', '/adults',
  '/games/memory-match', '/games/neon-snake', '/games/tower-stack',
  '/games/daily-sudoku', '/games/daily-word-guess', '/games/nitro-gp',
  '/games/sky-gp', '/games/apex-gp', '/games/forest-dash',
  '/games/2048-merge', '/games/trail-stunts', '/games/bubble-pop',
  '/games/paint-the-rocket', '/games/spot-the-difference',
  '/games/jigsaw-puzzle', '/games/calm-fist-arena',
  '/games/missing-letters', '/games/letter-garden', '/games/word-pet',
  '/games/word-town', '/games/math-quest', '/games/iq-quest',
  '/games/gk-quest', '/games/minesweeper', '/games/mind-meter',
  '/games/ludo', '/games/chess', '/games/block-bloom',
  '/games/gem-grove-quest', '/games/arrowway-escape',
  '/games/crown-logic', '/games/peak-dash',
  '/about', '/agents', '/privacy', '/contact', '/terms',
  '/guides/why-puzzle-games-help-kids-brains',
  '/guides/free-online-games-with-100-levels',
  '/guides/free-online-games-that-teach-life-lessons',
  '/guides/minesweeper-online-free',
  '/guides/word-games-that-teach-kids-to-spell', '/guides',
  '/games/business-fever', '/games/business-fever-play',
  '/guides/business-fever-guide',
  '/games/train-fever', '/games/train-fever-play',
  '/guides/train-fever-guide',
  '/games/airport-fever', '/games/airport-fever-play',
  '/guides/airport-fever-guide', '/quiz-room/', '/guides/quiz-room-guide'];

async function precache() {
  const cache = await caches.open(CACHE);
  await cache.addAll(CORE.concat(PAGES));
  // Discover the scripts/styles each cached page names, so versioned
  // engine files are stored under the exact URL the page requests.
  const extra = new Set();
  for (const path of PAGES) {
    const res = await cache.match(path);
    if (!res) continue;
    const html = await res.text();
    const re = /(?:src|href)="((?:\.\.\/|\/)?(?:js|css)\/[^"]+)"/g;
    let m;
    while ((m = re.exec(html)) !== null) {
      const clean = m[1].replace(/^\.\.\//, '/');
      extra.add(clean.startsWith('/') ? clean : '/' + clean);
    }
  }
  // One bad asset URL must not sink the whole install.
  await Promise.all([...extra].map((u) => cache.add(u).catch(() => {})));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  // three.js CDN: cache-first so 3D games run offline after one visit.
  if (request.url === 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js') {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); return res;
    })));
    return;
  }
  if (!request.url.startsWith(self.location.origin)) return;

  // HTML pages: always try the network first so visitors see the latest
  // version; fall back to the cache offline, and to the home page if the
  // requested page was never cached.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return res;
      }).catch(() => caches.match(request, { ignoreSearch: new URL(request.url).pathname.startsWith('/quiz-room') }).then((hit) => hit || caches.match('/')))
    );
    return;
  }

  // Assets: serve cache instantly, refresh in the background.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
