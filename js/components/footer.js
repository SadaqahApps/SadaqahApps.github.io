import { SITE_CONFIG } from '../config/site.js';
import { resolvePath } from '../utils/paths.js';

function appendLinkList(listEl, items, onlyExisting = false) {
  if (!listEl || !Array.isArray(items)) {
    return;
  }

  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const li = document.createElement('li');

    if (onlyExisting && !item.exists) {
      const span = document.createElement('span');
      span.className = 'site-footer__planned';
      span.textContent = item.label;
      span.setAttribute('data-planned-route', item.path);
      span.setAttribute('title', 'Page planned — not yet created');
      li.appendChild(span);
    } else {
      const link = document.createElement('a');
      link.className = 'site-footer__link';
      link.href = resolvePath(item.path);
      link.textContent = item.label;
      li.appendChild(link);
    }

    fragment.appendChild(li);
  });

  listEl.replaceChildren(fragment);
}

/**
 * Hydrates reusable footer statement, Explore links, Support route placeholders,
 * configurable Contact email, and copyright line.
 */
export function initFooter() {
  const footer = SITE_CONFIG.footer;
  if (!footer) {
    return;
  }

  document.querySelectorAll('[data-footer-statement]').forEach((el) => {
    el.textContent = footer.statement;
  });

  document.querySelectorAll('[data-footer-copyright]').forEach((el) => {
    el.textContent = footer.copyright;
  });

  document.querySelectorAll('[data-footer-explore]').forEach((el) => {
    appendLinkList(el, footer.exploreLinks, false);
  });

  document.querySelectorAll('[data-footer-support]').forEach((el) => {
    appendLinkList(el, footer.supportLinks, true);
  });

  document.querySelectorAll('[data-footer-contact]').forEach((container) => {
    const fragment = document.createDocumentFragment();
    const email = (footer.contact?.email || '').trim();

    if (email) {
      const link = document.createElement('a');
      link.className = 'site-footer__link site-footer__email';
      link.href = `mailto:${email}`;
      link.textContent = email;
      fragment.appendChild(link);
    } else {
      const link = document.createElement('a');
      link.className = 'site-footer__link site-footer__email';
      const fallbackEmail = footer.contact?.unconfiguredLabel || 'oursadaqah.app@gmail.com';
      link.href = `mailto:${fallbackEmail}`;
      link.textContent = fallbackEmail;
      fragment.appendChild(link);
    }

    container.replaceChildren(fragment);
  });
}
