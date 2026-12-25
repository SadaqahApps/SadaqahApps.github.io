import { initAppNavigation } from '../../../js/components/navigation.js';

/**
 * App-specific navigation entries (paths relative to the site root).
 * Example:
 * { label: 'Overview', path: 'apps/my-app/' },
 * { label: 'Section', path: 'apps/my-app/pages/section/' }
 */
const APP_NAV_ITEMS = [];

function initApp() {
  initAppNavigation(APP_NAV_ITEMS);
}

document.addEventListener('sadaqah:ready', initApp, { once: true });
