import { SITE_CONFIG } from '../config/site.js';
import { isCurrentPath, resolvePath } from '../utils/paths.js';

function createStarSeparator() {
  const sep = document.createElement('span');
  sep.className = 'site-nav__sep';
  sep.setAttribute('aria-hidden', 'true');
  sep.textContent = '✦';
  return sep;
}

/**
 * Renders navigation links from an array of { label, path } entries into a
 * target <ul> element using safe DOM methods.
 */
export function renderNavItems(listElement, items, options = {}) {
  if (!listElement || !Array.isArray(items)) {
    return;
  }

  const { withSeparators = false } = options;
  const fragment = document.createDocumentFragment();

  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'site-nav__item';

    if (withSeparators && index > 0) {
      li.appendChild(createStarSeparator());
    }

    const link = document.createElement('a');
    link.className = 'site-nav__link';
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
 * Wires responsive mobile menu toggle behavior.
 */
function initMobileMenu() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const menu = document.querySelector('[data-nav-menu]');
  if (!toggle || !menu) {
    return;
  }

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-is-open', open);
  };

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    setOpen(!expanded);
  });

  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) {
      return;
    }
    const href = link.getAttribute('href') || '';
    if (href.startsWith('#')) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900 && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
    }
  });
}

/**
 * Populates shared primary navigation and CTA inside the site header.
 */
export function initPrimaryNavigation() {
  const navLists = document.querySelectorAll('[data-nav-list]');
  navLists.forEach((list) => {
    renderNavItems(list, SITE_CONFIG.navItems, { withSeparators: true });
  });

  const ctaWrap = document.querySelector('.site-header__cta-wrap');
  const cta = document.querySelector('[data-header-cta]');
  if (document.body.dataset.page === 'home') {
    ctaWrap?.remove();
  } else if (cta && SITE_CONFIG.headerCta) {
    cta.textContent = SITE_CONFIG.headerCta.label;
    cta.setAttribute('href', resolvePath(SITE_CONFIG.headerCta.path));
  }

  initMobileMenu();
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
