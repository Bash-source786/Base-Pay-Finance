const CACHE_NAME = 'basepay-shell-v15';
const SHELL = [
  '/', '/index.html', '/basepay-budget.js', '/basepay-auth.js',
  '/basepay-cloud.js', '/basepay-tutorial.js', '/analytics.js',
  '/analytics-config.js', '/supabase-config.js', '/basepay-progression.js', '/basepay-completion.js', '/basepay-missions.js', '/basepay-daily-dilemma.js', '/basepay-review-fixes.js', '/basepay-challenges.js', '/site.webmanifest',
  '/favicon.ico', '/apple-touch-icon.png', '/penny.js', '/penny-chat.js', '/plan5-estimator.html', '/payslip-checker.html', '/minimum-wage-checker.html', '/isa-guide.html', '/assets/penny.webp', '/assets/penny-analysing.webp', '/assets/penny-encouraging.webp', '/assets/penny-curious.webp'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put('/index.html', response.clone()));
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match('/index.html'))));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
    return response;
  })));
});
