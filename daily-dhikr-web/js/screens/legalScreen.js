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
        <h1 class="top-bar__title">Privacy &amp; Attribution</h1>
      </div>
    </header>

    <div class="stack" style="gap:0.9rem">
      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">Privacy First (Zero Data Collection)</div>
        <p style="margin:0;font-size:0.88rem;line-height:1.6">
          Daily Dhikr Web has no user accounts, no advertising, no analytics, and no remote tracking. Your bookmarks, custom folders, custom adhkar, daily counts, streaks, custom backgrounds, and settings stay strictly inside your browser using local storage and IndexedDB.
        </p>
      </section>

      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">Network &amp; Browser Permissions</div>
        <ul style="margin:0;padding-inline-start:1.2rem;font-size:0.86rem;line-height:1.65;color:var(--text-secondary)">
          <li><strong>Audio Streaming:</strong> When you tap Play, the browser connects to <code>api.opendua.org</code> and <code>audio.opendua.org</code> to fetch and play Muhammad Jumah's recitation.</li>
          <li><strong>Local Storage &amp; IndexedDB:</strong> Used to persist your progress, preferences, custom dhikr, and optional uploaded backgrounds on this device.</li>
          <li><strong>Geolocation (Optional):</strong> Only approximated locally via timezone table unless explicitly granted; never sent to any Sadaqah Apps server.</li>
          <li><strong>Vibration:</strong> Optional gentle haptics on supported mobile browsers.</li>
        </ul>
      </section>

      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">Audio Attribution (CC BY 4.0)</div>
        <p style="margin:0;font-size:0.86rem;line-height:1.6;color:var(--text-secondary)">
          Audio recitations are streamed from <strong>OpenDua</strong> (<a href="https://opendua.org" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:underline">opendua.org</a>), recited by <strong>Muhammad Jumah</strong>, and licensed under
          <a href="https://opendua.org/licence/audio" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:underline">Creative Commons Attribution 4.0 International (CC BY 4.0)</a>.
          No recordings are modified or re-hosted.
        </p>
      </section>

      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">Web Browser Limitations</div>
        <ul style="margin:0;padding-inline-start:1.2rem;font-size:0.86rem;line-height:1.65;color:var(--text-secondary)">
          <li><strong>Closed-Browser Reminders:</strong> Standard web browsers cannot fire guaranteed scheduled prayer/dhikr alarms when the browser or tab is closed. An optional in-tab reminder banner is provided while open.</li>
          <li><strong>Home-Screen Widgets:</strong> Native Android lock-screen and home-screen widgets are only available in the Android app.</li>
          <li><strong>Backup Compatibility:</strong> The web app's JSON Export/Import backup is distinct from the Android app's backup file.</li>
        </ul>
      </section>

      <section class="glass-card">
        <div class="section-label">Licence</div>
        <p style="margin:0 0 0.6rem;font-size:0.86rem;color:var(--text-secondary)">
          Daily Dhikr is distributed under the Islamic Commons License (ISL-C 1.2).
        </p>
        <a href="#/license" class="btn btn--sm">Read Full ISL-C 1.2 Text</a>
      </section>
    </div>`;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/settings'));
}
