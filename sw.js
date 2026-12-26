/* Offline support: always try the network first, fall back to the saved copy when offline. */
const CACHE = 'igcse-cc-v24';
const FILES = ['./', 'index.html', 'styles.css', 'look.css', 'look-home.css', 'look-plan.css', 'look-syllabus.css', 'look-practise.css', 'look-focus.css', 'look-stats.css', 'look-moods.css','look-below.css', 'moods.js', 'mood-horizon.js', 'mood-elements.js', 'mood-poster.js', 'mood-player.js', 'mood-scoreboard.js', 'mood-exam.js', 'mood-ascent.js', 'mood-tickets.js', 'mood-desk.js', 'mood-dial.jpg', 'mood-horizon.jpg', 'mood-elements.jpg', 'mood-poster.jpg', 'mood-player.jpg', 'mood-scoreboard.jpg', 'mood-exam.jpg', 'mood-ascent.jpg', 'mood-tickets.jpg', 'mood-desk.jpg', 'data.js', 'decks.js', 'spanish.js', 'cambridge.js', 'questions.js', 'core.js', 'icons.js', 'lock.js', 'chapter-lock-plan.json', 'numberflow.js', 'dial.js', 'home.js', 'plan.js', 'syllabus.js', 'mistakes.js', 'papers.js', 'cards.js', 'focus.js', 'speak.js', 'grades.js', 'bank.js', 'subject.js', 'chapters.js', 'topic.js', 'insights.js', 'motion.js', 'main.js', 'icon.svg', 'manifest.webmanifest'];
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
