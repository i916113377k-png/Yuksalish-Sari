const CACHE = 'ys-v8';
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const FILES = ['./', './index.html', './style.css', './script.js', './sync.js', './extra.js', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png',
  SDK + 'app-compat.js', SDK + 'auth-compat.js', SDK + 'firestore-compat.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
