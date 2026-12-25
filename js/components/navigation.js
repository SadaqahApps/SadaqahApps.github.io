import { SITE_CONFIG } from '../config/site.js';
import { isCurrentPath, resolvePath } from '../utils/paths.js';

/**
 * Renders navigation links from an array of { label, path } entries into a
 * target <ul> element using safe DOM methods.
 */
export function renderNavItems(listElement, items) {
  if (!listElement || !Array.isArray(items)) {
    return;
  }

  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = resolvePath(item.path);
    link.textContent = item.label;

    if (isCurrentPath(item.path)) {
      link.setAttribute('aria-current', 'page');
    }

    li.appendChild(link);
    fragment.appendChild(li);
  });

  listElement.replaceChildren(fragment);
}

/**
 * Populates shared primary navigation inside the site header.
 */
export function initPrimaryNavigation() {
  const navLists = document.querySelectorAll('[data-nav-list]');
  navLists.forEach((list) => {
    renderNavItems(list, SITE_CONFIG.navItems);
  });
}

/**
 * Optional helper for standalone apps under /apps/<app-name>/ to render their
 * own dedicated section navigation while preserving the shared site header.
 */
export function initAppNavigation(items) {
  const appNavList = document.querySelector('[data-app-nav-list]');
  if (!appNavList || !Array.isArray(items)) {
    return;
  }
  renderNavItems(appNavList, items);
}
