/**
 * CustomThemeScreen — Custom Morning/Evening background images (stored as Blobs in IndexedDB),
 * card container color & opacity slider, text color pickers, 5 Font Style choices,
 * and multi-select Apply font to pages checkboxes — applied immediately without an Active toggle.
 */
import {
  state, t, updatePrefs, saveCustomBgBlob, clearCustomBgBlob, showToast,
} from '../state/store.js';
import { normalizeFontTargets, toggleFontTarget } from '../state/prefs.js';
import { goBack } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

const FONT_OPTIONS = [
  { key: 'default', label: 'Lora', family: '"Lora", Georgia, serif' },
  { key: 'jakarta', label: 'Jakarta', family: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { key: 'inter', label: 'Inter', family: '"Inter", system-ui, sans-serif' },
  { key: 'merriweather', label: 'Merriweather', family: '"Merriweather", Georgia, serif' },
  { key: 'nunito', label: 'Nunito', family: '"Nunito", system-ui, sans-serif' },
];

const PAGE_TARGET_OPTIONS = [
  { key: 'all', label: 'All Pages' },
  { key: 'home', label: 'Home' },
  { key: 'reader', label: 'Dhikr Reader' },
  { key: 'settings', label: 'Settings' },
  { key: 'collections', label: 'Bookmarks & Custom' },
  { key: 'progress', label: 'Streak & Achievements' },
];

export function renderCustomThemeScreen(main) {
  main.className = 'app-main screen--settings';
  const prefs = state.prefs;
  const activeTargets = normalizeFontTargets(prefs.fontTargetPages);
  const selectedFont = FONT_OPTIONS.find((f) => f.key === (prefs.selectedFontKey || 'default')) || FONT_OPTIONS[0];

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">Custom Colors &amp; Backgrounds</h1>
      </div>
    </header>

    <div class="stack" style="gap:0.9rem">
      <section class="glass-card stack" style="gap:0.7rem">
        <div class="section-label">Upload New Background (Stored Locally)</div>
        <div class="grid-2" style="gap:0.6rem">
          ${[
            { slot: 'morning', label: 'Day / Morning', has: !!state.customBgMorningUrl, url: state.customBgMorningUrl },
            { slot: 'evening', label: 'Night / Evening', has: !!state.customBgEveningUrl, url: state.customBgEveningUrl },
          ].map((b) => `
            <div class="stack" style="gap:0.4rem">
              <div style="font-size:0.8rem;font-weight:700">${b.label}</div>
              <div class="bg-upload-preview">
                <img class="bg-upload-preview__img" src="${escapeHtml(b.url || (b.slot === 'morning' ? './assets/bg/Morning-web.jpeg' : './assets/bg/Evening-web.jpeg'))}" alt="${escapeHtml(b.label)} background preview" />
              </div>
              <div class="row" style="gap:0.35rem">
                <label class="btn btn--compact" style="flex:1;justify-content:center;cursor:pointer">
                  <span>Upload</span>
                  <input type="file" accept="image/*" class="sr-only" data-bg-upload="${b.slot}" />
                </label>
                ${b.has ? `<button type="button" class="btn btn--compact" data-bg-clear="${b.slot}">Reset</button>` : ''}
              </div>
            </div>`).join('')}
        </div>
        <div class="bg-spec-note" aria-label="Recommended background image specifications">
          <div class="bg-spec-note__title">Recommended background image specifications:</div>
          <ul class="bg-spec-note__list">
            <li><strong>Resolution:</strong> 1920 &times; 1080 px (<strong>16:9</strong> aspect ratio); 2560 &times; 1440 px also suitable for high-resolution desktop</li>
            <li><strong>Format:</strong> <strong>WebP</strong> preferred · JPG and PNG also supported</li>
            <li><strong>File size:</strong> 200&ndash;500 KB where practical (other sizes and formats also accepted)</li>
          </ul>
        </div>
      </section>

      <section class="glass-card stack" style="gap:0.75rem">
        <div class="section-label">Containers &amp; Text</div>
        <label class="field">
          <span class="row row--between">
            <span class="field__label">Container opacity</span>
            <strong id="alpha-label" style="font-size:0.8rem;color:var(--accent)">${Math.round((prefs.customContainerAlpha ?? 0.78) * 100)}%</strong>
          </span>
          <input type="range" min="0.25" max="0.98" step="0.01" value="${prefs.customContainerAlpha ?? 0.78}" id="alpha-slider" style="accent-color:var(--accent);width:100%" />
        </label>

        <div class="grid-2" style="gap:0.65rem">
          ${[
            { key: 'customContainerColorHex', label: 'Card Fill', def: '#13202E' },
            { key: 'customHeaderColorHex', label: 'Headings', def: '#FBF8F0' },
            { key: 'customPrimaryTextHex', label: 'Primary Text', def: '#F7F5EE' },
            { key: 'customSecondaryTextHex', label: 'Secondary Text', def: '#DCD8C8' },
            { key: 'customTranslitColorHex', label: 'Transliteration', def: '#B7DAB9' },
            { key: 'customWbwColorHex', label: 'Word-by-Word', def: '#E3D7BA' },
          ].map((c) => `
            <label class="row row--between" style="background:var(--surface-pill);padding:0.45rem 0.65rem;border-radius:10px;cursor:pointer">
              <span style="font-size:0.8rem;font-weight:600">${c.label}</span>
              <input type="color" value="${prefs[c.key] || c.def}" data-color="${c.key}" style="width:32px;height:28px;border:0;background:none;cursor:pointer;padding:0" />
            </label>`).join('')}
        </div>
        <div>
          <button type="button" class="btn btn--compact" id="reset-colors-btn">Reset Default Colors</button>
        </div>
      </section>

      <section class="glass-card stack" style="gap:0.7rem">
        <div class="section-label">Font Style</div>
        <div class="font-choice-pills" role="radiogroup" aria-label="Font Style">
          ${FONT_OPTIONS.map((f) => `
            <button
              type="button"
              class="font-choice-pill ${selectedFont.key === f.key ? 'is-active' : ''}"
              data-font-key="${f.key}"
              style="font-family:${escapeHtml(f.family)}"
              aria-pressed="${selectedFont.key === f.key}"
            >${escapeHtml(f.label)}</button>`).join('')}
        </div>

        <div class="dhikr-card__divider"></div>

        <div>
          <div class="field__label" style="margin-bottom:0.25rem">Apply font to pages</div>
          <div class="font-pages-list" role="group" aria-label="Apply font to pages">
            ${PAGE_TARGET_OPTIONS.map((opt) => {
              const checked = activeTargets.includes(opt.key);
              return `
                <label class="font-page-check">
                  <input type="checkbox" data-font-page="${opt.key}" ${checked ? 'checked' : ''} />
                  <span>${escapeHtml(opt.label)}</span>
                </label>`;
            }).join('')}
          </div>
        </div>

        <p style="margin:0;font-size:0.88rem;line-height:1.5;color:var(--text-secondary);font-family:${escapeHtml(selectedFont.family)}">
          Preview: Remember Allah frequently with peace and humility throughout the day and night.
        </p>
      </section>
    </div>`;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/settings/theme'));

  main.querySelectorAll('[data-bg-upload]').forEach((input) => {
    input.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await saveCustomBgBlob(input.dataset.bgUpload, file);
        updatePrefs({ colorTheme: 'custom' });
        showToast('Background saved locally.');
        renderCustomThemeScreen(main);
      } catch {
        showToast('Could not save background image.');
      } finally {
        e.target.value = '';
      }
    });
  });

  main.querySelectorAll('[data-bg-clear]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await clearCustomBgBlob(btn.dataset.bgClear);
      showToast('Default background restored.');
      renderCustomThemeScreen(main);
    });
  });

  main.querySelector('#alpha-slider')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    const lbl = main.querySelector('#alpha-label');
    if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
    updatePrefs({ colorTheme: 'custom', customContainerAlpha: val });
  });

  main.querySelectorAll('[data-color]').forEach((input) => {
    input.addEventListener('input', () => {
      updatePrefs({ colorTheme: 'custom', [input.dataset.color]: input.value });
    });
  });

  main.querySelector('#reset-colors-btn')?.addEventListener('click', () => {
    updatePrefs({
      colorTheme: 'custom',
      customContainerColorHex: '#13202E',
      customContainerAlpha: 0.78,
      customPrimaryTextHex: '#F7F5EE',
      customSecondaryTextHex: '#DCD8C8',
      customHeaderColorHex: '#FBF8F0',
      customTranslitColorHex: '#B7DAB9',
      customWbwColorHex: '#E3D7BA',
    });
    renderCustomThemeScreen(main);
  });

  main.querySelectorAll('[data-font-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updatePrefs({ selectedFontKey: btn.dataset.fontKey });
      renderCustomThemeScreen(main);
    });
  });

  main.querySelectorAll('[data-font-page]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const next = toggleFontTarget(state.prefs.fontTargetPages, cb.dataset.fontPage, cb.checked);
      updatePrefs({ fontTargetPages: next });
      renderCustomThemeScreen(main);
    });
  });
}
