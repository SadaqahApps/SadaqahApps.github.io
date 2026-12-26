/**
 * ThemeScreen — Appearance Mode (Auto/Day/Night) and 12 extracted Android color presets
 * plus link to Custom Theme & Fonts.
 */
import { state, t, getIsDay, updatePrefs } from '../state/store.js';
import {
  THEME_LABELS,
  MORNING_BG_SRC,
  EVENING_BG_SRC,
  buildPresetTint,
} from '../core/themeEngine.js';
import { navigate, goBack } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

function renderPresetThumb(key, dayPreset, nightPreset, isActive) {
  const dayTint = buildPresetTint(dayPreset, 'day', key, 'thumb');
  const nightTint = buildPresetTint(nightPreset, 'night', key, 'thumb');
  const checkBadge = isActive
    ? `<span class="theme-preset-check" aria-hidden="true">${ICONS.check()}</span>`
    : '';

  return `
    <span class="theme-preset-thumb theme-preset-thumb--split">
      <span class="theme-preset-pane">
        <img class="theme-preset-img" src="${MORNING_BG_SRC}" alt="" loading="lazy" />
        <span class="theme-preset-tint" style="background:${dayTint}"></span>
      </span>
      <span class="theme-preset-pane">
        <img class="theme-preset-img" src="${EVENING_BG_SRC}" alt="" loading="lazy" />
        <span class="theme-preset-tint" style="background:${nightTint}"></span>
      </span>
      ${checkBadge}
    </span>`;
}

export function renderThemeScreen(main) {
  main.className = 'app-main screen--settings';
  const mode = state.prefs.appearanceMode || 'auto';
  const activeTheme = state.prefs.colorTheme || 'default';
  const isDay = getIsDay();
  const dayBucket = state.themes.day || {};
  const nightBucket = state.themes.night || {};
  const themeKeys = Object.keys(THEME_LABELS);

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('theme', 'Theme & Colors'))}</h1>
        <p class="top-bar__subtitle">${isDay ? 'Day palette active' : 'Night palette active'}</p>
      </div>
    </header>

    <div class="stack" style="gap:0.95rem">
      <section class="glass-card">
        <div class="section-label">${escapeHtml(t('appearance_mode', 'Background theme'))}</div>
        <div class="grid-3" style="gap:0.45rem">
          ${[
            { key: 'auto', label: 'Auto (Time)' },
            { key: 'day', label: 'Day' },
            { key: 'night', label: 'Night' },
          ].map((m) => `
            <button type="button" class="btn ${mode === m.key ? 'btn--primary' : ''}" data-mode="${m.key}">${m.label}</button>`).join('')}
        </div>
        <p style="margin:0.55rem 0 0;font-size:0.76rem;color:var(--text-secondary)">
          Auto switches gently between Day (Morning) and Night (Evening &amp; Bedtime) artwork.
        </p>
      </section>

      <section class="glass-card">
        <div class="section-label">${escapeHtml(t('color_themes', 'Theme'))}</div>
        <p style="margin:-0.15rem 0 0.7rem;font-size:0.82rem;color:var(--text-secondary)">
          Choose a theme that matches your preference.
        </p>
        <div class="theme-presets-grid">
          ${themeKeys.map((key) => {
            const dayPreset = dayBucket[key] || {};
            const nightPreset = nightBucket[key] || {};
            const isActive = activeTheme === key;
            return `
              <button type="button" class="theme-preset-card ${isActive ? 'is-active' : ''}" data-theme="${key}" aria-pressed="${isActive ? 'true' : 'false'}">
                ${renderPresetThumb(key, dayPreset, nightPreset, isActive)}
                <span class="theme-preset-label">${escapeHtml(THEME_LABELS[key])}</span>
              </button>`;
          }).join('')}
        </div>
      </section>

      <button type="button" class="glass-card glass-card--interactive compact-menu-btn" data-nav="#/settings/custom-theme">
        <span class="row" style="gap:0.65rem;min-width:0">
          <span class="compact-menu-btn__icon">${ICONS.sparkles()}</span>
          <span style="text-align:start;min-width:0">
            <div style="font-weight:700;font-size:0.92rem;color:var(--header-color)">Custom Theme &amp; Fonts</div>
            <div style="font-size:0.74rem;color:var(--text-secondary)">
              ${activeTheme === 'custom' ? 'Active · Backgrounds, colors &amp; fonts' : 'Upload photos, colors, opacity &amp; fonts'}
            </div>
          </span>
        </span>
        <span style="color:var(--text-muted);display:inline-flex;flex-shrink:0">${ICONS.chevronRight()}</span>
      </button>
    </div>`;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/settings'));
  main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
  main.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updatePrefs({ appearanceMode: btn.dataset.mode });
      renderThemeScreen(main);
    });
  });
  main.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updatePrefs({ colorTheme: btn.dataset.theme });
      renderThemeScreen(main);
    });
  });
}
