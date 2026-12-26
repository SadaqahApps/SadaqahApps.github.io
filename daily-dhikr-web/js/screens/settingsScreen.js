/**
 * SettingsScreen — clean focused settings menu aligned with web capabilities:
 * 1. Manage Daily Dhikr Lists -> navigates to #/manage/:period
 * 2. Language & Translations -> navigates to #/settings/language
 * 3. Theme & Colors -> navigates to #/settings/theme
 * 4. Reading Display & Font Sizes -> ReadingDisplayPopupDialog
 * 5. Hijri Date Adjustment -> HijriDatePopupDialog (live preview + -3..+3 chips)
 * 6. OpenDua Audio & Offline Cache -> OpenDuaPopupDialog (repeat, cache stats, clear cache, attribution)
 * 7. Web Backup & Restore -> WebBackupPopupDialog (web-only JSON export/import)
 * 8. About & Legal -> AboutLegalPopupDialog (links to About, Legal, ISL-C 1.2 Licence)
 */
import {
  state, t, updatePrefs, exportBackupJson, importBackupJson, showToast,
} from '../state/store.js';
import { getLanguageMeta, isRtl } from '../core/i18n.js';
import { getMoonInfo } from '../core/lunarCalendar.js';
import { getAudioCacheStats, clearAllAudioCache } from '../audio/openDuaClient.js';
import { navigate, goBack } from '../router.js';
import { escapeHtml, openModal } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function openReadingDisplayDialog() {
  const prefs = state.prefs;
  const arabicOnly = prefs.selectedLanguage === 'ar';
  openModal({
    title: t('display_section_title', 'Reading Display & Font Sizes'),
    bodyHtml: `
      <div class="stack" style="gap:0.75rem">
        <div class="glass-card" style="padding:0.85rem;text-align:center;background:var(--card-bg)">
          <div id="preview-arabic" class="arabic-text" style="font-size:${prefs.arabicFontSize || 27}px;color:var(--header-color);line-height:1.7">
            سُبْحَانَ اللَّهِ وَبِحَمْدِهِ
          </div>
          ${!arabicOnly ? `
            <div id="preview-translit" class="translit-text" style="font-size:${prefs.translitFontSize || 15}px;margin-top:0.25rem">
              Subḥānallāhi wa biḥamdih
            </div>
            <div id="preview-translation" class="translation-text" style="font-size:${prefs.translationFontSize || 15}px;margin-top:0.25rem">
              Glory and praise be to Allah.
            </div>` : ''}
        </div>

        <div class="glass-card" style="padding:0.35rem 0.9rem">
          <label class="settings-row" style="cursor:pointer">
            <span>
              <div style="font-weight:600;font-size:0.9rem">${escapeHtml(t('show_translation', 'Show translation'))}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">${arabicOnly ? 'Disabled in Arabic mode' : 'Meaning in selected language'}</div>
            </span>
            <input type="checkbox" data-pref="showTranslation" ${prefs.showTranslation ? 'checked' : ''} ${arabicOnly ? 'disabled' : ''} style="width:20px;height:20px;accent-color:var(--accent)" />
          </label>
          <label class="settings-row" style="cursor:pointer">
            <span>
              <div style="font-weight:600;font-size:0.9rem">${escapeHtml(t('show_transliteration', 'Show transliteration'))}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">${arabicOnly ? 'Disabled in Arabic mode' : 'Phonetic reading guide'}</div>
            </span>
            <input type="checkbox" data-pref="showTransliteration" ${prefs.showTransliteration ? 'checked' : ''} ${arabicOnly ? 'disabled' : ''} style="width:20px;height:20px;accent-color:var(--accent)" />
          </label>
          <label class="settings-row" style="cursor:pointer">
            <span>
              <div style="font-weight:600;font-size:0.9rem">${escapeHtml(t('show_wbw', 'Show word by word'))}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">${arabicOnly ? 'Disabled in Arabic mode' : 'Inline Arabic word meanings'}</div>
            </span>
            <input type="checkbox" data-pref="showWordByWord" ${prefs.showWordByWord ? 'checked' : ''} ${arabicOnly ? 'disabled' : ''} style="width:20px;height:20px;accent-color:var(--accent)" />
          </label>
          <label class="settings-row" style="cursor:pointer">
            <span>
              <div style="font-weight:600;font-size:0.9rem">${escapeHtml(t('scroll_mode', 'Continuous scroll reader'))}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">Stack cards vertically instead of horizontal pager</div>
            </span>
            <input type="checkbox" data-pref="readerScrollMode" ${prefs.readerScrollMode ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--accent)" />
          </label>
          <label class="settings-row" style="cursor:pointer">
            <span>
              <div style="font-weight:600;font-size:0.9rem">${escapeHtml(t('haptic_feedback', 'Haptic feedback'))}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">Subtle vibration when tapping counter</div>
            </span>
            <input type="checkbox" data-pref="hapticFeedback" ${prefs.hapticFeedback ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--accent)" />
          </label>
        </div>

        <div class="stack" style="gap:0.65rem">
          ${[
            { key: 'arabicFontSize', label: t('arabic_font_size', 'Arabic font size'), min: 18, max: 46, val: prefs.arabicFontSize || 27 },
            { key: 'translitFontSize', label: t('translit_font_size', 'Transliteration font size'), min: 12, max: 26, val: prefs.translitFontSize || 15 },
            { key: 'translationFontSize', label: t('translation_font_size', 'Translation font size'), min: 12, max: 26, val: prefs.translationFontSize || 15 },
            { key: 'wbwFontSize', label: t('wbw_font_size', 'Word by word font size'), min: 10, max: 20, val: prefs.wbwFontSize || 12 },
          ].map((f) => `
            <label class="field">
              <span class="row row--between">
                <span class="field__label">${escapeHtml(f.label)}</span>
                <span data-size-val="${f.key}" style="font-size:0.8rem;color:var(--accent);font-weight:700">${f.val}px</span>
              </span>
              <input type="range" min="${f.min}" max="${f.max}" value="${f.val}" data-size-slider="${f.key}" />
            </label>`).join('')}
        </div>

        <button type="button" class="btn btn--primary btn--block" data-done>${escapeHtml(t('done', 'Done'))}</button>
      </div>`,
    onMount: (el, close) => {
      el.querySelectorAll('[data-pref]').forEach((cb) => {
        cb.addEventListener('change', () => updatePrefs({ [cb.dataset.pref]: cb.checked }));
      });
      el.querySelectorAll('[data-size-slider]').forEach((input) => {
        input.addEventListener('input', () => {
          const key = input.dataset.sizeSlider;
          const val = Number(input.value);
          const labelEl = el.querySelector(`[data-size-val="${key}"]`);
          if (labelEl) labelEl.textContent = `${val}px`;
          if (key === 'arabicFontSize') {
            const p = el.querySelector('#preview-arabic');
            if (p) p.style.fontSize = `${val}px`;
          } else if (key === 'translitFontSize') {
            const p = el.querySelector('#preview-translit');
            if (p) p.style.fontSize = `${val}px`;
          } else if (key === 'translationFontSize') {
            const p = el.querySelector('#preview-translation');
            if (p) p.style.fontSize = `${val}px`;
          }
          updatePrefs({ [key]: val });
        });
      });
      el.querySelector('[data-done]')?.addEventListener('click', close);
    },
  });
}

function openHijriDateDialog(refreshParent) {
  const renderBody = (el, close) => {
    const offset = Number(state.prefs.hijriDateCorrectionDays || 0);
    const moon = getMoonInfo(state.now, offset, t);
    el.innerHTML = `
      <div class="stack" style="gap:0.9rem">
        <div class="glass-card" style="text-align:center;padding:1rem">
          <div style="font-size:0.74rem;color:var(--text-muted);margin-bottom:0.25rem">${escapeHtml(t('hijri_preview_label', 'Current Islamic Date'))}</div>
          <div style="font-family:var(--font-ui);font-size:1.18rem;font-weight:700;color:var(--header-color)">${escapeHtml(moon.formattedDate)}</div>
          <div style="font-size:0.82rem;color:var(--accent);margin-top:0.2rem">${escapeHtml(moon.phaseName)}</div>
        </div>
        <div class="row" style="justify-content:center;gap:0.4rem;flex-wrap:wrap">
          ${[-3, -2, -1, 0, 1, 2, 3].map((v) => `
            <button type="button" class="btn btn--sm ${offset === v ? 'btn--primary' : ''}" data-offset="${v}">
              ${v > 0 ? `+${v}` : v}d
            </button>`).join('')}
        </div>
        <p style="margin:0;font-size:0.8rem;color:var(--text-muted);text-align:center">
          Adjust to match your local moon sighting committee.
        </p>
        <button type="button" class="btn btn--primary btn--block" data-done>${escapeHtml(t('done', 'Done'))}</button>
      </div>`;
    el.querySelectorAll('[data-offset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updatePrefs({ hijriDateCorrectionDays: Number(btn.dataset.offset) });
        renderBody(el, close);
        refreshParent();
      });
    });
    el.querySelector('[data-done]')?.addEventListener('click', close);
  };
  openModal({
    title: t('hijri_corr_title', 'Hijri Date Adjustment'),
    bodyHtml: '<div></div>',
    onMount: (el, close) => renderBody(el, close),
  });
}

function openOpenDuaDialog(refreshParent) {
  openModal({
    title: t('opendua_section_title', 'OpenDua Audio & Offline Cache'),
    bodyHtml: `
      <div class="stack" style="gap:0.85rem">
        <div class="glass-card" style="padding:0.35rem 0.9rem">
          <label class="settings-row" style="cursor:pointer">
            <span>
              <div style="font-weight:600;font-size:0.9rem">${escapeHtml(t('opendua_repeats', 'Repeat recitation to full count'))}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">Plays recordings 1× by default unless enabled</div>
            </span>
            <input type="checkbox" id="od-repeat" ${state.prefs.repeatToFullCount ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--accent)" />
          </label>
          <div class="settings-row">
            <span>
              <div style="font-weight:600;font-size:0.9rem">Offline Audio Cache</div>
              <div id="od-cache-stats" style="font-size:0.76rem;color:var(--text-muted)">Checking cache…</div>
            </span>
            <button type="button" class="btn btn--sm" id="od-clear-btn">Clear Cache</button>
          </div>
        </div>
        <div class="glass-card" style="font-size:0.8rem;color:var(--text-secondary);line-height:1.55">
          <strong style="color:var(--header-color)">Audio Attribution &amp; Licence</strong><br />
          Recitation by Muhammad Jumah for OpenDua (<a href="https://opendua.org/licence/audio" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:var(--accent)">CC BY 4.0</a>).
        </div>
        <button type="button" class="btn btn--primary btn--block" data-done>${escapeHtml(t('done', 'Done'))}</button>
      </div>`,
    onMount: (el, close) => {
      el.querySelector('#od-repeat')?.addEventListener('change', (e) => {
        updatePrefs({ repeatToFullCount: e.target.checked });
      });
      const statsEl = el.querySelector('#od-cache-stats');
      getAudioCacheStats().then(({ count, bytes }) => {
        if (statsEl) {
          statsEl.textContent = count === 0
            ? 'No recordings saved for offline use yet.'
            : `${count} cached recording${count === 1 ? '' : 's'} · ${formatBytes(bytes)}`;
        }
      });
      el.querySelector('#od-clear-btn')?.addEventListener('click', async () => {
        await clearAllAudioCache();
        showToast('Offline audio cache cleared.');
        if (statsEl) statsEl.textContent = 'No recordings saved for offline use yet.';
        refreshParent();
      });
      el.querySelector('[data-done]')?.addEventListener('click', close);
    },
  });
}

function openBackupDialog(refreshParent) {
  openModal({
    title: 'Web Backup & Restore',
    bodyHtml: `
      <div class="stack" style="gap:0.85rem">
        <div class="glass-card" style="font-size:0.82rem;color:var(--text-secondary);line-height:1.55">
          <strong style="color:var(--header-color)">Local Data Backup</strong><br />
          All bookmarks, custom folders, custom adhkar, daily progress, streaks, and preferences are stored locally in this browser.
        </div>
        <div class="row row--wrap" style="justify-content:center;gap:0.55rem">
          <button type="button" class="btn btn--primary btn--compact" id="export-backup-btn">${ICONS.download()}<span>Export JSON</span></button>
          <label class="btn btn--compact" style="cursor:pointer">
            <span>Import JSON</span>
            <input type="file" id="import-backup-input" accept=".json,application/json" class="sr-only" />
          </label>
        </div>
        <div style="text-align:center">
          <button type="button" class="btn btn--compact btn--ghost" data-done>${escapeHtml(t('close', 'Close'))}</button>
        </div>
      </div>`,
    onMount: (el, close) => {
      el.querySelector('#export-backup-btn')?.addEventListener('click', async () => {
        try {
          const data = await exportBackupJson();
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `daily-dhikr-web-backup-${state.dateKey}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('Backup JSON exported.');
        } catch {
          showToast('Could not export backup.');
        }
      });
      el.querySelector('#import-backup-input')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          const payload = JSON.parse(text);
          await importBackupJson(payload);
          showToast('Web backup restored.');
          close();
          refreshParent();
        } catch (err) {
          showToast(err?.message || 'Invalid JSON backup file.');
        } finally {
          e.target.value = '';
        }
      });
      el.querySelector('[data-done]')?.addEventListener('click', close);
    },
  });
}

function openAboutLegalDialog() {
  openModal({
    title: t('about_legal_section', 'About & Legal'),
    bodyHtml: `
      <div class="glass-card menu-group-card">
        <button type="button" class="menu-row" data-go="#/about">
          <span class="menu-row__icon">${ICONS.info()}</span>
          <span class="menu-row__body">
            <div class="menu-row__title">${escapeHtml(t('about', 'About Daily Dhikr'))}</div>
            <div class="menu-row__sub">100% free, private, ad-free</div>
          </span>
          <span class="menu-row__chev">${ICONS.chevronRight()}</span>
        </button>
        <button type="button" class="menu-row" data-go="#/legal">
          <span class="menu-row__icon">${ICONS.book()}</span>
          <span class="menu-row__body">
            <div class="menu-row__title">Privacy, Attribution &amp; Limitations</div>
            <div class="menu-row__sub">Data storage, OpenDua licence &amp; browser notes</div>
          </span>
          <span class="menu-row__chev">${ICONS.chevronRight()}</span>
        </button>
        <button type="button" class="menu-row" data-go="#/license">
          <span class="menu-row__icon">${ICONS.menuBook()}</span>
          <span class="menu-row__body">
            <div class="menu-row__title">ISL-C 1.2 Licence</div>
            <div class="menu-row__sub">Full Islamic Source Licence text</div>
          </span>
          <span class="menu-row__chev">${ICONS.chevronRight()}</span>
        </button>
      </div>`,
    onMount: (el, close) => {
      el.querySelectorAll('[data-go]').forEach((btn) => {
        btn.addEventListener('click', () => {
          close();
          navigate(btn.dataset.go);
        });
      });
    },
  });
}

export function renderSettingsScreen(main) {
  main.className = 'app-main app-main--narrow screen--settings';
  const prefs = state.prefs;
  const langMeta = getLanguageMeta(prefs.selectedLanguage);
  const hijriOffset = Number(prefs.hijriDateCorrectionDays || 0);
  const moon = getMoonInfo(state.now, hijriOffset, t);
  const offsetLabel = hijriOffset === 0 ? 'No adjustment' : `${hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset}d`;
  const fontSub = `${prefs.arabicFontSize || 27}px / ${prefs.translationFontSize || 15}px / ${prefs.wbwFontSize || 12}px`;
  const themeSub = `${prefs.appearanceMode === 'auto' ? 'Auto' : prefs.appearanceMode === 'day' ? 'Day' : 'Night'} · ${prefs.colorTheme}`;

  const rerender = () => renderSettingsScreen(main);

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('settings', 'Settings'))}</h1>
      </div>
    </header>

    <div class="stack" style="gap:0.65rem">
      <button type="button" class="glass-card glass-card--interactive settings-menu-card" data-nav="#/manage/${state.period || 'morning'}">
        <span class="settings-menu-card__icon">${ICONS.sliders()}</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">${escapeHtml(t('manage_daily_title', 'Manage Daily Dhikr Lists'))}</div>
          <div class="settings-menu-card__sub">${escapeHtml(t('manage_daily_subtitle', 'Reorder, toggle items, 1-tap mode & custom dhikrs'))}</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </button>

      <button type="button" class="glass-card glass-card--interactive settings-menu-card" data-nav="#/settings/language">
        <span class="settings-menu-card__icon">${ICONS.globe()}</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">${escapeHtml(t('lang_section_title', 'Language & Translations'))}</div>
          <div class="settings-menu-card__sub">${escapeHtml(langMeta.nativeName)} · ${escapeHtml(langMeta.name)}${isRtl(langMeta.code) ? ' · RTL' : ''}</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </button>

      <button type="button" class="glass-card glass-card--interactive settings-menu-card" data-nav="#/settings/theme">
        <span class="settings-menu-card__icon">${ICONS.palette()}</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">${escapeHtml(t('theme_section_title', 'Theme & Colors'))}</div>
          <div class="settings-menu-card__sub" style="text-transform:capitalize">${escapeHtml(themeSub)}</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </button>

      <button type="button" class="glass-card glass-card--interactive settings-menu-card" data-popup="display">
        <span class="settings-menu-card__icon">${ICONS.textFields()}</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">${escapeHtml(t('display_section_title', 'Reading Display & Font Sizes'))}</div>
          <div class="settings-menu-card__sub">${escapeHtml(fontSub)}</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </button>

      <button type="button" class="glass-card glass-card--interactive settings-menu-card" data-popup="hijri">
        <span class="settings-menu-card__icon">${ICONS.calendar()}</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">${escapeHtml(t('hijri_corr_title', 'Hijri Date Adjustment'))}</div>
          <div class="settings-menu-card__sub">${escapeHtml(moon.formattedDate)} (${escapeHtml(offsetLabel)})</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </button>

      <a class="glass-card glass-card--interactive settings-menu-card" href="../" style="text-decoration:none;color:inherit">
        <span class="settings-menu-card__icon" style="color:var(--accent)">←</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">Return to Sadaqah Apps</div>
          <div class="settings-menu-card__sub">sadaqahapps.github.io</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </a>

      <button type="button" class="glass-card glass-card--interactive settings-menu-card" data-popup="opendua">
        <span class="settings-menu-card__icon">${ICONS.audioWave()}</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">${escapeHtml(t('opendua_section_title', 'OpenDua Audio & Offline Cache'))}</div>
          <div class="settings-menu-card__sub" id="settings-audio-sub">Recitation by Muhammad Jumah · CC BY 4.0</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </button>

      <button type="button" class="glass-card glass-card--interactive settings-menu-card" data-popup="backup">
        <span class="settings-menu-card__icon">${ICONS.download()}</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">Web Backup &amp; Restore</div>
          <div class="settings-menu-card__sub">JSON Export / Import</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </button>

      <button type="button" class="glass-card glass-card--interactive settings-menu-card" data-popup="about">
        <span class="settings-menu-card__icon">${ICONS.info()}</span>
        <span class="settings-menu-card__body">
          <div class="settings-menu-card__title">${escapeHtml(t('about_legal_section', 'About & Legal'))}</div>
          <div class="settings-menu-card__sub">${escapeHtml(t('about_row_sub', '100% free · Privacy, licences & contact'))}</div>
        </span>
        <span class="menu-row__chev">${ICONS.chevronRight()}</span>
      </button>
    </div>`;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
  main.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => navigate(el.dataset.nav));
  });

  main.querySelectorAll('[data-popup]').forEach((el) => {
    el.addEventListener('click', () => {
      const p = el.dataset.popup;
      if (p === 'display') openReadingDisplayDialog();
      else if (p === 'hijri') openHijriDateDialog(rerender);
      else if (p === 'opendua') openOpenDuaDialog(rerender);
      else if (p === 'backup') openBackupDialog(rerender);
      else if (p === 'about') openAboutLegalDialog();
    });
  });

  getAudioCacheStats().then(({ count, bytes }) => {
    const sub = main.querySelector('#settings-audio-sub');
    if (sub && count > 0) {
      sub.textContent = `${count} cached recording${count === 1 ? '' : 's'} · ${formatBytes(bytes)}`;
    }
  });
}
