'use strict';
// Macht die App ohne Internet nutzbar. Bei jeder Änderung an den Dateien CACHE hochzählen.
const CACHE = 'trainings-app-3.16.4';
// Produktdaten: bei neuem Stand DB hochzählen. Geladene Teile bleiben für unterwegs gespeichert.
const DB = 'trainings-db-2026-12-28';
const FILES = ['./', 'index.html', 'style.css', 'theme.js', 'logic.js', 'app.js', 'scan.js', 'food.js', 'skin.js', 'kanal.js', 'friends.js', 'pages.js', 'figur.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
  // Versionsangabe in der Adresse, damit nie alte und neue Dateien gemischt werden
  const r = await fetch(`${f}?v=${CACHE}`, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r);
}))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => (n.startsWith('trainings-app-') && n !== CACHE) || (n.startsWith('trainings-db-') && n !== DB)).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/db/')) return e.respondWith(caches.open(DB).then(async c => { const m = await c.match(e.request); if (m) return m; const r = await fetch(e.request); if (r.ok) await c.put(e.request, r.clone()); return r; }));
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
