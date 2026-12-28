/**
 * CollectionsScreen — root custom folders + unfiled custom adhkar + create folder/dhikr actions.
 */
import { state, t, tf, deleteCustomDhikr, deleteCustomFolder, showToast } from '../state/store.js';
import { childFoldersOf } from '../core/folderHierarchy.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml, openFolderEditorModal, openCustomDhikrEditorModal, openModal } from '../components/modals.js';
import { ICONS, renderFolderIcon } from '../components/icons.js';

const FOLDER_COLORS = ['#28B884', '#3E95F7', '#F2A93B', '#EC6B8F', '#B06BE8', '#29BAC2', '#D4845C', '#8CA4C0'];

export function renderCollectionsScreen(main) {
  main.className = 'app-main app-main--narrow screen--collections';

  const draw = () => {
    const roots = childFoldersOf(state.customFolders, state.prefs.folderParentMap || {}, null);
    const unfiled = state.customDhikrs.filter((c) => !c.folderId);

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('collections_screen_title', 'Custom & Collections'))}</h1>
          <p class="top-bar__subtitle">${escapeHtml(tf('collections_subtitle_fmt', '{0} folders · {1} custom', state.customFolders.length, state.customDhikrs.length))}</p>
        </div>
      </header>

      <div class="collections-actions">
        <button type="button" class="btn btn--primary btn--compact" id="btn-new-folder">${ICONS.folderPlus()}<span>${escapeHtml(t('new_folder', 'New Folder'))}</span></button>
        <button type="button" class="btn btn--compact" id="btn-new-dhikr">${ICONS.plus()}<span>${escapeHtml(t('custom_dhikr_title', 'Custom Dhikr'))}</span></button>
      </div>

      ${roots.length > 0 ? `
        <p class="section-label">${escapeHtml(tf('folders_header_fmt', 'Collection Folders ({0})', roots.length))}</p>
        <div class="stack" style="gap:0.5rem;margin-bottom:1.1rem">
          ${roots.map((f) => {
            const color = FOLDER_COLORS[f.colorIndex % FOLDER_COLORS.length] || '#28B884';
            const assignedCount = (state.prefs.folderDhikrIdsMap?.[String(f.id)] || []).length +
              state.customDhikrs.filter((c) => Number(c.folderId) === f.id).length;
            const countText = assignedCount === 1
              ? tf('item_count_one_fmt', '{0} item', assignedCount)
              : tf('items_count_fmt', '{0} items', assignedCount);
            return `
              <div class="glass-card nav-tile">
                <button type="button" class="nav-tile__main" data-nav="#/folder/${f.id}">
                  <span class="nav-tile__icon" style="background:${color}24;color:${color};border:1px solid ${color}45">${renderFolderIcon(f.iconKey)}</span>
                  <span class="nav-tile__text">
                    <div class="nav-tile__title">${escapeHtml(f.name)}</div>
                    <div class="nav-tile__sub">${escapeHtml(f.description || countText)}</div>
                  </span>
                </button>
                <span class="nav-tile__actions">
                  <button type="button" class="nav-tile__action-btn" data-edit-folder="${f.id}" aria-label="${escapeHtml(t('edit_folder_action', 'Edit folder'))}" title="${escapeHtml(t('edit_folder_action', 'Edit folder'))}">${ICONS.edit()}</button>
                  <button type="button" class="nav-tile__action-btn" data-del-folder="${f.id}" aria-label="${escapeHtml(t('delete_folder_action', 'Delete folder'))}" title="${escapeHtml(t('delete_folder_action', 'Delete folder'))}">${ICONS.trash()}</button>
                  <button type="button" class="nav-tile__action-btn nav-tile__chev" data-nav="#/folder/${f.id}" aria-label="${escapeHtml(t('open_folder_action', 'Open folder'))}" title="${escapeHtml(t('open_folder_action', 'Open folder'))}">${ICONS.chevronRight()}</button>
                </span>
              </div>`;
          }).join('')}
        </div>` : ''}

      <p class="section-label">${escapeHtml(tf('custom_dhikr_header_fmt', 'Custom Dhikr ({0})', unfiled.length))}</p>
      ${unfiled.length === 0 ? `
        <div class="glass-card empty-state" style="padding:1.25rem 1rem">
          <p style="margin:0;font-size:0.86rem">${escapeHtml(t('collections_empty_prompt', 'Create your own personal duas or organise built-in adhkar into folders.'))}</p>
        </div>` : `
        <div class="stack" style="gap:0.5rem">
          ${unfiled.map((c) => `
            <div class="glass-card nav-tile">
              <button type="button" class="nav-tile__main" data-nav="#/reader/custom?dhikr=${encodeURIComponent(c.id)}">
                <span class="nav-tile__text">
                  <div class="nav-tile__title">${escapeHtml(c.title)}</div>
                  <div class="nav-tile__sub">${escapeHtml(tf('target_count_fmt', 'Target {0}×', c.targetCount))}</div>
                </span>
              </button>
              <span class="nav-tile__actions">
                <button type="button" class="nav-tile__action-btn" data-edit="${c.id}" aria-label="${escapeHtml(t('edit_btn', 'Edit'))}" title="${escapeHtml(t('edit_btn', 'Edit'))}">${ICONS.edit()}</button>
                <button type="button" class="nav-tile__action-btn" data-del="${c.rawId}" aria-label="${escapeHtml(t('delete_btn', 'Delete'))}" title="${escapeHtml(t('delete_btn', 'Delete'))}">${ICONS.trash()}</button>
              </span>
            </div>`).join('')}
        </div>`}
    `;

    main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
    main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
    main.querySelector('#btn-new-folder')?.addEventListener('click', () => openFolderEditorModal(null, () => draw()));
    main.querySelector('#btn-new-dhikr')?.addEventListener('click', () => openCustomDhikrEditorModal(null, null, () => draw()));
    main.querySelectorAll('[data-edit-folder]').forEach((el) =>
      el.addEventListener('click', () => {
        const folder = state.customFolders.find((x) => x.id === Number(el.dataset.editFolder));
        if (folder) openFolderEditorModal(folder, () => draw());
      })
    );
    main.querySelectorAll('[data-del-folder]').forEach((el) =>
      el.addEventListener('click', () => {
        const folderId = Number(el.dataset.delFolder);
        const folder = state.customFolders.find((x) => x.id === folderId);
        if (!folder) return;
        const hasSubs = childFoldersOf(state.customFolders, state.prefs.folderParentMap || {}, folderId).length > 0;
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
              draw();
            });
          },
        });
      })
    );
    main.querySelectorAll('[data-edit]').forEach((el) =>
      el.addEventListener('click', () => {
        const it = state.dhikrsById.get(el.dataset.edit);
        if (it) openCustomDhikrEditorModal(it, null, () => draw());
      })
    );
    main.querySelectorAll('[data-del]').forEach((el) =>
      el.addEventListener('click', () => {
        const rawId = Number(el.dataset.del);
        const it = state.customDhikrs.find((c) => Number(c.rawId) === rawId);
        if (!it) return;
        openModal({
          title: t('delete_custom_dhikr_title', 'Delete Custom Dhikr?'),
          bodyHtml: `
            <p style="margin:0 0 1rem;font-size:0.88rem">${escapeHtml(tf('delete_custom_dhikr_confirm', 'Remove {0} permanently?', it.title))}</p>
            <div class="row" style="gap:0.5rem">
              <button type="button" class="btn btn--block" data-cancel>${escapeHtml(t('cancel_btn', 'Cancel'))}</button>
              <button type="button" class="btn btn--danger btn--block" data-confirm>${escapeHtml(t('delete_btn', 'Delete'))}</button>
            </div>`,
          onMount: (panelEl, close) => {
            panelEl.querySelector('[data-cancel]')?.addEventListener('click', close);
            panelEl.querySelector('[data-confirm]')?.addEventListener('click', async () => {
              await deleteCustomDhikr(rawId);
              close();
              showToast(t('msg_custom_deleted', 'Custom dhikr deleted'));
              draw();
            });
          },
        });
      })
    );
  };
  draw();
}
