/**
 * BookmarksScreen — filter dropdown + direct launch into Reader (bookmarksOnly mode).
 */
import { state, t, tf, toggleBookmark } from '../state/store.js';
import { localizedTitle } from '../core/i18n.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

function getItemCategoryLabel(it) {
  if (it.hisnulCategoryId) {
    const cat = state.hisnulCategories.find((c) => c.id === it.hisnulCategoryId);
    if (cat) return t(cat.titleKey, cat.defaultTitle);
    return t('hisnul_muslim_label', 'Hisnul Muslim');
  }
  return t(`cat_${it.category}`, it.category || '');
}

export function renderBookmarksScreen(main) {
  main.className = 'app-main app-main--narrow screen--collections';
  const lang = state.prefs.selectedLanguage;
  let filterCat = 'all';

  const draw = () => {
    const all = [...state.bookmarks].map((id) => state.dhikrsById.get(id)).filter(Boolean);
    const list = filterCat === 'all' ? all : all.filter((d) => (d.hisnulCategoryId ? 'hisnul' : d.category) === filterCat);

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('bookmarks_title', 'Bookmarked Dhikrs'))}</h1>
          <p class="top-bar__subtitle">${escapeHtml(tf('bookmarks_saved_fmt', '{0} saved', all.length))}</p>
        </div>
        ${all.length > 0 ? `<button type="button" class="btn btn--sm btn--primary" data-nav="#/reader/bookmarks?bookmarks=1">${escapeHtml(t('recite_all', 'Recite All'))}</button>` : ''}
      </header>

      <div class="row row--between" style="margin-bottom:0.8rem">
        <select class="select" id="bm-filter" style="max-width:220px" aria-label="${escapeHtml(t('filter_all_categories', 'All categories'))}">
          <option value="all" ${filterCat === 'all' ? 'selected' : ''}>${escapeHtml(t('filter_all_categories', 'All categories'))}</option>
          <option value="morning" ${filterCat === 'morning' ? 'selected' : ''}>${escapeHtml(t('cat_morning', 'Morning'))}</option>
          <option value="evening" ${filterCat === 'evening' ? 'selected' : ''}>${escapeHtml(t('cat_evening', 'Evening'))}</option>
          <option value="bedtime" ${filterCat === 'bedtime' ? 'selected' : ''}>${escapeHtml(t('cat_bedtime', 'Bedtime'))}</option>
          <option value="after_salah" ${filterCat === 'after_salah' ? 'selected' : ''}>${escapeHtml(t('cat_after_salah', 'After salah'))}</option>
          <option value="hisnul" ${filterCat === 'hisnul' ? 'selected' : ''}>${escapeHtml(t('hisnul_muslim_label', 'Hisnul Muslim'))}</option>
          <option value="custom" ${filterCat === 'custom' ? 'selected' : ''}>${escapeHtml(t('cat_custom', 'Custom'))}</option>
        </select>
      </div>

      ${list.length === 0 ? `
        <div class="glass-card empty-state">
          <p>${escapeHtml(t('bookmarks_empty_body', 'Tap the bookmark icon on any dhikr to save it here.'))}</p>
        </div>` : `
        <div class="stack">
          ${list.map((it) => `
            <div class="glass-card row row--between" style="gap:0.65rem">
              <button type="button" style="flex:1;min-width:0;text-align:start;background:none;border:0;padding:0;cursor:pointer" data-nav="#/reader/bookmarks?bookmarks=1&dhikr=${encodeURIComponent(it.id)}">
                <div style="font-weight:700;color:var(--header-color)">${escapeHtml(localizedTitle(it, lang))}</div>
                <div style="font-size:0.78rem;color:var(--text-secondary)">${escapeHtml(getItemCategoryLabel(it))}</div>
              </button>
              <button type="button" class="icon-btn icon-btn--active" style="width:36px;height:36px" data-unbm="${escapeHtml(it.id)}" aria-label="${escapeHtml(t('remove_bookmark', 'Remove bookmark'))}" title="${escapeHtml(t('remove_bookmark', 'Remove bookmark'))}">${ICONS.bookmark(true)}</button>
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
