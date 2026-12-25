/* Keeps a copy of the game on the phone. The network always wins; the copy is only for no signal. */
const BOX = 'mmc-10', CORE = ['/', '/play', '/backroom', '/app.js', '/wallet.js', '/pot.js', '/game.js', '/table.js', '/engine.js', '/marble.json', '/faces.json', '/wood.webp', '/f.webp', '/icon192.png'];
const FAR = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const LIBS = ['https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(BOX).then(c => Promise.allSettled([...CORE.map(u => c.add(u)), ...LIBS.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)))]))) });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== BOX).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => { const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (FAR.includes(u.hostname)) return e.respondWith(caches.match(r.url).then(h => h || fetch(r).then(x => { if (x.ok || x.type === 'opaque') { const y = x.clone(); caches.open(BOX).then(c => c.put(r.url, y)) } return x })));
  if (u.origin !== location.origin || u.pathname === '/tables' || u.pathname === '/ws') return;
  const key = u.origin + u.pathname;
  e.respondWith((async () => { const c = await caches.open(BOX), net = fetch(r).then(x => { if (x.ok && !x.redirected) c.put(key, x.clone()); return x });
    const slow = new Promise(ok => setTimeout(ok, 6000)).then(async () => await c.match(key) || net);
    try { return await Promise.race([net, slow]) } catch (_) { return await c.match(key) || (r.mode === 'navigate' && await c.match(u.origin + '/')) || Response.error() } })()) });
