/**
 * AdhkarSearchResultsScreen — searches across all 269 built-in adhkar + custom adhkar
 * across all 15 supported languages simultaneously.
 */
import { state, t, tf, getAllSearchableItems } from '../state/store.js';
import { ensureAllPacksLoaded } from '../core/i18n.js';
import { searchAdhkar } from '../core/searchEngine.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

function buildCategoryTitleMap() {
  const map = {
    morning: t('cat_morning', 'Morning'),
    evening: t('cat_evening', 'Evening'),
    bedtime: t('cat_bedtime', 'Bedtime'),
    after_salah: t('cat_after_salah', 'After salah'),
    custom: t('cat_custom', 'Custom'),
  };
  state.hisnulCategories.forEach((c) => {
    map[c.id] = t(c.titleKey, c.defaultTitle);
  });
  return map;
}

export function renderSearchResultsScreen(main, route) {
  main.className = 'app-main app-main--narrow screen--search';
  const query = route.query || '';

  const renderResults = (results, loading = false) => {
    const searchLabel = t('search_btn', 'Search');
    const searchHint = t('search_adhkar_hint', 'Search word, "phrase", or topic…');
    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('search_results_title', 'Search Results'))}</h1>
          <p class="top-bar__subtitle">${escapeHtml(loading ? t('searching_all_languages', 'Searching all adhkar & languages…') : tf('search_found_fmt', '{0} results found', results.length))}</p>
        </div>
      </header>

      <form class="search-bar" id="search-again-form" style="margin-bottom:0.9rem" role="search" aria-label="${escapeHtml(searchLabel)}">
        <input class="input" type="search" name="q" dir="auto" value="${escapeHtml(query)}" placeholder="${escapeHtml(searchHint)}" aria-label="${escapeHtml(searchLabel)}" title="${escapeHtml(searchHint)}" />
        <button type="submit" class="btn btn--primary search-submit-btn" aria-label="${escapeHtml(searchLabel)}" title="${escapeHtml(searchLabel)}">${ICONS.search()}</button>
      </form>

      ${loading ? `<div class="glass-card empty-state">${escapeHtml(t('loading_search_index', 'Loading multilingual search index…'))}</div>` :
        results.length === 0 ? `<div class="glass-card empty-state">${escapeHtml(tf('search_no_matches_for', 'No matches found for “{0}”. Try another word or quoted phrase.', query))}</div>` : `
        <div class="stack">
          ${results.map(({ item, displayTitle, displayBody, categoryLabel }) => {
            const dest = item.hisnulCategoryId
              ? `#/reader/hisnul?hisnul=${encodeURIComponent(item.hisnulCategoryId)}&dhikr=${encodeURIComponent(item.id)}`
              : `#/reader/${item.category || 'morning'}?dhikr=${encodeURIComponent(item.id)}`;
            return `
              <button type="button" class="glass-card glass-card--interactive" data-nav="${dest}">
                <div class="row row--between" style="align-items:flex-start;margin-bottom:0.25rem">
                  <strong style="color:var(--header-color)">${escapeHtml(displayTitle)}</strong>
                  <span class="chip">${escapeHtml(categoryLabel || t(`cat_${item.category}`, item.category))}</span>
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
    const catTitles = buildCategoryTitleMap();
    const hits = searchAdhkar(query, getAllSearchableItems(), state.prefs.selectedLanguage, catTitles);
    renderResults(hits, false);
  });
}
