/**
 * AdhkarSearchResultsScreen — searches across all 269 built-in adhkar + custom adhkar
 * across all 15 supported languages simultaneously.
 */
import { state, t, getAllSearchableItems } from '../state/store.js';
import { ensureAllPacksLoaded } from '../core/i18n.js';
import { searchAdhkar } from '../core/searchEngine.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderSearchResultsScreen(main, route) {
  main.className = 'app-main app-main--narrow screen--search';
  const query = route.query || '';

  const renderResults = (results, loading = false) => {
    const catTitles = {};
    state.hisnulCategories.forEach((c) => { catTitles[c.id] = t(c.titleKey, c.defaultTitle); });
    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="Back">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('search_results', 'Search Results'))}</h1>
          <p class="top-bar__subtitle">${loading ? 'Searching all 15 languages…' : `${results.length} found`}</p>
        </div>
      </header>

      <form class="search-bar" id="search-again-form" style="margin-bottom:0.9rem">
        <input class="input" type="search" name="q" value="${escapeHtml(query)}" placeholder="${escapeHtml(t('search_placeholder', 'Search word, "exact phrase", or topic…'))}" />
        <button type="submit" class="btn btn--primary" aria-label="Search">${ICONS.search()}</button>
      </form>

      ${loading ? `<div class="glass-card empty-state">Loading multilingual search index…</div>` :
        results.length === 0 ? `<div class="glass-card empty-state">No matches found for “${escapeHtml(query)}”. Try another word or quoted phrase.</div>` : `
        <div class="stack">
          ${results.map(({ item, displayTitle, displayBody, categoryLabel }) => {
            const dest = item.hisnulCategoryId
              ? `#/reader/hisnul?hisnul=${encodeURIComponent(item.hisnulCategoryId)}&dhikr=${encodeURIComponent(item.id)}`
              : `#/reader/${item.category || 'morning'}?dhikr=${encodeURIComponent(item.id)}`;
            return `
              <button type="button" class="glass-card glass-card--interactive" data-nav="${dest}">
                <div class="row row--between" style="align-items:flex-start;margin-bottom:0.25rem">
                  <strong style="color:var(--header-color)">${escapeHtml(displayTitle)}</strong>
                  <span class="chip">${escapeHtml(categoryLabel || item.category)}</span>
                </div>
                <p class="search-result__snippet">${escapeHtml(displayBody || item.arabic)}</p>
              </button>`;
          }).join('')}
        </div>`}
    `;

    main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/more'));
    main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
    main.querySelector('#search-again-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = new FormData(e.target).get('q')?.toString().trim();
      navigate(`#/search?q=${encodeURIComponent(q || '')}`);
    });
  };

  renderResults([], true);
  ensureAllPacksLoaded().then(() => {
    const catTitles = {};
    state.hisnulCategories.forEach((c) => { catTitles[c.id] = t(c.titleKey, c.defaultTitle); });
    const hits = searchAdhkar(query, getAllSearchableItems(), state.prefs.selectedLanguage, catTitles);
    renderResults(hits, false);
  });
}
