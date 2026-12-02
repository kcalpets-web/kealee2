// Kealee2 · ออฟไลน์: โหลดจากเน็ตก่อน (ได้อัปเดตเสมอ) · ไม่มีเน็ตใช้ของในแคช
const VERSION = 'kealee2-0.1.0';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kealee2-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (!url.href.startsWith(self.registration.scope)) return; // เฉพาะไฟล์ของเกมนี้ (ใช้ได้ทั้ง /KcalPets/idle/ และ repo แยก)
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)) } return r })
    .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html'))));
});
