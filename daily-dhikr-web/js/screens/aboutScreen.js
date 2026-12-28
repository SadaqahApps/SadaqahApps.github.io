/**
 * AboutScreen — mission statement, version info, Android APK link, and contact email.
 */
import { t } from '../state/store.js';
import { goBack } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderAboutScreen(main) {
  main.className = 'app-main screen--settings';
  const appName = t('app_name', 'Daily Dhikr');
  const licenseShort = t('license_short', 'ISL-C 1.2');
  const ccByLabel = t('audio_attr_licence', 'CC BY 4.0');

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('about', 'About Daily Dhikr'))}</h1>
      </div>
    </header>

    <div class="stack" style="gap:0.9rem">
      <section class="glass-card" style="text-align:center;padding:1.4rem 1.1rem">
        <img src="./assets/icons/ic_launcher_round.png" alt="${escapeHtml(appName)}" style="width:76px;height:76px;border-radius:20px;margin:0 auto 0.7rem" />
        <h2 style="margin:0;font-size:1.35rem;color:var(--header-color)">${escapeHtml(t('about_web_title', 'Daily Dhikr (Web App)'))}</h2>
        <p style="margin:0.25rem 0 0;font-size:0.84rem;color:var(--text-secondary)">${escapeHtml(t('about_web_version', 'Sadaqah Apps · Version 1.1.0'))}</p>
        <p style="margin:0.9rem 0 0;font-size:0.9rem;line-height:1.65;color:var(--text-primary)">
          ${escapeHtml(t('about_web_mission', 'A calm, private, ad-free companion for authentic Morning, Evening, Bedtime, After-Salah, and Hisnul Muslim supplications in 15 languages. Built as ongoing charity (sadaqah jariyah) — no accounts, no tracking, no subscriptions.'))}
        </p>
      </section>

      <section class="glass-card stack" style="gap:0.65rem">
        <div class="section-label">${escapeHtml(t('about_android_title', 'Android App'))}</div>
        <p style="margin:0;font-size:0.86rem;line-height:1.55;color:var(--text-secondary)">
          ${escapeHtml(t('about_android_desc', 'Want scheduled closed-app reminders, Android home-screen widgets, and native offline performance? Download the free Daily Dhikr Android app directly from GitHub Releases.'))}
        </p>
        <div class="row row--wrap" style="gap:0.5rem">
          <a class="btn btn--primary btn--compact" href="https://github.com/SadaqahApps/Daily_Dhikr/releases/download/v1.1.0/Daily-Dhikr-Version-1.1.0.3.apk" download="Daily-Dhikr-Version-1.1.0.3.apk">
            ${ICONS.download()}<span>${escapeHtml(t('download_apk_btn', 'Download APK (v1.1.0)'))}</span>
          </a>
          <a class="btn btn--compact" href="https://github.com/SadaqahApps/Daily_Dhikr" target="_blank" rel="noopener noreferrer">
            <span>${escapeHtml(t('view_source_btn', 'View Source'))}</span>
          </a>
        </div>
      </section>

      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">${escapeHtml(t('about_contact_title', 'Contact'))}</div>
        <p style="margin:0;font-size:0.88rem;line-height:1.55">
          ${escapeHtml(t('about_contact_desc', 'Questions, translation corrections, or feedback:'))}
          <a href="mailto:oursadaqah.app@gmail.com" style="color:var(--accent);text-decoration:underline;word-break:break-all">oursadaqah.app@gmail.com</a>
        </p>
      </section>

      <section class="glass-card stack" style="gap:0.5rem">
        <div class="section-label">${escapeHtml(t('about_ack_title', 'Acknowledgements'))}</div>
        <p style="margin:0;font-size:0.84rem;line-height:1.6;color:var(--text-secondary)">
          ${escapeHtml(t('about_ack_prefix', 'Audio recitations provided by'))} <strong>OpenDua</strong>, ${escapeHtml(t('about_ack_reciter_licensed', 'recited by Muhammad Jumah, licensed under'))}
          <a href="https://opendua.org/licence/audio" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:underline">${escapeHtml(ccByLabel)}</a>.
          ${escapeHtml(t('about_ack_published', 'Published under the Islamic Commons License'))} (<a href="#/license" style="color:var(--accent);text-decoration:underline">${escapeHtml(licenseShort)}</a>).
        </p>
      </section>
    </div>`;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/settings'));
}
