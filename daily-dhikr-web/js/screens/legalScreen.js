/**
 * LegalScreen — privacy statement, zero-data-collection guarantee, browser permissions,
 * OpenDua CC BY 4.0 attribution, and browser limitations summary.
 */
import { t } from '../state/store.js';
import { goBack } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderLegalScreen(main) {
  main.className = 'app-main screen--settings';
  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('legal_privacy_attr_title', 'Privacy & Attribution'))}</h1>
      </div>
    </header>

    <div class="stack" style="gap:0.9rem">
      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">${escapeHtml(t('legal_web_zero_title', 'Privacy First (Zero Data Collection)'))}</div>
        <p style="margin:0;font-size:0.88rem;line-height:1.6">
          ${escapeHtml(t('legal_web_zero_body', 'Daily Dhikr Web has no user accounts, no advertising, no analytics, and no remote tracking. Your bookmarks, custom folders, custom adhkar, daily counts, streaks, custom backgrounds, and settings stay strictly inside your browser using local storage and IndexedDB.'))}
        </p>
      </section>

      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">${escapeHtml(t('legal_network_perms_title', 'Network & Browser Permissions'))}</div>
        <ul style="margin:0;padding-inline-start:1.2rem;font-size:0.86rem;line-height:1.65;color:var(--text-secondary)">
          <li><strong>${escapeHtml(t('legal_perm_stream_label', 'Audio Streaming:'))}</strong> ${escapeHtml(t('legal_perm_stream_body', 'When you tap Play, the browser connects to api.opendua.org and audio.opendua.org to fetch and play Muhammad Jumah\'s recitation.'))}</li>
          <li><strong>${escapeHtml(t('legal_perm_storage_label', 'Local Storage & IndexedDB:'))}</strong> ${escapeHtml(t('legal_perm_storage_body', 'Used to persist your progress, preferences, custom dhikr, and optional uploaded backgrounds on this device.'))}</li>
          <li><strong>${escapeHtml(t('legal_perm_location_label', 'Approximate Location (Optional):'))}</strong> ${escapeHtml(t('legal_perm_location_body', 'When you open After Salah, the browser may ask once for approximate device location (enableHighAccuracy: false) solely to calculate local solar prayer windows and highlight the matching prayer tab. If granted, coordinates are rounded coarsely (to 0.1°, ~11 km), saved only in your browser’s local storage, and never sent to Sadaqah Apps or any server. If declined or unavailable, a built-in local timezone lookup is used instead.'))}</li>
          <li><strong>${escapeHtml(t('legal_perm_vibrate_label', 'Vibration:'))}</strong> ${escapeHtml(t('legal_perm_vibrate_body', 'Optional gentle haptics on supported mobile browsers.'))}</li>
        </ul>
      </section>

      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">${escapeHtml(t('audio_attr_title', 'Audio Attribution & Licence'))}</div>
        <p style="margin:0;font-size:0.86rem;line-height:1.6;color:var(--text-secondary)">
          ${escapeHtml(t('legal_web_audio_attr_body', 'Audio recitations are streamed from OpenDua (opendua.org), recited by Muhammad Jumah, and licensed under Creative Commons Attribution 4.0 International (CC BY 4.0). No recordings are modified or re-hosted.'))}
        </p>
      </section>

      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">${escapeHtml(t('legal_web_limitations_title', 'Web Browser Limitations'))}</div>
        <ul style="margin:0;padding-inline-start:1.2rem;font-size:0.86rem;line-height:1.65;color:var(--text-secondary)">
          <li><strong>${escapeHtml(t('legal_lim_alarms_label', 'Closed-Browser Reminders:'))}</strong> ${escapeHtml(t('legal_lim_alarms_body', 'Standard web browsers cannot fire guaranteed scheduled prayer/dhikr alarms when the browser or tab is closed. An optional in-tab reminder banner is provided while open.'))}</li>
          <li><strong>${escapeHtml(t('legal_lim_widgets_label', 'Home-Screen Widgets:'))}</strong> ${escapeHtml(t('legal_lim_widgets_body', 'Native Android lock-screen and home-screen widgets are only available in the Android app.'))}</li>
          <li><strong>${escapeHtml(t('legal_lim_backup_label', 'Backup Compatibility:'))}</strong> ${escapeHtml(t('legal_lim_backup_body', 'The web app\'s JSON Export/Import backup is distinct from the Android app\'s backup file.'))}</li>
        </ul>
      </section>

      <section class="glass-card">
        <div class="section-label">${escapeHtml(t('legal_licence_heading', 'Licence'))}</div>
        <p style="margin:0 0 0.6rem;font-size:0.86rem;color:var(--text-secondary)">
          ${escapeHtml(t('legal_licence_summary_short', 'Daily Dhikr is distributed under the Islamic Commons License (ISL-C 1.2).'))}
        </p>
        <a href="#/license" class="btn btn--sm">${escapeHtml(t('read_full_islc_btn', 'Read Full ISL-C 1.2 Text'))}</a>
      </section>
    </div>`;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/settings'));
}
