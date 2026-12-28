/**
 * LicenseScreen — fetches and displays the verbatim LICENSE_ISL_C_1_2.txt bundled in /daily-dhikr-web/.
 */
import { t } from '../state/store.js';
import { goBack } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderLicenseScreen(main) {
  main.className = 'app-main screen--settings';
  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('islc_license_title', 'ISL-C 1.2 Licence'))}</h1>
      </div>
    </header>

    <section class="glass-card">
      <pre id="license-text" class="license-pre">${escapeHtml(t('loading_license_text', 'Loading LICENSE_ISL_C_1_2.txt…'))}</pre>
    </section>`;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/settings'));

  const pre = main.querySelector('#license-text');
  fetch('./LICENSE_ISL_C_1_2.txt')
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error('Not found'))))
    .then((text) => { if (pre) pre.textContent = text; })
    .catch(() => {
      if (pre) pre.textContent = t('unable_load_license_text', 'Unable to load LICENSE_ISL_C_1_2.txt offline. Please visit the repository on GitHub.');
    });
}
