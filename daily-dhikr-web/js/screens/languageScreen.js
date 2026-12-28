/**
 * LanguageScreen — all 15 supported languages with native display names
 * and instant RTL/LTR document switching.
 */
import { state, t, tf, setLanguage, showToast } from '../state/store.js';
import { LANGUAGES } from '../core/i18n.js';
import { goBack } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderLanguageScreen(main) {
  main.className = 'app-main screen--settings';
  const active = state.prefs.selectedLanguage || 'en';

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('lang_section_title', 'Language'))}</h1>
        <p class="top-bar__subtitle">${escapeHtml(tf('languages_available_fmt', '{0} languages available', LANGUAGES.length))}</p>
      </div>
    </header>

    <div class="stack" style="gap:0.5rem">
      ${LANGUAGES.map((lang) => {
        const isActive = lang.code === active;
        return `
          <button type="button" class="glass-card glass-card--interactive row row--between" data-lang="${lang.code}" style="padding:0.85rem 1rem;${isActive ? 'border-color:var(--gold);box-shadow:0 0 0 1px rgba(228,189,90,0.4)' : ''}">
            <div style="text-align:start;min-width:0">
              <div style="font-weight:400;font-size:1rem;color:var(--header-color)">${escapeHtml(lang.nativeName)}</div>
              ${lang.name && lang.name !== lang.nativeName ? `
                <div style="font-size:0.78rem;color:var(--text-secondary)">
                  ${escapeHtml(lang.name)}
                </div>` : ''}
            </div>
            <span style="color:var(--accent);flex-shrink:0">${isActive ? ICONS.check() : ''}</span>
          </button>`;
      }).join('')}
    </div>`;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/settings'));
  main.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.dataset.lang;
      btn.disabled = true;
      await setLanguage(code);
      const meta = LANGUAGES.find((l) => l.code === code);
      showToast(meta ? `${meta.nativeName}` : code);
      renderLanguageScreen(main);
    });
  });
}
