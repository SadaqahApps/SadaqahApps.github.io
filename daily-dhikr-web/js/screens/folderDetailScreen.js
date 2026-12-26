/**
 * FolderDetailScreen — nested subfolders, assigned built-in & custom dhikrs,
 * add existing dhikr, create subfolder, reorder items, edit/delete folder.
 */
import { state, getItemsForCategory, deleteCustomFolder, updatePrefs } from '../state/store.js';
import { childFoldersOf } from '../core/folderHierarchy.js';
import { localizedTitle } from '../core/i18n.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml, openFolderEditorModal, openCustomDhikrEditorModal, openModal } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderFolderDetailScreen(main, route) {
  main.className = 'app-main app-main--narrow screen--collections';
  const folderId = Number(route.folderId);
  const lang = state.prefs.selectedLanguage;

  const draw = () => {
    const folder = state.customFolders.find((f) => f.id === folderId);
    if (!folder) {
      main.innerHTML = `<div class="glass-card empty-state"><p>Folder not found.</p><button class="btn" id="go-col">Back to Collections</button></div>`;
      main.querySelector('#go-col')?.addEventListener('click', () => navigate('#/collections'));
      return;
    }

    const subFolders = childFoldersOf(state.customFolders, state.prefs.folderParentMap || {}, folderId);
    const items = getItemsForCategory('custom', { folderId });

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="Back">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(folder.name)}</h1>
          <p class="top-bar__subtitle">${escapeHtml(folder.description || `${items.length} items`)}</p>
        </div>
        <div class="top-bar__actions">
          <button type="button" class="icon-btn" id="btn-edit-folder" aria-label="Edit folder">${ICONS.edit()}</button>
          <button type="button" class="icon-btn" id="btn-del-folder" aria-label="Delete folder">${ICONS.trash()}</button>
        </div>
      </header>

      <div class="row row--wrap" style="gap:0.45rem;margin-bottom:0.9rem">
        ${items.length > 0 ? `<button type="button" class="btn btn--compact btn--primary" data-nav="#/reader/custom?folder=${folderId}">Open Reader</button>` : ''}
        <button type="button" class="btn btn--compact" id="btn-sub-folder">${ICONS.folderPlus()}<span>Subfolder</span></button>
        <button type="button" class="btn btn--compact" id="btn-add-existing">${ICONS.plus()}<span>Add Existing</span></button>
        <button type="button" class="btn btn--compact" id="btn-new-in-folder">${ICONS.plus()}<span>Custom Dhikr</span></button>
      </div>

      ${subFolders.length > 0 ? `
        <p class="section-label">Subfolders (${subFolders.length})</p>
        <div class="stack" style="gap:0.5rem;margin-bottom:1rem">
          ${subFolders.map((sf) => `
            <div class="glass-card nav-tile">
              <button type="button" class="nav-tile__main" data-nav="#/folder/${sf.id}">
                <span class="nav-tile__icon" style="background:var(--accent-soft);color:var(--accent)">${ICONS.folder()}</span>
                <span class="nav-tile__text">
                  <div class="nav-tile__title">${escapeHtml(sf.name)}</div>
                </span>
              </button>
              <span class="nav-tile__chev">${ICONS.chevronRight()}</span>
            </div>`).join('')}
        </div>` : ''}

      <p class="section-label">Items (${items.length})</p>
      ${items.length === 0 ? `<div class="glass-card empty-state" style="padding:1.25rem 1rem">No dhikrs in this folder yet.</div>` : `
        <div class="stack" style="gap:0.5rem">
          ${items.map((it, idx) => `
            <div class="glass-card nav-tile">
              <button type="button" class="nav-tile__main" data-nav="#/reader/custom?folder=${folderId}&dhikr=${encodeURIComponent(it.id)}">
                <span class="nav-tile__text">
                  <div class="nav-tile__title">${escapeHtml(localizedTitle(it, lang))}</div>
                </span>
              </button>
              <span class="nav-tile__actions">
                <button type="button" class="nav-tile__action-btn" data-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Move up">${ICONS.arrowUp()}</button>
                <button type="button" class="nav-tile__action-btn" data-dn="${idx}" ${idx === items.length - 1 ? 'disabled' : ''} aria-label="Move down">${ICONS.arrowDown()}</button>
                <button type="button" class="nav-tile__action-btn" data-rm="${escapeHtml(it.id)}" aria-label="Remove">${ICONS.close()}</button>
              </span>
            </div>`).join('')}
        </div>`}
    `;

    main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/collections'));
    main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
    main.querySelector('#btn-edit-folder')?.addEventListener('click', () => openFolderEditorModal(folder, () => draw()));
    main.querySelector('#btn-del-folder')?.addEventListener('click', async () => {
      await deleteCustomFolder(folderId);
      navigate('#/collections');
    });
    main.querySelector('#btn-sub-folder')?.addEventListener('click', () => openFolderEditorModal(null, () => draw(), folderId));
    main.querySelector('#btn-new-in-folder')?.addEventListener('click', () => openCustomDhikrEditorModal(null, folderId, () => draw()));

    main.querySelector('#btn-add-existing')?.addEventListener('click', () => {
      const existingSet = new Set(state.prefs.folderDhikrIdsMap?.[String(folderId)] || []);
      openModal({
        title: 'Add Existing Dhikr',
        bodyHtml: `
          <input class="input" type="search" id="add-existing-filter" placeholder="Filter all ${state.dhikrs.length} adhkar…" style="margin-bottom:0.6rem" />
          <div id="add-existing-list" style="max-height:48vh;overflow-y:auto">
            ${state.dhikrs.map((d) => {
              const title = localizedTitle(d, lang);
              return `<label class="settings-row" data-filter-text="${escapeHtml((title + ' ' + d.id + ' ' + (d.hisnulCategoryId || d.category)).toLowerCase())}" style="cursor:pointer">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${escapeHtml(title)}</span>
                <input type="checkbox" data-add-id="${escapeHtml(d.id)}" ${existingSet.has(d.id) ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)"/>
              </label>`;
            }).join('')}
          </div>
          <button type="button" class="btn btn--primary btn--block" id="btn-save-add" style="margin-top:0.8rem">Save</button>`,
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
