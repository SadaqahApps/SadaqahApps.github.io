/**
 * MoreAdhkarScreen — Multilingual search bar + 22 Hisnul Muslim categories
 * using authentic Day/Night PNG icon artwork and decorative plaques.
 */
import { state, t, tf, getIsDay } from '../state/store.js';
import { isRtl } from '../core/i18n.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

const TALL_BAKED_CATEGORIES = new Set(['wellness', 'gratitude']);

function getPlaqueSrc(isDay, isTall) {
  if (isDay) {
    return isTall
      ? './assets/icons/ic_hisnul_plaque_day_tall.png'
      : './assets/icons/ic_hisnul_plaque_day.png';
  }
  return isTall
    ? './assets/icons/ic_hisnul_plaque_night_tall.png'
    : './assets/icons/ic_hisnul_plaque_night.png';
}

function fitPlaqueLabels(container, isDay, lang) {
  const rtl = isRtl(lang);
  const isBn = lang === 'bn';
  const plaques = container.querySelectorAll('.hisnul-card__plaque');
  plaques.forEach((plaque) => {
    const textEl = plaque.querySelector('[data-plaque-text]');
    const bgEl = plaque.querySelector('.hisnul-card__plaque-bg');
    if (!textEl || !bgEl) return;

    const baseMax = rtl ? 12.2 : (isBn ? 11.2 : 11.6);
    const minSize = rtl ? 8.8 : 7.8;

    const fitsAt = (sizePx) => {
      textEl.style.fontSize = `${sizePx}px`;
      return (
        textEl.scrollHeight <= textEl.clientHeight + 0.6 &&
        textEl.scrollWidth <= textEl.clientWidth + 0.6
      );
    };

    // Promote single-line short plaques to the tall plaque if the label overflows 1 line cleanly
    if (!plaque.classList.contains('is-tall')) {
      textEl.style.whiteSpace = 'nowrap';
      if (!fitsAt(10.2)) {
        plaque.classList.add('is-tall');
        bgEl.src = getPlaqueSrc(isDay, true);
      }
      textEl.style.whiteSpace = '';
    }

    let size = plaque.classList.contains('is-tall') ? (rtl ? 11.4 : (isBn ? 10.6 : 10.8)) : baseMax;
    while (size > minSize && !fitsAt(size)) {
      size = Number((size - 0.4).toFixed(2));
    }
    textEl.style.fontSize = `${size}px`;
  });
}

export function renderMoreAdhkarScreen(main) {
  main.className = 'app-main app-main--grid screen--more';
  const isDay = getIsDay();
  const lang = state.prefs.selectedLanguage || 'en';
  const showPlaqueOverlay = lang !== 'en';
  const rtl = isRtl(lang);
  const searchLabel = t('search_btn', 'Search');

  const searchHint = t('search_adhkar_hint', 'Search word, "phrase", or topic…');

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('more_adhkar_title', 'More Adhkar'))}</h1>
        <p class="top-bar__subtitle">${escapeHtml(t('hisnul_header_sub', 'Hisnul Muslim categories'))}</p>
      </div>
    </header>

    <form class="search-bar" id="more-search-form" style="margin-bottom:0.95rem" role="search" aria-label="${escapeHtml(searchLabel)}">
      <input class="input" type="search" name="q" dir="auto" placeholder="${escapeHtml(searchHint)}" aria-label="${escapeHtml(searchLabel)}" title="${escapeHtml(searchHint)}" />
      <button type="submit" class="btn btn--primary search-submit-btn" aria-label="${escapeHtml(searchLabel)}" title="${escapeHtml(searchLabel)}">${ICONS.search()}</button>
    </form>

    <div class="hisnul-grid" data-theme-appearance="${isDay ? 'day' : 'night'}">
      ${state.hisnulCategories.map((cat) => {
        const icon = isDay ? cat.dayIcon : cat.nightIcon;
        const label = t(cat.titleKey, cat.defaultTitle);
        const countLabel = tf('hisnul_count_fmt', '{0} adhkar', cat.itemIds.length);
        const dest = cat.isSalahAlias
          ? '#/reader/after_salah'
          : `#/reader/hisnul?hisnul=${encodeURIComponent(cat.id)}`;
        const useTall = TALL_BAKED_CATEGORIES.has(cat.id) || label.length > 14;
        const plaqueSrc = getPlaqueSrc(isDay, useTall);
        return `
          <button type="button" class="hisnul-card" data-nav="${dest}" aria-label="${escapeHtml(label)} (${escapeHtml(countLabel)})">
            ${showPlaqueOverlay ? `
              <span class="hisnul-card__art">
                <img class="hisnul-card__icon" src="${icon}" alt="" loading="lazy" />
                <span class="hisnul-card__plaque ${useTall ? 'is-tall' : ''} ${rtl ? 'is-rtl' : ''} ${lang === 'bn' ? 'is-bn' : ''}">
                  <img class="hisnul-card__plaque-bg" src="${plaqueSrc}" alt="" aria-hidden="true" />
                  <span class="hisnul-card__plaque-text" data-plaque-text dir="${rtl ? 'rtl' : 'ltr'}" lang="${escapeHtml(lang)}">${escapeHtml(label)}</span>
                </span>
              </span>` : `
              <img class="hisnul-card__icon" src="${icon}" alt="" loading="lazy" />`}
            <span class="hisnul-card__count">${escapeHtml(countLabel)}</span>
          </button>`;
      }).join('')}
    </div>
  `;

  if (showPlaqueOverlay) {
    requestAnimationFrame(() => {
      fitPlaqueLabels(main, isDay, lang);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (main.isConnected && main.classList.contains('screen--more')) {
          fitPlaqueLabels(main, isDay, lang);
        }
      });
    }
  }

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
  main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
  main.querySelector('#more-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = new FormData(e.target).get('q')?.toString().trim();
    if (q) navigate(`#/search?q=${encodeURIComponent(q)}`);
  });
}
