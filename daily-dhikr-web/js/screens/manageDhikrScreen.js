/**
 * ManageDhikrScreen — faithfully aligned with Android's ManageDhikrScreen.kt:
 * - 5 icon tabs: Morning, Evening, Before bed, After salah, Custom
 * - After-Salah prayer sub-menu (Fajr, Dhuhr, Asr, Maghrib, Isha)
 * - Reset Order icon button in top bar
 * - Top 1-Tap Complete configuration card + Drag-to-reorder hint banner
 * - Clean Manage cards: index badge, drag handle (pointer + ArrowUp/ArrowDown keyboard),
 *   title, Arabic preview, repetition/source metadata, and enable/disable switch
 * - Inline Morning Tahlil (10× / 100×) selector ONLY on its specific row
 * - Edit & Delete buttons for custom dhikrs + Add Custom Dhikr on Custom tab
 */
import {
  state, t, tf, getItemsForCategory, getOrderKey, isDisabled, isOneTap,
  updatePrefs, deleteCustomDhikr, showToast,
} from '../state/store.js';
import { localizedTitle } from '../core/i18n.js';
import { localizeSource } from '../core/sourceLocalizer.js';
import { goBack } from '../router.js';
import {
  escapeHtml, openOneTapDialog, openCustomDhikrEditorModal, openModal,
} from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderManageDhikrScreen(main, route) {
  main.className = 'app-main app-main--narrow screen--manage';
  const lang = state.prefs.selectedLanguage;
  let activeCat = route.category || 'morning';
  let activePrayer = route.prayer || state.activePrayer || 'dhuhr';

  const tabs = [
    { id: 'morning', label: t('cat_morning', 'Morning'), icon: ICONS.sun() },
    { id: 'evening', label: t('cat_evening', 'Evening'), icon: ICONS.moon() },
    { id: 'bedtime', label: t('cat_bedtime', 'Bedtime'), icon: ICONS.sparkles() },
    { id: 'after_salah', label: t('cat_after_salah', 'After salah'), icon: ICONS.hands() },
    { id: 'custom', label: t('cat_custom', 'Custom'), icon: ICONS.heart() },
  ];

  const draw = () => {
    const orderKey = getOrderKey(activeCat, activeCat === 'after_salah' ? activePrayer : null);
    const items = getItemsForCategory(activeCat, {
      prayer: activeCat === 'after_salah' ? activePrayer : null,
      includeDisabled: true,
    });
    const tahlilTarget = Number(state.prefs.morningTahlilTargetCount) === 100 ? 100 : 10;
    const oneTapInCatCount = items.filter((it) => isOneTap(it.id)).length;
    const resetOrderLabel = t('reset_order', 'Reset Order');

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('manage_daily_title', 'Manage Daily Dhikr Lists'))}</h1>
          <p class="top-bar__subtitle">${escapeHtml(t('manage_dhikr_subtitle', 'Reorder, hide, or customize your daily dhikr'))}</p>
        </div>
        <button type="button" class="icon-btn" id="btn-reset-order" title="${escapeHtml(resetOrderLabel)}" aria-label="${escapeHtml(resetOrderLabel)}">${ICONS.reset()}</button>
      </header>

      <div class="tab-strip" style="margin-bottom:0.65rem" role="tablist">
        ${tabs.map((tab) => `
          <button type="button" class="tab-btn manage-tab-btn ${tab.id === activeCat ? 'is-active' : ''}" data-cat="${tab.id}" role="tab" aria-selected="${tab.id === activeCat}">
            ${tab.icon}
            <span>${escapeHtml(tab.label)}</span>
          </button>`).join('')}
      </div>

      ${activeCat === 'after_salah' ? `
        <div class="tab-strip" style="margin-bottom:0.65rem" role="tablist">
          ${(state.afterSalahStructure.prayers || []).map((p) => `
            <button type="button" class="tab-btn ${p.id === activePrayer ? 'is-active' : ''}" data-prayer="${p.id}" role="tab" aria-selected="${p.id === activePrayer}">
              ${escapeHtml(t(p.titleKey, p.defaultTitle))}
            </button>`).join('')}
        </div>` : ''}

      <div class="stack" style="gap:0.55rem;margin-bottom:0.75rem">
        <button type="button" class="glass-card glass-card--interactive manage-top-card" id="btn-one-tap">
          <span class="manage-top-card__icon">${ICONS.doneAll()}</span>
          <span style="flex:1;min-width:0">
            <div class="settings-menu-card__title">${escapeHtml(t('one_tap_dialog_title', '1-Tap Complete'))}</div>
            <div class="settings-menu-card__sub">${escapeHtml(oneTapInCatCount > 0 ? tf('one_tap_in_list_fmt', '{0} on in this list', oneTapInCatCount) : t('one_tap_configure_sub', 'Configure 1-tap complete items'))}</div>
          </span>
          <span class="menu-row__chev">${ICONS.chevronRight()}</span>
        </button>

        <div class="glass-card manage-hint-banner">
          ${ICONS.drag()}
          <span style="flex:1">${escapeHtml(t('manage_drag_hint', 'Drag the handle on any card to reorder your list'))}</span>
          ${activeCat === 'custom' ? `
            <button type="button" class="btn btn--sm btn--primary" id="btn-add-custom">${ICONS.plus()}<span>${escapeHtml(t('add_custom_short', 'Add Custom'))}</span></button>` : ''}
        </div>
      </div>

      ${items.length === 0 ? `
        <div class="glass-card empty-state">
          <p style="margin:0 0 0.75rem">${escapeHtml(activeCat === 'custom' ? t('no_custom_dhikr_yet', 'No custom dhikr yet.') : t('no_items_in_list', 'No items in this list.'))}</p>
          ${activeCat === 'custom' ? `<button type="button" class="btn btn--primary" id="btn-add-custom-empty">${ICONS.plus()}<span>${escapeHtml(t('add_custom_dhikr', 'Add Custom Dhikr'))}</span></button>` : ''}
        </div>` : `
        <div class="stack" style="gap:0.6rem" id="manage-list">
          ${items.map((it, idx) => {
            const disabled = isDisabled(it.id);
            const isTahlil = activeCat === 'morning' && it.id === 'm_la_ilaha_10';
            const displayCount = isTahlil ? tahlilTarget : (it.targetCount || 1);
            const source = localizeSource(it.reference, lang);
            const arabicPreview = String(it.arabic || '').replace(/\s+/g, ' ').trim();
            const itemTitle = localizedTitle(it, lang);
            const customTag = t('custom_badge', 'Custom');
            const metaText = disabled
              ? t('hidden_label', 'Hidden')
              : `${t('recite_prefix', 'Recite')} ${displayCount}×${source ? ` · ${source}` : ''}${it.isCustom ? ` · ${customTag}` : ''}`;
            return `
              <div class="glass-card manage-card ${disabled ? 'is-hidden' : ''}" data-manage-row="${idx}" data-id="${escapeHtml(it.id)}">
                <div class="manage-card__top">
                  <div class="manage-card__rail">
                    <span class="manage-card__index" aria-hidden="true">${idx + 1}</span>
                    <button
                      type="button"
                      class="manage-drag-handle"
                      style="background:none;border:0;padding:0"
                      data-drag-handle="${idx}"
                      title="${escapeHtml(t('drag_reorder_tooltip', 'Drag to reorder (or use Up/Down arrow keys)'))}"
                      aria-label="${escapeHtml(tf('reorder_item_aria', 'Reorder {0}, position {1} of {2}', itemTitle, idx + 1, items.length))}"
                    >${ICONS.drag()}</button>
                  </div>

                  <div class="manage-card__body">
                    <div class="manage-card__title">${escapeHtml(itemTitle)}</div>
                    ${arabicPreview ? `<div class="manage-card__arabic" dir="rtl">${escapeHtml(arabicPreview)}</div>` : ''}
                    <div class="manage-card__meta">${escapeHtml(metaText)}</div>
                  </div>

                  <div class="manage-card__actions">
                    ${it.isCustom ? `
                      <button type="button" class="icon-btn" style="width:34px;height:34px" data-edit-custom="${escapeHtml(it.id)}" aria-label="${escapeHtml(t('edit_btn', 'Edit'))}" title="${escapeHtml(t('edit_btn', 'Edit'))}">${ICONS.edit()}</button>
                      <button type="button" class="icon-btn" style="width:34px;height:34px;color:var(--danger)" data-delete-custom="${escapeHtml(it.id)}" aria-label="${escapeHtml(t('delete_btn', 'Delete'))}" title="${escapeHtml(t('delete_btn', 'Delete'))}">${ICONS.trash()}</button>` : ''}
                    <label class="switch" title="${escapeHtml(disabled ? t('show_dhikr', 'Show dhikr') : t('hide_dhikr', 'Hide dhikr'))}">
                      <input type="checkbox" data-toggle-show="${escapeHtml(it.id)}" ${!disabled ? 'checked' : ''} aria-label="${escapeHtml(tf('include_item_aria', 'Include {0}', itemTitle))}" />
                      <span class="switch__track"></span>
                    </label>
                  </div>
                </div>

                ${isTahlil ? `
                  <div class="manage-tahlil-row">
                    <span>${escapeHtml(t('tahlil_count_switch_label', 'Daily target:'))}</span>
                    <button type="button" class="manage-pill ${tahlilTarget === 10 ? 'is-active' : ''}" data-tahlil="10">10×</button>
                    <button type="button" class="manage-pill ${tahlilTarget === 100 ? 'is-active' : ''}" data-tahlil="100">100×</button>
                  </div>` : ''}
              </div>`;
          }).join('')}
        </div>`}
    `;

    main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
    main.querySelectorAll('[data-cat]').forEach((b) =>
      b.addEventListener('click', () => { activeCat = b.dataset.cat; draw(); })
    );
    main.querySelectorAll('[data-prayer]').forEach((b) =>
      b.addEventListener('click', () => { activePrayer = b.dataset.prayer; draw(); })
    );
    main.querySelectorAll('[data-tahlil]').forEach((b) =>
      b.addEventListener('click', () => {
        updatePrefs({ morningTahlilTargetCount: Number(b.dataset.tahlil) });
        showToast(tf('morning_tahlil_set_fmt', 'Morning Tahlil set to {0}×', b.dataset.tahlil));
        draw();
      })
    );
    main.querySelector('#btn-one-tap')?.addEventListener('click', () => openOneTapDialog(activeCat, draw));
    main.querySelector('#btn-add-custom')?.addEventListener('click', () => openCustomDhikrEditorModal(null, null, () => draw()));
    main.querySelector('#btn-add-custom-empty')?.addEventListener('click', () => openCustomDhikrEditorModal(null, null, () => draw()));

    main.querySelector('#btn-reset-order')?.addEventListener('click', () => {
      const next = { ...(state.prefs.dhikrOrderMap || {}) };
      delete next[orderKey];
      updatePrefs({ dhikrOrderMap: next });
      showToast(t('default_order_restored', 'Default order restored'));
      draw();
    });

    const move = (idx, dir) => {
      const ids = items.map((x) => x.id);
      const target = idx + dir;
      if (target < 0 || target >= ids.length) return;
      [ids[idx], ids[target]] = [ids[target], ids[idx]];
      updatePrefs({ dhikrOrderMap: { ...(state.prefs.dhikrOrderMap || {}), [orderKey]: ids } });
      draw();
      const refocused = main.querySelector(`[data-drag-handle="${target}"]`);
      if (refocused) refocused.focus();
    };

    main.querySelectorAll('[data-toggle-show]').forEach((cb) =>
      cb.addEventListener('change', () => {
        const set = new Set(state.prefs.disabledDhikrIds || []);
        if (cb.checked) set.delete(cb.dataset.toggleShow);
        else set.add(cb.dataset.toggleShow);
        updatePrefs({ disabledDhikrIds: [...set] });
        draw();
      })
    );

    main.querySelectorAll('[data-edit-custom]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const it = state.dhikrsById.get(btn.dataset.editCustom);
        if (it) openCustomDhikrEditorModal(it, it.folderId, () => draw());
      })
    );

    main.querySelectorAll('[data-delete-custom]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const it = state.dhikrsById.get(btn.dataset.deleteCustom);
        if (!it) return;
        openModal({
          title: t('delete_custom_dhikr_title', 'Delete Custom Dhikr?'),
          bodyHtml: `
            <p style="margin:0 0 1rem;font-size:0.88rem">${escapeHtml(tf('delete_custom_dhikr_confirm', 'Remove {0} permanently?', it.title))}</p>
            <div class="row" style="gap:0.5rem">
              <button type="button" class="btn btn--block" data-cancel>${escapeHtml(t('cancel_btn', 'Cancel'))}</button>
              <button type="button" class="btn btn--danger btn--block" data-confirm>${escapeHtml(t('delete_btn', 'Delete'))}</button>
            </div>`,
          onMount: (el, close) => {
            el.querySelector('[data-cancel]')?.addEventListener('click', close);
            el.querySelector('[data-confirm]')?.addEventListener('click', async () => {
              await deleteCustomDhikr(it.rawId ?? it.id);
              close();
              showToast(t('msg_custom_deleted', 'Custom dhikr deleted'));
              draw();
            });
          },
        });
      })
    );

    // Pointer-based drag & keyboard ArrowUp/ArrowDown reordering on drag handles
    const listEl = main.querySelector('#manage-list');
    if (listEl) {
      let draggingIdx = null;
      let draggingEl = null;

      const onPointerMove = (e) => {
        if (draggingIdx == null) return;
        const rows = [...listEl.querySelectorAll('[data-manage-row]')];
        for (const row of rows) {
          const rIdx = Number(row.dataset.manageRow);
          if (rIdx === draggingIdx) continue;
          const rect = row.getBoundingClientRect();
          const mid = rect.top + rect.height / 2;
          if ((rIdx < draggingIdx && e.clientY < mid) || (rIdx > draggingIdx && e.clientY > mid)) {
            const ids = items.map((x) => x.id);
            const [moved] = ids.splice(draggingIdx, 1);
            ids.splice(rIdx, 0, moved);
            draggingIdx = rIdx;
            updatePrefs({ dhikrOrderMap: { ...(state.prefs.dhikrOrderMap || {}), [orderKey]: ids } });
            const movedItem = items.splice(rows.indexOf(draggingEl), 1)[0];
            items.splice(rIdx, 0, movedItem);
            if (rIdx < rows.indexOf(draggingEl)) listEl.insertBefore(draggingEl, row);
            else listEl.insertBefore(draggingEl, row.nextSibling);
            [...listEl.querySelectorAll('[data-manage-row]')].forEach((r, i) => {
              r.dataset.manageRow = String(i);
              const badge = r.querySelector('.manage-card__index');
              if (badge) badge.textContent = String(i + 1);
            });
            break;
          }
        }
      };

      const onPointerUp = () => {
        if (draggingEl) draggingEl.classList.remove('is-dragging');
        draggingIdx = null;
        draggingEl = null;
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        draw();
      };

      listEl.querySelectorAll('[data-drag-handle]').forEach((handle) => {
        handle.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          draggingEl = handle.closest('[data-manage-row]');
          draggingIdx = Number(draggingEl?.dataset.manageRow);
          if (draggingEl) draggingEl.classList.add('is-dragging');
          window.addEventListener('pointermove', onPointerMove);
          window.addEventListener('pointerup', onPointerUp);
        });
        handle.addEventListener('keydown', (e) => {
          const idx = Number(handle.dataset.dragHandle);
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            move(idx, -1);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            move(idx, 1);
          }
        });
      });
    }
  };
  draw();
}
