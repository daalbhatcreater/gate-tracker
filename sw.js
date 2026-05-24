// GATE Tracker Service Worker v1
const CACHE = 'gate-tracker-v1';

// Shell assets to cache on install (app works offline after first load)
const SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
];

// CDN scripts to cache
const CDN = [
  'https://unpkg.com/react@18/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js',
  'https://unpkg.com/recharts@2.12.7/umd/Recharts.js',
  'https://unpkg.com/@babel/standalone/babel.min.js',
  'https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Nunito:wght@400;500;600&display=swap',
];

// Install: cache shell + CDN
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((cache) => {
      // Cache shell (must succeed)
      return cache.addAll(SHELL).then(() => {
        // Cache CDN (best effort — don't fail install if CDN is down)
        return Promise.allSettled(CDN.map(url => cache.add(url)));
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: remove old caches
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first for CDN/assets, network-first for HTML
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  // Always serve index.html for navigation (SPA routing)
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Cache-first for CDN scripts and static assets
  if (url.hostname === 'unpkg.com' || url.hostname.includes('fonts')) {
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request).then(res => {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return res;
      }))
    );
    return;
  }

  // Network-first for everything else
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request))
  );
});
