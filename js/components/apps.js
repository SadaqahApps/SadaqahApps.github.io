import { SITE_CONFIG } from '../config/site.js';
import { resolvePath } from '../utils/paths.js';

/**
 * Builds an open-bottom scalloped/multifoil Moorish arch SVG outline with
 * solid visible antique-gold/cream strokes and no fill or bottom border.
 */
function buildArchFrameSvg() {
  const outerPath =
    'M 16,344 L 16,162 ' +
    'C 16,134 32,118 56,115 ' +
    'C 60,86 78,70 100,66 ' +
    'C 108,42 126,29 144,22 ' +
    'C 151,17 156,11 160,4 ' +
    'C 164,11 169,17 176,22 ' +
    'C 194,29 212,42 220,66 ' +
    'C 242,70 260,86 264,115 ' +
    'C 288,118 304,134 304,162 ' +
    'L 304,344';

  const innerPath =
    'M 24,340 L 24,164 ' +
    'C 24,140 38,125 61,122 ' +
    'C 66,95 82,79 104,74 ' +
    'C 112,51 129,38 147,30 ' +
    'C 153,25 157,20 160,14 ' +
    'C 163,20 167,25 173,30 ' +
    'C 191,38 208,51 216,74 ' +
    'C 238,79 254,95 259,122 ' +
    'C 282,125 296,140 296,164 ' +
    'L 296,340';

  return `
    <svg class="app-arch__frame" viewBox="0 0 320 350" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
      <path d="${outerPath}" fill="none" stroke="#F3D9A6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      <path d="${innerPath}" fill="none" stroke="#E2BC7B" stroke-width="1.1" stroke-opacity="0.72" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

const FALLBACK_ICON_SVG = `
  <svg class="app-icon__svg" viewBox="0 0 120 96" aria-hidden="true">
    <rect x="30" y="18" width="60" height="60" rx="1.5" fill="#123A2B" stroke="#D4AF37" stroke-width="1.8" />
    <rect x="30" y="18" width="60" height="60" rx="1.5" fill="#123A2B" stroke="#D4AF37" stroke-width="1.8" transform="rotate(45 60 48)" />
    <circle cx="60" cy="48" r="14" fill="none" stroke="#F0D088" stroke-width="1.2" />
  </svg>
`;

function parseSvgFragment(svgString) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString.trim(), 'image/svg+xml');
  const svg = doc.documentElement;
  if (svg.nodeName.toLowerCase() === 'parsererror') {
    return null;
  }
  return document.importNode(svg, true);
}

function showAppDetail(panelEl, app, triggerEl) {
  if (!panelEl) {
    return;
  }

  const sameOpen = panelEl.dataset.activeApp === app.id && !panelEl.hidden;
  if (sameOpen) {
    panelEl.hidden = true;
    panelEl.dataset.activeApp = '';
    if (triggerEl) {
      triggerEl.setAttribute('aria-expanded', 'false');
    }
    return;
  }

  document.querySelectorAll('[data-app-action-btn]').forEach((btn) => {
    btn.setAttribute('aria-expanded', 'false');
  });

  const titleEl = panelEl.querySelector('[data-app-notice-title]');
  const bodyEl = panelEl.querySelector('[data-app-notice-body]');
  if (titleEl) {
    titleEl.textContent = app.title;
  }
  if (bodyEl) {
    bodyEl.textContent = app.detailMessage;
  }

  panelEl.dataset.activeApp = app.id;
  panelEl.hidden = false;
  if (triggerEl) {
    triggerEl.setAttribute('aria-expanded', 'true');
  }
}

function createActionElement(app, noticePanel) {
  if (app.actionType === 'static') {
    const statusNote = document.createElement('p');
    statusNote.className = 'app-arch__status-note';
    statusNote.textContent = app.actionLabel;
    return statusNote;
  }

  if (app.downloadUrl) {
    const link = document.createElement('a');
    link.className = 'app-arch__action';
    link.href = resolvePath(app.downloadUrl);
    if (/^https?:\/\//i.test(app.downloadUrl)) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    link.textContent = `${app.actionLabel} →`;
    return link;
  }

  if (app.href) {
    const link = document.createElement('a');
    link.className = 'app-arch__action';
    link.href = resolvePath(app.href);
    link.textContent = `${app.actionLabel} →`;
    return link;
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'app-arch__action app-arch__action--btn';
  button.setAttribute('data-app-action-btn', '');
  button.setAttribute('data-app-id', app.id);
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'app-notice-panel');
  button.textContent = `${app.actionLabel} →`;
  button.addEventListener('click', () => showAppDetail(noticePanel, app, button));
  return button;
}

/**
 * Enhances the static HTML SVG arches in index.html without removing or
 * replacing them. Wires download/detail actions from SITE_CONFIG.apps and
 * appends any additional future apps configured beyond the initial three.
 */
export function initApplicationsSection() {
  const grid = document.querySelector('[data-apps-grid]');
  const noticePanel = document.querySelector('[data-app-notice]');
  const noticeClose = document.querySelector('[data-app-notice-close]');
  if (!grid || !Array.isArray(SITE_CONFIG.apps)) {
    return;
  }

  if (noticeClose && noticePanel) {
    noticeClose.addEventListener('click', () => {
      noticePanel.hidden = true;
      noticePanel.dataset.activeApp = '';
      document.querySelectorAll('[data-app-action-btn]').forEach((btn) => {
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  SITE_CONFIG.apps.forEach((app) => {
    const existingArticle = document.getElementById(`app-${app.id}`);

    if (existingArticle) {
      const content = existingArticle.querySelector('.app-arch__content');
      const existingBtn = existingArticle.querySelector('[data-app-action-btn]');

      if (existingBtn) {
        if (app.downloadUrl) {
          existingBtn.replaceWith(createActionElement(app, noticePanel));
        } else {
          existingBtn.addEventListener('click', () => showAppDetail(noticePanel, app, existingBtn));
        }
      } else if (content && app.downloadUrl && !existingArticle.querySelector('.app-arch__action')) {
        content.appendChild(createActionElement(app, noticePanel));
      }
      return;
    }

    /* Append any newly added future application from SITE_CONFIG.apps */
    const article = document.createElement('article');
    article.className = `app-arch app-arch--${app.status || 'in-development'}`;
    article.id = `app-${app.id}`;

    const frameNode = parseSvgFragment(buildArchFrameSvg());
    if (frameNode) {
      article.appendChild(frameNode);
    }

    const inner = document.createElement('div');
    inner.className = 'app-arch__content';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'app-arch__icon';
    const iconNode = parseSvgFragment(FALLBACK_ICON_SVG);
    if (iconNode) {
      iconWrap.appendChild(iconNode);
    }
    inner.appendChild(iconWrap);

    const title = document.createElement('h3');
    title.className = 'app-arch__title';
    title.textContent = app.title;
    inner.appendChild(title);

    const desc = document.createElement('p');
    desc.className = 'app-arch__desc';
    desc.textContent = app.description;
    inner.appendChild(desc);

    const badge = document.createElement('p');
    badge.className = 'app-arch__meta';
    badge.textContent = app.badge;
    inner.appendChild(badge);

    inner.appendChild(createActionElement(app, noticePanel));

    article.appendChild(inner);
    grid.appendChild(article);
  });
}
