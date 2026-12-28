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
        <h1 class="top-bar__title">${escapeHtml(t('theme_heading', 'Theme'))}</h1>
        <p class="top-bar__subtitle">${escapeHtml(isDay ? t('day_palette_active', 'Day palette active') : t('night_palette_active', 'Night palette active'))}</p>
      </div>
    </header>

    <div class="stack" style="gap:0.95rem">
      <section class="glass-card">
        <div class="section-label">${escapeHtml(t('bg_theme_title', 'Background theme'))}</div>
        <div class="grid-3" style="gap:0.45rem">
          ${[
            { key: 'auto', label: t('mode_auto', 'Auto (Time)') },
            { key: 'day', label: t('mode_day', 'Day') },
            { key: 'night', label: t('mode_night', 'Night') },
          ].map((m) => `
            <button type="button" class="btn ${mode === m.key ? 'btn--primary' : ''}" data-mode="${m.key}">${escapeHtml(m.label)}</button>`).join('')}
        </div>
        <p style="margin:0.55rem 0 0;font-size:0.76rem;color:var(--text-secondary)">
          ${escapeHtml(t('auto_switch_desc', 'Auto switches gently between Day (Morning) and Night (Evening & Bedtime) artwork.'))}
        </p>
      </section>

      <section class="glass-card">
        <div class="section-label">${escapeHtml(t('theme_section_title', 'Theme & Colors'))}</div>
        <p style="margin:-0.15rem 0 0.7rem;font-size:0.82rem;color:var(--text-secondary)">
          ${escapeHtml(t('theme_sub', 'Choose a theme that matches your preference.'))}
        </p>
        <div class="theme-presets-grid">
          ${themeKeys.map((key) => {
            const dayPreset = dayBucket[key] || {};
            const nightPreset = nightBucket[key] || {};
            const isActive = activeTheme === key;
            const themeLabel = t(`theme_${key}`, THEME_LABELS[key]);
            return `
              <button type="button" class="theme-preset-card ${isActive ? 'is-active' : ''}" data-theme="${key}" aria-pressed="${isActive ? 'true' : 'false'}">
                ${renderPresetThumb(key, dayPreset, nightPreset, isActive)}
                <span class="theme-preset-label">${escapeHtml(themeLabel)}</span>
              </button>`;
          }).join('')}
        </div>
      </section>

      <button type="button" class="glass-card glass-card--interactive compact-menu-btn" data-nav="#/settings/custom-theme">
        <span class="row" style="gap:0.65rem;min-width:0">
          <span class="compact-menu-btn__icon">${ICONS.sparkles()}</span>
          <span style="text-align:start;min-width:0">
            <div style="font-weight:700;font-size:0.92rem;color:var(--header-color)">${escapeHtml(t('custom_theme_row_title', 'Custom Colors & Backgrounds'))}</div>
            <div style="font-size:0.74rem;color:var(--text-secondary)">
              ${escapeHtml(activeTheme === 'custom' ? t('custom_theme_active_sub', 'Active · Backgrounds, colors & fonts') : t('custom_theme_row_sub', 'Upload photos, container colors, opacity & fonts'))}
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
