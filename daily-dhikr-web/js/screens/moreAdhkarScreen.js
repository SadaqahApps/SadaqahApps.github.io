/**
 * MoreAdhkarScreen — Multilingual search bar + 22 Hisnul Muslim categories
 * using authentic Day/Night PNG icon artwork and decorative plaques.
 */
import { state, t, getIsDay } from '../state/store.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderMoreAdhkarScreen(main) {
  main.className = 'app-main app-main--grid screen--more';
  const isDay = getIsDay();
  const lang = state.prefs.selectedLanguage || 'en';

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="Back">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('more_adhkar', 'More Adhkar'))}</h1>
        <p class="top-bar__subtitle">Hisnul Muslim · 22 categories</p>
      </div>
    </header>

    <form class="search-bar" id="more-search-form" style="margin-bottom:0.95rem">
      <input class="input" type="search" name="q" placeholder="${escapeHtml(t('search_placeholder', 'Search word, "exact phrase", or topic…'))}" aria-label="Search adhkar" />
      <button type="submit" class="btn btn--primary" aria-label="Search">${ICONS.search()}</button>
    </form>

    <div class="hisnul-grid">
      ${state.hisnulCategories.map((cat) => {
        const icon = isDay ? cat.dayIcon : cat.nightIcon;
        const label = t(cat.titleKey, cat.defaultTitle);
        const dest = cat.isSalahAlias
          ? '#/reader/after_salah'
          : `#/reader/hisnul?hisnul=${encodeURIComponent(cat.id)}`;
        return `
          <button type="button" class="hisnul-card" data-nav="${dest}" aria-label="${escapeHtml(label)} (${cat.itemIds.length} adhkar)">
            <img class="hisnul-card__icon" src="${icon}" alt="" loading="lazy" />
            ${lang !== 'en' ? `<span class="hisnul-card__title">${escapeHtml(label)}</span>` : ''}
            <span class="hisnul-card__count">${cat.itemIds.length} adhkar</span>
          </button>`;
      }).join('')}
    </div>
  `;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
  main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
  main.querySelector('#more-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = new FormData(e.target).get('q')?.toString().trim();
    if (q) navigate(`#/search?q=${encodeURIComponent(q)}`);
  });
}
