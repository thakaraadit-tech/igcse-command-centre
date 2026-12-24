/* Offline support: always try the network first, fall back to the saved copy when offline. */
const CACHE = 'igcse-cc-v17';
const FILES = ['./', 'index.html', 'styles.css', 'data.js', 'decks.js', 'spanish.js', 'cambridge.js', 'questions.js', 'core.js', 'icons.js', 'lock.js', 'chapter-lock-plan.json', 'numberflow.js', 'home.js', 'study.js', 'practice.js', 'speak.js', 'grades.js', 'bank.js', 'subject.js', 'chapters.js', 'topic.js', 'insights.js', 'motion.js', 'main.js', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch { return (await c.match(e.request, { ignoreSearch: true })) || Response.error(); }
  }));
});
