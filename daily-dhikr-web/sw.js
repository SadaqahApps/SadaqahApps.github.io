/**
 * Daily Dhikr Web App Service Worker.
 * Strictly scoped to /daily-dhikr-web/ — never intercepts requests for the parent Sadaqah Apps website.
 */
const APP_CACHE = 'daily-dhikr-shell-v35';
const AUDIO_CACHE = 'daily-dhikr-audio-v1';
const API_CACHE = 'daily-dhikr-opendua-api-v1';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './LICENSE_ISL_C_1_2.txt',
  './css/tokens.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/screens.css',
  './js/app.js',
  './js/router.js',
  './js/state/prefs.js',
  './js/state/db.js',
  './js/state/store.js',
  './js/core/timeSchedule.js',
  './js/core/salahTimeCalculator.js',
  './js/core/approxLocation.js',
  './js/core/lunarCalendar.js',
  './js/core/folderHierarchy.js',
  './js/core/i18n.js',
  './js/core/transliterationLocalizer.js',
  './js/core/sourceLocalizer.js',
  './js/core/wbwCompleter.js',
  './js/core/searchEngine.js',
  './js/core/achievements.js',
  './js/core/themeEngine.js',
  './js/components/icons.js',
  './js/components/celestialOrbs.js',
  './js/components/atmosphericBg.js',
  './js/components/progressRing.js',
  './js/components/dotsMap.js',
  './js/components/modals.js',
  './js/components/checkbox.js',
  './js/components/audioOverlay.js',
  './js/audio/openDuaClient.js',
  './js/audio/audioPlayer.js',
  './js/screens/homeScreen.js',
  './js/screens/readerScreen.js',
  './js/screens/moreAdhkarScreen.js',
  './js/screens/searchResultsScreen.js',
  './js/screens/bookmarksScreen.js',
  './js/screens/collectionsScreen.js',
  './js/screens/folderDetailScreen.js',
  './js/screens/manageDhikrScreen.js',
  './js/screens/streakHistoryScreen.js',
  './js/screens/achievementsScreen.js',
  './js/screens/settingsScreen.js',
  './js/screens/languageScreen.js',
  './js/screens/themeScreen.js',
  './js/screens/customThemeScreen.js',
  './js/screens/duaPictureStudioScreen.js',
  './js/screens/aboutScreen.js',
  './js/screens/legalScreen.js',
  './js/screens/licenseScreen.js',
  './data/dhikrs.json',
  './data/hisnul-categories.json',
  './data/after-salah-structure.json',
  './data/opendua-mapping.json',
  './data/frames.json',
  './data/themes.json',
  './data/canonical-keys.json',
  './data/tz-coords.json',
  './translations/en.json',
  './assets/bg/Morning-web.jpeg',
  './assets/bg/Evening-web.jpeg',
  './assets/custom_folder_icons.jpeg',
  './assets/folder-icons/book.png',
  './assets/folder-icons/bookmark.png',
  './assets/folder-icons/compass.png',
  './assets/folder-icons/folder.png',
  './assets/folder-icons/hands.png',
  './assets/folder-icons/heart.png',
  './assets/folder-icons/menuBook.png',
  './assets/folder-icons/moon.png',
  './assets/folder-icons/mosque.png',
  './assets/folder-icons/sparkles.png',
  './assets/folder-icons/star.png',
  './assets/folder-icons/sun.png',
  './assets/icons/ic_launcher.png',
  './assets/icons/ic_launcher_round.png',
  './assets/icons/ic_hisnul_plaque_day.png',
  './assets/icons/ic_hisnul_plaque_day_tall.png',
  './assets/icons/ic_hisnul_plaque_night.png',
  './assets/icons/ic_hisnul_plaque_night_tall.png',
  './assets/celestial/sun-realistic.webp',
  './assets/celestial/sunset-realistic.webp',
  './assets/celestial/moon-texture.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then((cache) => Promise.allSettled(APP_SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([APP_CACHE, AUDIO_CACHE, API_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('daily-dhikr-') && !keep.has(k))
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // OpenDua API: stale-while-revalidate into API_CACHE
  if (url.origin === 'https://api.opendua.org') {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const network = fetch(req).then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // OpenDua MP3 audio: cache-first if explicitly cached, else network
  if (url.origin === 'https://audio.opendua.org') {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        return fetch(req);
      })
    );
    return;
  }

  // Strictly only handle same-origin requests inside our scope (/daily-dhikr-web/)
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scopePath)) {
    return;
  }

  // Navigation requests fall back to ./index.html when offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(APP_CACHE).then((c) => c.put('./index.html', clone));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Stylesheets & JS modules: network-first so UI/bug fixes take effect immediately,
  // with APP_CACHE offline fallback preserving full offline capability
  if (url.pathname.endsWith('.css') || url.pathname.endsWith('.js')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(APP_CACHE).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Static assets, fonts, translations, JSON datasets: cache-first with background refresh
  event.respondWith(
    caches.open(APP_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) {
        fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
        }).catch(() => {});
        return cached;
      }
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    })
  );
});
