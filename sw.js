/* Tunika Hisob — oflayn ishlash uchun service worker */
const V = 'tunika-1.5.0-9f9704ab';
const LIB = 'tunika-lib-10.12.2';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('tunika-') && k !== V && k !== LIB).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin){
    const isPage = req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');
    if (isPage){
      // tez ochilish: keshdan beramiz, fonda yangilaymiz
      e.respondWith(caches.open(V).then(async c => {
        const cached = await c.match('./index.html');
        const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) c.put('./index.html', r.clone()); return r; }).catch(() => cached);
        return cached || net;
      }));
      return;
    }
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok){ const cl = res.clone(); caches.open(V).then(c => c.put(req, cl)); }
      return res;
    })));
    return;
  }
  // Firebase kutubxonasi (versiyali, o‘zgarmaydi) — keshdan
  if (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')){
    e.respondWith(caches.open(LIB).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res;
    }));
  }
});
