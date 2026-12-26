/**
 * Accessible modal dialogs: generic shell, Benefits popup, Folder Assign picker,
 * Custom Dhikr editor, Custom Folder editor, and 1-Tap Complete picker.
 */
import { state, t, updatePrefs, saveCustomDhikr, saveCustomFolder, getItemsForCategory, showToast } from '../state/store.js';
import { localizedTitle, localizedBenefits } from '../core/i18n.js';
import { localizeSource } from '../core/sourceLocalizer.js';
import { ICONS } from './icons.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let escListener = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  if (escListener) {
    window.removeEventListener('keydown', escListener);
    escListener = null;
  }
}

export function openModal({ title, bodyHtml, onMount }) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop>
      <div class="modal-panel" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="modal-panel__head">
          <h2 class="modal-panel__title">${escapeHtml(title)}</h2>
          <button type="button" class="icon-btn" data-modal-close aria-label="${escapeHtml(t('close', 'Close'))}">${ICONS.close()}</button>
        </div>
        <div class="modal-panel__body">${bodyHtml}</div>
      </div>
    </div>`;
  root.querySelector('[data-modal-close]')?.addEventListener('click', closeModal);
  root.querySelector('[data-modal-backdrop]')?.addEventListener('click', (e) => {
    if (e.target.hasAttribute('data-modal-backdrop')) closeModal();
  });
  escListener = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  window.addEventListener('keydown', escListener);
  if (onMount) onMount(root.querySelector('.modal-panel__body'), closeModal);
}

export function openBenefitsModal(item) {
  const lang = state.prefs.selectedLanguage;
  const title = localizedTitle(item, lang);
  const benefits = localizedBenefits(item, lang) || item.benefits || '';
  const source = localizeSource(item.reference, lang);
  openModal({
    title: `${t('benefits_title', 'Benefits & Virtues')}`,
    bodyHtml: `
      <p style="font-weight:700;margin:0 0 0.5rem;color:var(--header-color)">${escapeHtml(title)}</p>
      <p style="margin:0 0 0.9rem;line-height:1.68;white-space:pre-wrap">${escapeHtml(benefits)}</p>
      <p class="dhikr-card__ref">${escapeHtml(source)}</p>
      <div style="margin-top:1.1rem">
        <button type="button" class="btn btn--primary btn--block" data-close>${escapeHtml(t('done', 'Done'))}</button>
      </div>`,
    onMount: (el, close) => el.querySelector('[data-close]')?.addEventListener('click', close),
  });
}

export function openFolderAssignModal(dhikrId) {
  if (state.customFolders.length === 0) {
    openFolderEditorModal(null, () => openFolderAssignModal(dhikrId));
    return;
  }
  const map = state.prefs.folderDhikrIdsMap || {};
  openModal({
    title: t('add_to_folder', 'Assign to Folders'),
    bodyHtml: `
      <div class="stack">
        ${state.customFolders.map((f) => {
          const checked = (map[String(f.id)] || []).includes(dhikrId);
          return `<label class="settings-row" style="cursor:pointer">
            <span>${escapeHtml(f.name)}</span>
            <input type="checkbox" data-folder-check="${f.id}" ${checked ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--accent)"/>
          </label>`;
        }).join('')}
        <button type="button" class="btn btn--primary btn--block" data-save>${escapeHtml(t('save', 'Save'))}</button>
      </div>`,
    onMount: (el, close) => {
      el.querySelector('[data-save]')?.addEventListener('click', () => {
        const next = { ...(state.prefs.folderDhikrIdsMap || {}) };
        el.querySelectorAll('[data-folder-check]').forEach((cb) => {
          const fid = cb.dataset.folderCheck;
          const set = new Set(next[fid] || []);
          if (cb.checked) set.add(dhikrId);
          else set.delete(dhikrId);
          next[fid] = [...set];
        });
        updatePrefs({ folderDhikrIdsMap: next });
        showToast(t('saved', 'Saved'));
        close();
      });
    },
  });
}

export function openFolderEditorModal(existing = null, onSaved = null, defaultParentId = null) {
  const colors = ['#28B884', '#3E95F7', '#F2A93B', '#EC6B8F', '#B06BE8', '#29BAC2', '#D4845C', '#8CA4C0'];
  const currentParent = existing ? state.prefs.folderParentMap?.[String(existing.id)] ?? '' : (defaultParentId ?? '');
  openModal({
    title: existing ? t('edit_folder', 'Edit Folder') : t('new_folder', 'New Folder'),
    bodyHtml: `
      <form class="stack" data-form>
        <label class="field">
          <span class="field__label">${escapeHtml(t('folder_name', 'Folder name'))}</span>
          <input class="input" name="name" required value="${escapeHtml(existing?.name || '')}" />
        </label>
        <label class="field">
          <span class="field__label">${escapeHtml(t('description', 'Description'))}</span>
          <input class="input" name="description" value="${escapeHtml(existing?.description || '')}" />
        </label>
        <label class="field">
          <span class="field__label">${escapeHtml(t('parent_folder', 'Parent folder (optional)'))}</span>
          <select class="select" name="parentId">
            <option value="">${escapeHtml(t('no_folder_general', 'General (No Folder)'))}</option>
            ${state.customFolders
              .filter((f) => !existing || f.id !== existing.id)
              .map((f) => `<option value="${f.id}" ${String(currentParent) === String(f.id) ? 'selected' : ''}>${escapeHtml(f.name)}</option>`)
              .join('')}
          </select>
        </label>
        <div class="field">
          <span class="field__label">${escapeHtml(t('color', 'Color'))}</span>
          <div class="row row--wrap">
            ${colors.map((c, idx) => `<label style="cursor:pointer"><input type="radio" name="colorIndex" value="${idx}" ${(existing?.colorIndex ?? 0) === idx ? 'checked' : ''} class="sr-only"/><span class="swatch-dot" style="background:${c};display:block;border-width:${(existing?.colorIndex ?? 0) === idx ? '3px' : '1px'}"></span></label>`).join('')}
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--block">${escapeHtml(t('save', 'Save'))}</button>
      </form>`,
    onMount: (el, close) => {
      el.querySelector('[data-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rec = {
          ...(existing || {}),
          name: String(fd.get('name') || '').trim(),
          description: String(fd.get('description') || '').trim(),
          iconKey: existing?.iconKey || 'folder',
          colorIndex: Number(fd.get('colorIndex') || 0),
        };
        const parentVal = fd.get('parentId');
        const id = await saveCustomFolder(rec, parentVal ? Number(parentVal) : null);
        close();
        if (onSaved) onSaved(id);
      });
    },
  });
}

export function openCustomDhikrEditorModal(existing = null, defaultFolderId = null, onSaved = null) {
  const assigned = existing ? state.prefs.customDhikrPeriods?.[existing.id] || [] : [];
  openModal({
    title: existing ? t('edit_custom_dhikr', 'Edit Custom Dhikr') : t('new_custom_dhikr', 'Add Custom Dhikr'),
    bodyHtml: `
      <form class="stack" data-form>
        <label class="field"><span class="field__label">${escapeHtml(t('title', 'Title'))}</span><input class="input" name="title" required value="${escapeHtml(existing?.title || '')}"/></label>
        <label class="field"><span class="field__label">${escapeHtml(t('arabic_text', 'Arabic text'))}</span><textarea class="textarea arabic-text" style="font-size:20px" name="arabic" dir="rtl">${escapeHtml(existing?.arabic || '')}</textarea></label>
        <label class="field"><span class="field__label">${escapeHtml(t('transliteration_label', 'Transliteration'))}</span><textarea class="textarea" name="transliteration">${escapeHtml(existing?.transliteration || '')}</textarea></label>
        <label class="field"><span class="field__label">${escapeHtml(t('translation_label', 'Translation'))}</span><textarea class="textarea" name="translation">${escapeHtml(existing?.translation || '')}</textarea></label>
        <label class="field"><span class="field__label">${escapeHtml(t('benefits_title', 'Benefits / Notes'))}</span><textarea class="textarea" name="benefits">${escapeHtml(existing?.benefits || '')}</textarea></label>
        <div class="grid-2">
          <label class="field"><span class="field__label">${escapeHtml(t('reference', 'Source / Reference'))}</span><input class="input" name="reference" value="${escapeHtml(existing?.reference || '')}"/></label>
          <label class="field"><span class="field__label">${escapeHtml(t('target_count', 'Target count'))}</span><input class="input" type="number" min="1" max="1000" name="targetCount" value="${existing?.targetCount || 1}"/></label>
        </div>
        <label class="field">
          <span class="field__label">${escapeHtml(t('field_folder', 'Folder'))}</span>
          <select class="select" name="folderId">
            <option value="">${escapeHtml(t('no_folder_general', 'General (No Folder)'))}</option>
            ${state.customFolders.map((f) => `<option value="${f.id}" ${String(existing?.folderId ?? defaultFolderId ?? '') === String(f.id) ? 'selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
          </select>
        </label>
        <div class="field">
          <span class="field__label">${escapeHtml(t('assign_to_periods', 'Include in daily sessions'))}</span>
          <div class="row row--wrap">
            ${['morning', 'evening', 'bedtime'].map((p) => `<label class="chip" style="cursor:pointer"><input type="checkbox" name="periods" value="${p}" ${assigned.includes(p) ? 'checked' : ''}/> ${escapeHtml(p[0].toUpperCase() + p.slice(1))}</label>`).join('')}
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--block">${escapeHtml(t('save', 'Save'))}</button>
      </form>`,
    onMount: (el, close) => {
      el.querySelector('[data-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const periods = fd.getAll('periods').map(String);
        const fullId = await saveCustomDhikr({
          rawId: existing?.rawId ?? null,
          createdAt: existing?.createdAt,
          title: String(fd.get('title') || '').trim(),
          arabic: String(fd.get('arabic') || '').trim(),
          transliteration: String(fd.get('transliteration') || '').trim(),
          translation: String(fd.get('translation') || '').trim(),
          benefits: String(fd.get('benefits') || '').trim(),
          reference: String(fd.get('reference') || '').trim(),
          targetCount: Number(fd.get('targetCount') || 1),
          folderId: fd.get('folderId') ? Number(fd.get('folderId')) : null,
        }, periods);
        close();
        if (onSaved) onSaved(fullId);
      });
    },
  });
}

export function openOneTapDialog(initialCategory = 'morning', onSaved = null) {
  const lang = state.prefs.selectedLanguage;
  const categories = [
    { id: 'morning', label: t('morning_short', 'Morning') },
    { id: 'evening', label: t('evening_short', 'Evening') },
    { id: 'bedtime', label: t('bedtime_short', 'Before bed') },
    { id: 'after_salah', label: t('after_salah_short', 'After salah') },
    { id: 'custom', label: t('custom_tab', 'Custom') },
  ];
  let currentCat = categories.some((c) => c.id === initialCategory) ? initialCategory : 'morning';
  const selected = new Set(state.prefs.oneTapCompleteDhikrIds || []);

  const renderBody = (el, close) => {
    const items = getItemsForCategory(currentCat, { prayer: state.activePrayer, includeDisabled: true });
    el.innerHTML = `
      <p style="margin:0 0 0.7rem;font-size:0.86rem;color:var(--text-secondary)">
        ${escapeHtml(t('one_tap_desc', 'Selected dhikr show a single "Tap to Complete" button — ideal if you prefer counting on your fingers.'))}
      </p>
      <div class="tab-strip" style="margin-bottom:0.65rem" role="tablist">
        ${categories.map((c) => `
          <button type="button" class="tab-btn ${c.id === currentCat ? 'is-active' : ''}" data-onetap-cat="${c.id}" role="tab" aria-selected="${c.id === currentCat}">
            ${escapeHtml(c.label)}
          </button>`).join('')}
      </div>
      <div class="row" style="margin-bottom:0.6rem">
        <button type="button" class="btn btn--sm" data-all>${escapeHtml(t('select_all', 'Select All'))}</button>
        <button type="button" class="btn btn--sm" data-none>${escapeHtml(t('clear_all', 'Clear'))}</button>
      </div>
      <div style="max-height:42vh;overflow-y:auto">
        ${items.length === 0
          ? `<div class="empty-state" style="padding:1.25rem">No items in this category.</div>`
          : items.map((it) => `
            <label class="settings-row" style="cursor:pointer">
              <span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${escapeHtml(localizedTitle(it, lang))}</span>
              <input type="checkbox" data-id="${escapeHtml(it.id)}" ${selected.has(it.id) ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--accent)"/>
            </label>`).join('')}
      </div>
      <div style="margin-top:0.9rem">
        <button type="button" class="btn btn--primary btn--block" data-save>${escapeHtml(t('save', 'Save'))}</button>
      </div>`;

    el.querySelectorAll('[data-onetap-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        el.querySelectorAll('[data-id]').forEach((cb) => {
          if (cb.checked) selected.add(cb.dataset.id);
          else selected.delete(cb.dataset.id);
        });
        currentCat = btn.dataset.onetapCat;
        renderBody(el, close);
      });
    });
    el.querySelector('[data-all]')?.addEventListener('click', () => {
      el.querySelectorAll('[data-id]').forEach((cb) => {
        cb.checked = true;
        selected.add(cb.dataset.id);
      });
    });
    el.querySelector('[data-none]')?.addEventListener('click', () => {
      el.querySelectorAll('[data-id]').forEach((cb) => {
        cb.checked = false;
        selected.delete(cb.dataset.id);
      });
    });
    el.querySelector('[data-save]')?.addEventListener('click', () => {
      el.querySelectorAll('[data-id]').forEach((cb) => {
        if (cb.checked) selected.add(cb.dataset.id);
        else selected.delete(cb.dataset.id);
      });
      updatePrefs({ oneTapCompleteDhikrIds: [...selected] });
      showToast(t('saved', 'Saved'));
      close();
      if (onSaved) onSaved();
    });
  };

  openModal({
    title: t('one_tap_title', '1-Tap Complete Mode'),
    bodyHtml: '<div></div>',
    onMount: (el, close) => renderBody(el, close),
  });
}
