/**
 * BookmarksScreen — filter dropdown + direct launch into Reader (bookmarksOnly mode).
 */
import { state, t, toggleBookmark } from '../state/store.js';
import { localizedTitle } from '../core/i18n.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderBookmarksScreen(main) {
  main.className = 'app-main app-main--narrow screen--collections';
  const lang = state.prefs.selectedLanguage;
  let filterCat = 'all';

  const draw = () => {
    const all = [...state.bookmarks].map((id) => state.dhikrsById.get(id)).filter(Boolean);
    const list = filterCat === 'all' ? all : all.filter((d) => (d.hisnulCategoryId ? 'hisnul' : d.category) === filterCat);

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="Back">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('bookmarks', 'Bookmarks'))}</h1>
          <p class="top-bar__subtitle">${all.length} saved</p>
        </div>
        ${all.length > 0 ? `<button type="button" class="btn btn--sm btn--primary" data-nav="#/reader/bookmarks?bookmarks=1">Read All</button>` : ''}
      </header>

      <div class="row row--between" style="margin-bottom:0.8rem">
        <select class="select" id="bm-filter" style="max-width:220px">
          <option value="all" ${filterCat === 'all' ? 'selected' : ''}>All categories</option>
          <option value="morning" ${filterCat === 'morning' ? 'selected' : ''}>Morning</option>
          <option value="evening" ${filterCat === 'evening' ? 'selected' : ''}>Evening</option>
          <option value="bedtime" ${filterCat === 'bedtime' ? 'selected' : ''}>Bedtime</option>
          <option value="after_salah" ${filterCat === 'after_salah' ? 'selected' : ''}>After Salah</option>
          <option value="hisnul" ${filterCat === 'hisnul' ? 'selected' : ''}>Hisnul Muslim</option>
          <option value="custom" ${filterCat === 'custom' ? 'selected' : ''}>Custom</option>
        </select>
      </div>

      ${list.length === 0 ? `
        <div class="glass-card empty-state">
          <p>No bookmarks yet. Tap the bookmark icon on any dhikr card to save it here.</p>
        </div>` : `
        <div class="stack">
          ${list.map((it) => `
            <div class="glass-card row row--between" style="gap:0.65rem">
              <button type="button" style="flex:1;min-width:0;text-align:start;background:none;border:0;padding:0;cursor:pointer" data-nav="#/reader/bookmarks?bookmarks=1&dhikr=${encodeURIComponent(it.id)}">
                <div style="font-weight:700;color:var(--header-color)">${escapeHtml(localizedTitle(it, lang))}</div>
                <div style="font-size:0.78rem;color:var(--text-secondary)">${escapeHtml(it.hisnulCategoryId || it.category)}</div>
              </button>
              <button type="button" class="icon-btn icon-btn--active" style="width:36px;height:36px" data-unbm="${escapeHtml(it.id)}" aria-label="Remove bookmark">${ICONS.bookmark(true)}</button>
            </div>`).join('')}
        </div>`}
    `;

    main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
    main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
    main.querySelector('#bm-filter')?.addEventListener('change', (e) => { filterCat = e.target.value; draw(); });
    main.querySelectorAll('[data-unbm]').forEach((el) =>
      el.addEventListener('click', async () => { await toggleBookmark(el.dataset.unbm); draw(); })
    );
  };
  draw();
}
