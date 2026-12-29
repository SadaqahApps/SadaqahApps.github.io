/**
 * FolderDetailScreen — nested subfolders, assigned built-in & custom dhikrs,
 * add existing dhikr, create subfolder, reorder items, edit/delete folder.
 */
import { state, t, tf, getItemsForCategory, deleteCustomFolder, updatePrefs, showToast } from '../state/store.js';
import { childFoldersOf } from '../core/folderHierarchy.js';
import { localizedTitle } from '../core/i18n.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml, openFolderEditorModal, openCustomDhikrEditorModal, openModal } from '../components/modals.js';
import { ICONS, renderFolderIcon } from '../components/icons.js';
import { renderCheckbox } from '../components/checkbox.js';

const FOLDER_COLORS = ['#28B884', '#3E95F7', '#F2A93B', '#EC6B8F', '#B06BE8', '#29BAC2', '#D4845C', '#8CA4C0'];

export function renderFolderDetailScreen(main, route) {
  main.className = 'app-main app-main--narrow screen--collections';
  const folderId = Number(route.folderId);
  const lang = state.prefs.selectedLanguage;

  const draw = () => {
    const folder = state.customFolders.find((f) => f.id === folderId);
    if (!folder) {
      main.innerHTML = `<div class="glass-card empty-state"><p>${escapeHtml(t('folder_not_found', 'Folder not found.'))}</p><button type="button" class="btn" id="go-col">${escapeHtml(t('back_to_collections', 'Back to Collections'))}</button></div>`;
      main.querySelector('#go-col')?.addEventListener('click', () => navigate('#/collections'));
      return;
    }

    const subFolders = childFoldersOf(state.customFolders, state.prefs.folderParentMap || {}, folderId);
    const items = getItemsForCategory('custom', { folderId });
    const itemsCountLabel = items.length === 1
      ? tf('item_count_one_fmt', '{0} item', items.length)
      : tf('items_count_fmt', '{0} items', items.length);

    const folderColor = FOLDER_COLORS[(folder.colorIndex ?? 0) % FOLDER_COLORS.length] || '#28B884';

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
        <span class="nav-tile__icon" style="background:${folderColor}24;color:${folderColor};border:1px solid ${folderColor}45">${renderFolderIcon(folder.iconKey)}</span>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(folder.name)}</h1>
          <p class="top-bar__subtitle">${escapeHtml(folder.description || itemsCountLabel)}</p>
        </div>
        <div class="top-bar__actions">
          <button type="button" class="icon-btn" id="btn-edit-folder" aria-label="${escapeHtml(t('edit_folder_action', 'Edit folder'))}" title="${escapeHtml(t('edit_folder_action', 'Edit folder'))}">${ICONS.edit()}</button>
          <button type="button" class="icon-btn" id="btn-del-folder" aria-label="${escapeHtml(t('delete_folder_action', 'Delete folder'))}" title="${escapeHtml(t('delete_folder_action', 'Delete folder'))}">${ICONS.trash()}</button>
        </div>
      </header>

      <div class="row row--wrap" style="gap:0.45rem;margin-bottom:0.9rem">
        ${items.length > 0 ? `<button type="button" class="btn btn--compact btn--primary" data-nav="#/reader/custom?folder=${folderId}">${escapeHtml(t('open_reader', 'Open Reader'))}</button>` : ''}
        <button type="button" class="btn btn--compact" id="btn-sub-folder">${ICONS.folderPlus()}<span>${escapeHtml(t('new_subfolder', 'Subfolder'))}</span></button>
        <button type="button" class="btn btn--compact" id="btn-add-existing">${ICONS.plus()}<span>${escapeHtml(t('add_existing_btn', 'Add Dhikrs'))}</span></button>
        <button type="button" class="btn btn--compact" id="btn-new-in-folder">${ICONS.plus()}<span>${escapeHtml(t('new_custom_short', 'New Custom'))}</span></button>
      </div>

      ${subFolders.length > 0 ? `
        <p class="section-label">${escapeHtml(tf('subfolders_header_fmt', 'Subfolders ({0})', subFolders.length))}</p>
        <div class="stack" style="gap:0.5rem;margin-bottom:1rem">
          ${subFolders.map((sf) => {
            const sfColor = FOLDER_COLORS[(sf.colorIndex ?? 0) % FOLDER_COLORS.length] || '#28B884';
            return `
            <div class="glass-card nav-tile">
              <button type="button" class="nav-tile__main" data-nav="#/folder/${sf.id}">
                <span class="nav-tile__icon" style="background:${sfColor}24;color:${sfColor};border:1px solid ${sfColor}45">${renderFolderIcon(sf.iconKey)}</span>
                <span class="nav-tile__text">
                  <div class="nav-tile__title">${escapeHtml(sf.name)}</div>
                </span>
              </button>
              <span class="nav-tile__chev">${ICONS.chevronRight()}</span>
            </div>`;
          }).join('')}
        </div>` : ''}

      <p class="section-label">${escapeHtml(itemsCountLabel)}</p>
      ${items.length === 0 ? `<div class="glass-card empty-state" style="padding:1.25rem 1rem">${escapeHtml(t('folder_empty_body', 'No dhikrs in this folder yet.'))}</div>` : `
        <div class="stack" style="gap:0.5rem">
          ${items.map((it, idx) => `
            <div class="glass-card nav-tile">
              <button type="button" class="nav-tile__main" data-nav="#/reader/custom?folder=${folderId}&dhikr=${encodeURIComponent(it.id)}">
                <span class="nav-tile__text">
                  <div class="nav-tile__title">${escapeHtml(localizedTitle(it, lang))}</div>
                </span>
              </button>
              <span class="nav-tile__actions">
                <button type="button" class="nav-tile__action-btn" data-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="${escapeHtml(t('move_up', 'Move up'))}" title="${escapeHtml(t('move_up', 'Move up'))}">${ICONS.arrowUp()}</button>
                <button type="button" class="nav-tile__action-btn" data-dn="${idx}" ${idx === items.length - 1 ? 'disabled' : ''} aria-label="${escapeHtml(t('move_down', 'Move down'))}" title="${escapeHtml(t('move_down', 'Move down'))}">${ICONS.arrowDown()}</button>
                <button type="button" class="nav-tile__action-btn" data-rm="${escapeHtml(it.id)}" aria-label="${escapeHtml(t('remove_btn', 'Remove'))}" title="${escapeHtml(t('remove_btn', 'Remove'))}">${ICONS.close()}</button>
              </span>
            </div>`).join('')}
        </div>`}
    `;

    main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/collections'));
    main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
    main.querySelector('#btn-edit-folder')?.addEventListener('click', () => openFolderEditorModal(folder, () => draw()));
    main.querySelector('#btn-del-folder')?.addEventListener('click', () => {
      const hasSubs = subFolders.length > 0;
      const msg = hasSubs
        ? tf('delete_folder_nested_msg', 'Remove "{0}"? Any subfolders will move up one level and your dhikrs will stay safe.', folder.name)
        : tf('delete_folder_msg', 'Remove "{0}"? All dhikrs inside will remain saved in the app.', folder.name);
      openModal({
        title: t('delete_folder_title', 'Delete Folder?'),
        bodyHtml: `
          <p style="margin:0 0 1rem;font-size:0.88rem">${escapeHtml(msg)}</p>
          <div class="row" style="gap:0.5rem">
            <button type="button" class="btn btn--block" data-cancel>${escapeHtml(t('cancel_btn', 'Cancel'))}</button>
            <button type="button" class="btn btn--danger btn--block" data-confirm>${escapeHtml(t('delete_btn', 'Delete'))}</button>
          </div>`,
        onMount: (panelEl, close) => {
          panelEl.querySelector('[data-cancel]')?.addEventListener('click', close);
          panelEl.querySelector('[data-confirm]')?.addEventListener('click', async () => {
            await deleteCustomFolder(folderId);
            close();
            navigate('#/collections');
          });
        },
      });
    });
    main.querySelector('#btn-sub-folder')?.addEventListener('click', () => openFolderEditorModal(null, () => draw(), folderId));
    main.querySelector('#btn-new-in-folder')?.addEventListener('click', () => openCustomDhikrEditorModal(null, folderId, () => draw()));

    main.querySelector('#btn-add-existing')?.addEventListener('click', () => {
      const existingSet = new Set(state.prefs.folderDhikrIdsMap?.[String(folderId)] || []);
      const filterPlaceholder = tf('filter_all_adhkar_hint', 'Filter all {0} adhkar…', state.dhikrs.length);
      openModal({
        title: t('add_existing_dhikr_title', 'Add Dhikrs to Folder'),
        bodyHtml: `
          <input class="input" type="search" dir="auto" id="add-existing-filter" placeholder="${escapeHtml(filterPlaceholder)}" aria-label="${escapeHtml(filterPlaceholder)}" style="margin-bottom:0.6rem" />
          <div id="add-existing-list" class="modal-scroll-list" style="max-height:48vh;overflow-y:auto">
            ${state.dhikrs.map((d) => {
              const title = localizedTitle(d, lang);
              return `<label class="settings-row" data-filter-text="${escapeHtml((title + ' ' + d.id + ' ' + (d.hisnulCategoryId || d.category)).toLowerCase())}" style="cursor:pointer">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${escapeHtml(title)}</span>
                ${renderCheckbox({ attrs: `data-add-id="${escapeHtml(d.id)}"`, checked: existingSet.has(d.id) })}
              </label>`;
            }).join('')}
          </div>
          <button type="button" class="btn btn--primary btn--block" id="btn-save-add" style="margin-top:0.8rem">${escapeHtml(t('save_btn', 'Save'))}</button>`,
        onMount: (el, close) => {
          el.querySelector('#add-existing-filter')?.addEventListener('input', (e) => {
            const q = e.target.value.trim().toLowerCase();
            el.querySelectorAll('[data-filter-text]').forEach((row) => {
              row.style.display = !q || row.dataset.filterText.includes(q) ? '' : 'none';
            });
          });
          el.querySelector('#btn-save-add')?.addEventListener('click', () => {
            el.querySelectorAll('[data-add-id]').forEach((cb) => {
              if (cb.checked) existingSet.add(cb.dataset.addId);
              else existingSet.delete(cb.dataset.addId);
            });
            updatePrefs({
              folderDhikrIdsMap: { ...(state.prefs.folderDhikrIdsMap || {}), [String(folderId)]: [...existingSet] },
            });
            showToast(t('saved_toast', 'Saved'));
            close();
            draw();
          });
        },
      });
    });

    const move = (idx, dir) => {
      const ids = items.map((x) => x.id);
      const target = idx + dir;
      if (target < 0 || target >= ids.length) return;
      [ids[idx], ids[target]] = [ids[target], ids[idx]];
      updatePrefs({
        dhikrOrderMap: { ...(state.prefs.dhikrOrderMap || {}), [`folder_${folderId}`]: ids },
      });
      draw();
    };
    main.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => move(Number(b.dataset.up), -1)));
    main.querySelectorAll('[data-dn]').forEach((b) => b.addEventListener('click', () => move(Number(b.dataset.dn), 1)));
    main.querySelectorAll('[data-rm]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.rm;
        const next = (state.prefs.folderDhikrIdsMap?.[String(folderId)] || []).filter((x) => x !== id);
        updatePrefs({
          folderDhikrIdsMap: { ...(state.prefs.folderDhikrIdsMap || {}), [String(folderId)]: next },
        });
        draw();
      })
    );
  };
  draw();
}
