/**
 * CollectionsScreen — root custom folders + unfiled custom adhkar + create folder/dhikr actions.
 */
import { state, t, deleteCustomDhikr, deleteCustomFolder } from '../state/store.js';
import { childFoldersOf } from '../core/folderHierarchy.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml, openFolderEditorModal, openCustomDhikrEditorModal } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

const FOLDER_COLORS = ['#28B884', '#3E95F7', '#F2A93B', '#EC6B8F', '#B06BE8', '#29BAC2', '#D4845C', '#8CA4C0'];

export function renderCollectionsScreen(main) {
  main.className = 'app-main app-main--narrow screen--collections';

  const draw = () => {
    const roots = childFoldersOf(state.customFolders, state.prefs.folderParentMap || {}, null);
    const unfiled = state.customDhikrs.filter((c) => !c.folderId);

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="Back">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('collections', 'Collections'))}</h1>
          <p class="top-bar__subtitle">${state.customFolders.length} folders · ${state.customDhikrs.length} custom</p>
        </div>
      </header>

      <div class="collections-actions">
        <button type="button" class="btn btn--primary btn--compact" id="btn-new-folder">${ICONS.folderPlus()}<span>New Folder</span></button>
        <button type="button" class="btn btn--compact" id="btn-new-dhikr">${ICONS.plus()}<span>Custom Dhikr</span></button>
      </div>

      ${roots.length > 0 ? `
        <p class="section-label">Folders (${roots.length})</p>
        <div class="stack" style="gap:0.5rem;margin-bottom:1.1rem">
          ${roots.map((f) => {
            const color = FOLDER_COLORS[f.colorIndex % FOLDER_COLORS.length] || '#28B884';
            const assignedCount = (state.prefs.folderDhikrIdsMap?.[String(f.id)] || []).length +
              state.customDhikrs.filter((c) => Number(c.folderId) === f.id).length;
            return `
              <div class="glass-card nav-tile">
                <button type="button" class="nav-tile__main" data-nav="#/folder/${f.id}">
                  <span class="nav-tile__icon" style="background:${color}24;color:${color};border:1px solid ${color}45">${ICONS.folder()}</span>
                  <span class="nav-tile__text">
                    <div class="nav-tile__title">${escapeHtml(f.name)}</div>
                    <div class="nav-tile__sub">${escapeHtml(f.description || `${assignedCount} ${assignedCount === 1 ? 'item' : 'items'}`)}</div>
                  </span>
                </button>
                <span class="nav-tile__actions">
                  <button type="button" class="nav-tile__action-btn" data-edit-folder="${f.id}" aria-label="Edit folder">${ICONS.edit()}</button>
                  <button type="button" class="nav-tile__action-btn" data-del-folder="${f.id}" aria-label="Delete folder">${ICONS.trash()}</button>
                  <button type="button" class="nav-tile__action-btn nav-tile__chev" data-nav="#/folder/${f.id}" aria-label="Open folder">${ICONS.chevronRight()}</button>
                </span>
              </div>`;
          }).join('')}
        </div>` : ''}

      <p class="section-label">Custom Dhikr (${unfiled.length})</p>
      ${unfiled.length === 0 ? `
        <div class="glass-card empty-state" style="padding:1.25rem 1rem">
          <p style="margin:0;font-size:0.86rem">Create your own personal duas or organise built-in adhkar into folders.</p>
        </div>` : `
        <div class="stack" style="gap:0.5rem">
          ${unfiled.map((c) => `
            <div class="glass-card nav-tile">
              <button type="button" class="nav-tile__main" data-nav="#/reader/custom?dhikr=${encodeURIComponent(c.id)}">
                <span class="nav-tile__text">
                  <div class="nav-tile__title">${escapeHtml(c.title)}</div>
                  <div class="nav-tile__sub">Target ${c.targetCount}×</div>
                </span>
              </button>
              <span class="nav-tile__actions">
                <button type="button" class="nav-tile__action-btn" data-edit="${c.id}" aria-label="Edit">${ICONS.edit()}</button>
                <button type="button" class="nav-tile__action-btn" data-del="${c.rawId}" aria-label="Delete">${ICONS.trash()}</button>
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
      el.addEventListener('click', async () => {
        await deleteCustomFolder(Number(el.dataset.delFolder));
        draw();
      })
    );
    main.querySelectorAll('[data-edit]').forEach((el) =>
      el.addEventListener('click', () => {
        const it = state.dhikrsById.get(el.dataset.edit);
        if (it) openCustomDhikrEditorModal(it, null, () => draw());
      })
    );
    main.querySelectorAll('[data-del]').forEach((el) =>
      el.addEventListener('click', async () => {
        await deleteCustomDhikr(Number(el.dataset.del));
        draw();
      })
    );
  };
  draw();
}
