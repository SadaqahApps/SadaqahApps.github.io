/**
 * AchievementsScreen — renders all 34 Daily Dhikr badges or 46 After-Salah badges
 * organized into distinct categories using the 80 authentic badge_*.png medallions.
 */
import { state, t, tf } from '../state/store.js';
import {
  computeDailyStats, computeSalahStats, buildDailyBadges, buildSalahBadges, groupBadgesByCategory,
} from '../core/achievements.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

export function renderAchievementsScreen(main, isSalah = false) {
  main.className = 'app-main app-main--grid screen--progress';
  const lang = state.prefs.selectedLanguage || 'en';
  const badges = isSalah
    ? buildSalahBadges(computeSalahStats(state.dailyProgressList, state.afterSalahStructure), lang)
    : buildDailyBadges(computeDailyStats(state.streakRecords, state.dailyProgressList), lang);
  const unlocked = badges.filter((b) => b.unlocked).length;
  const groups = groupBadgesByCategory(badges);

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(isSalah ? t('salah_achievements', 'After Salah Awards') : t('achievements', 'Achievements'))}</h1>
        <p class="top-bar__subtitle">${escapeHtml(tf('unlocked_count_fmt', '{0} / {1} unlocked', unlocked, badges.length))}</p>
      </div>
    </header>

    <div class="tab-strip" style="margin-bottom:0.95rem">
      <button type="button" class="tab-btn ${!isSalah ? 'is-active' : ''}" data-nav="#/achievements">${escapeHtml(tf('daily_dhikr_tab_fmt', 'Daily Dhikr ({0})', 34))}</button>
      <button type="button" class="tab-btn ${isSalah ? 'is-active' : ''}" data-nav="#/salah-achievements">${escapeHtml(tf('after_salah_tab_fmt', 'After-Salah ({0})', 46))}</button>
    </div>

    ${groups.map((grp) => {
      const grpUnlocked = grp.badges.filter((b) => b.unlocked).length;
      return `
        <section class="badge-group" aria-label="${escapeHtml(grp.title)}">
          <div class="badge-group__head">
            <h2 class="badge-group__title">${escapeHtml(grp.title)}</h2>
            <span class="chip">${grpUnlocked} / ${grp.badges.length}</span>
          </div>
          <div class="badges-grid">
            ${grp.badges.map((b) => {
              const pct = Math.round((b.current / Math.max(1, b.target)) * 100);
              return `
                <div class="glass-card badge-card ${b.unlocked ? '' : 'is-locked'}">
                  <img class="badge-card__img" src="${b.icon}" alt="${escapeHtml(b.title)}" loading="lazy" />
                  <div class="badge-card__title">${escapeHtml(b.title)}</div>
                  <div class="badge-card__desc">${escapeHtml(b.desc)}</div>
                  <div class="progress-bar"><div class="progress-bar__fill" style="width:${pct}%"></div></div>
                  <div style="font-size:0.7rem;color:var(--text-muted)">${b.current.toLocaleString(lang)} / ${b.target.toLocaleString(lang)}</div>
                </div>`;
            }).join('')}
          </div>
        </section>`;
    }).join('')}
  `;

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
  main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
}
