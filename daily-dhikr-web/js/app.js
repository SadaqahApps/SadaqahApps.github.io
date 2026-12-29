/**
 * Daily Dhikr Web App — main bootstrap entrypoint.
 * Zero frameworks, zero build step, strictly scoped to /daily-dhikr-web/.
 */
import { initStore, subscribe, tickClock, state, t } from './state/store.js';
import { initRouter, onRouteChange, parseHash } from './router.js';
import { updateAtmosphericBg } from './components/atmosphericBg.js';
import { mountAudioOverlay } from './components/audioOverlay.js';
import { closeModal } from './components/modals.js';

import { renderHomeScreen, cleanupHomeListeners } from './screens/homeScreen.js';
import { renderReaderScreen, cleanupReaderListeners } from './screens/readerScreen.js';
import { renderMoreAdhkarScreen } from './screens/moreAdhkarScreen.js';
import { renderSearchResultsScreen } from './screens/searchResultsScreen.js';
import { renderBookmarksScreen } from './screens/bookmarksScreen.js';
import { renderCollectionsScreen } from './screens/collectionsScreen.js';
import { renderFolderDetailScreen } from './screens/folderDetailScreen.js';
import { renderManageDhikrScreen } from './screens/manageDhikrScreen.js';
import { renderStreakHistoryScreen } from './screens/streakHistoryScreen.js';
import { renderAchievementsScreen } from './screens/achievementsScreen.js';
import { renderSettingsScreen } from './screens/settingsScreen.js';
import { renderLanguageScreen } from './screens/languageScreen.js';
import { renderThemeScreen } from './screens/themeScreen.js';
import { renderCustomThemeScreen } from './screens/customThemeScreen.js';
import { renderDuaPictureStudioScreen } from './screens/duaPictureStudioScreen.js';
import { renderAboutScreen } from './screens/aboutScreen.js';
import { renderLegalScreen } from './screens/legalScreen.js';
import { renderLicenseScreen } from './screens/licenseScreen.js';

const mainEl = document.getElementById('app-main');
let currentRoute = parseHash();

function renderCurrentRoute(route = currentRoute) {
  if (!mainEl || !state.ready) return;
  currentRoute = route;
  cleanupHomeListeners();
  cleanupReaderListeners();
  closeModal();

  switch (route.name) {
    case 'home':
      renderHomeScreen(mainEl);
      break;
    case 'reader':
      renderReaderScreen(mainEl, route);
      break;
    case 'more':
      renderMoreAdhkarScreen(mainEl);
      break;
    case 'search':
      renderSearchResultsScreen(mainEl, route);
      break;
    case 'bookmarks':
      renderBookmarksScreen(mainEl);
      break;
    case 'collections':
      renderCollectionsScreen(mainEl);
      break;
    case 'folder':
      renderFolderDetailScreen(mainEl, route);
      break;
    case 'manage':
      renderManageDhikrScreen(mainEl, route);
      break;
    case 'history':
      renderStreakHistoryScreen(mainEl);
      break;
    case 'achievements':
      renderAchievementsScreen(mainEl, false);
      break;
    case 'salah-achievements':
      renderAchievementsScreen(mainEl, true);
      break;
    case 'settings':
      renderSettingsScreen(mainEl);
      break;
    case 'language':
      renderLanguageScreen(mainEl);
      break;
    case 'theme':
      renderThemeScreen(mainEl);
      break;
    case 'custom-theme':
      renderCustomThemeScreen(mainEl);
      break;
    case 'studio':
      renderDuaPictureStudioScreen(mainEl, route);
      break;
    case 'about':
      renderAboutScreen(mainEl);
      break;
    case 'legal':
      renderLegalScreen(mainEl);
      break;
    case 'license':
      renderLicenseScreen(mainEl);
      break;
    default:
      renderHomeScreen(mainEl);
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
  updateAtmosphericBg();
}

function showUpdateBanner(worker) {
  const root = document.getElementById('update-banner-root');
  if (!root) return;
  root.innerHTML = `
    <div class="glass-card row row--between" style="padding:0.7rem 0.95rem;border-color:var(--gold);gap:0.65rem">
      <span style="font-size:0.84rem;font-weight:600">${t('web_update_ready', 'A new version of Daily Dhikr Web is ready.')}</span>
      <button type="button" class="btn btn--sm btn--primary" id="sw-update-btn">${t('update_btn', 'Update')}</button>
    </div>`;
  root.querySelector('#sw-update-btn')?.addEventListener('click', () => {
    worker.postMessage({ type: 'SKIP_WAITING' });
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  // Strictly scoped to ./ (/daily-dhikr-web/) — never touches parent website!
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    return;
  }
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then((reg) => {
      if (reg.waiting) showUpdateBanner(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', () => {
          if (next.state === 'installed' && navigator.serviceWorker.controller) {
            showUpdateBanner(next);
          }
        });
      });
    })
    .catch(() => {
      // Non-fatal in private browsing or restricted hosts
    });

  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}

async function boot() {
  if (mainEl) {
    mainEl.innerHTML = `
      <div class="empty-state" style="min-height:60vh;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:0.75rem">
        <img src="./assets/icons/ic_launcher_round.png" alt="${t('app_name', 'Daily Dhikr')}" style="width:68px;height:68px;border-radius:18px" />
        <div style="font-weight:700;font-size:1.1rem">${t('app_name', 'Daily Dhikr')}</div>
        <div style="font-size:0.86rem;opacity:0.75">${t('loading_library', 'Loading remembrance library…')}</div>
      </div>`;
  }

  try {
    await initStore();
  } catch (err) {
    if (mainEl) {
      mainEl.innerHTML = `
        <div class="glass-card empty-state" style="margin-top:18vh">
          <h1 style="margin:0 0 0.5rem;font-size:1.25rem">${t('could_not_load_app', 'Could not load Daily Dhikr')}</h1>
          <p style="margin:0 0 1rem;font-size:0.88rem;color:var(--text-secondary)">${String(err?.message || err)}</p>
          <button type="button" class="btn btn--primary" onclick="location.reload()">${t('retry_btn', 'Retry')}</button>
        </div>`;
    }
    return;
  }

  initRouter();
  mountAudioOverlay();

  let lastPeriod = state.period;
  let lastDateKey = state.dateKey;
  let lastBedtimeDateKey = state.bedtimeDateKey;
  let lastLang = state.prefs.selectedLanguage;
  let lastAppearance = state.prefs.appearanceMode;
  let lastColorTheme = state.prefs.colorTheme;
  let lastCustomBgM = state.customBgMorningUrl;
  let lastCustomBgE = state.customBgEveningUrl;
  let lastHijriOffset = state.prefs.hijriDateCorrectionDays;

  subscribe(() => {
    const scheduleChanged =
      lastPeriod !== state.period ||
      lastDateKey !== state.dateKey ||
      lastBedtimeDateKey !== state.bedtimeDateKey;
    const bgChanged =
      scheduleChanged ||
      lastAppearance !== state.prefs.appearanceMode ||
      lastColorTheme !== state.prefs.colorTheme ||
      lastCustomBgM !== state.customBgMorningUrl ||
      lastCustomBgE !== state.customBgEveningUrl ||
      lastHijriOffset !== state.prefs.hijriDateCorrectionDays;
    if (bgChanged) {
      lastPeriod = state.period;
      lastDateKey = state.dateKey;
      lastBedtimeDateKey = state.bedtimeDateKey;
      lastAppearance = state.prefs.appearanceMode;
      lastColorTheme = state.prefs.colorTheme;
      lastCustomBgM = state.customBgMorningUrl;
      lastCustomBgE = state.customBgEveningUrl;
      lastHijriOffset = state.prefs.hijriDateCorrectionDays;
      updateAtmosphericBg();
    }
    // Re-render current screen on language change, or Home on period/date rollover
    if (lastLang !== state.prefs.selectedLanguage) {
      lastLang = state.prefs.selectedLanguage;
      renderCurrentRoute(currentRoute);
    } else if (scheduleChanged && currentRoute.name === 'home') {
      renderCurrentRoute(currentRoute);
    }
  });

  onRouteChange((route) => {
    renderCurrentRoute(route);
  });

  renderCurrentRoute(parseHash());

  // Update time-aware Morning/Evening/Bedtime period every 60s
  setInterval(tickClock, 60000);

  registerServiceWorker();
}

boot();
