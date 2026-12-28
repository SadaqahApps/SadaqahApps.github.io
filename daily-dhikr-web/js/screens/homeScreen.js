/**
 * HomeScreen — faithful web reproduction of Daily Dhikr Android's HomeScreen.kt:
 * - HomeTopBar: Circular Menu button (opens Settings) + Live date & time pill
 * - HeroNowCard: Active period gradient card with celestial graphic, Hijri date + moon phase, progress ring, and Start/Continue CTA
 * - CompanionDhikrCard rows: Horizontal glass cards for the other two daily periods
 * - YourWeekStreakSection: Flame clickable pill + 7-day dot tracker + legend + single horizontal After Salah / Longest Day Streak / History row
 * - MoreDhikrSection: Single grouped GlassCard with 4 MoreRow entries (After Salah, More Adhkar, Bookmarked dhikrs, Custom & collections)
 */
import { state, t, tf, getItemsForCategory, getProgress, isStreakIncluded } from '../state/store.js';
import { getMoonInfo } from '../core/lunarCalendar.js';
import { computeDailyStats, computeSalahStats } from '../core/achievements.js';
import { localizedTitle } from '../core/i18n.js';
import { navigate } from '../router.js';
import { renderProgressRing } from '../components/progressRing.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';
import { renderRealisticSunSvg, renderEveningSunsetSvg, renderRealisticMoonSvg, hydrateMoonCanvases } from '../components/celestialOrbs.js';

let clockTimer = null;

export function cleanupHomeListeners() {
  if (clockTimer) {
    clearInterval(clockTimer);
    clockTimer = null;
  }
}

function periodProgress(cat) {
  const items = getItemsForCategory(cat).filter((it) => isStreakIncluded(it));
  const done = items.filter((it) => getProgress(it.id, cat).completed).length;
  return { done, total: items.length };
}

function formatLiveDateTime(date = new Date()) {
  const locale = state.prefs.selectedLanguage || 'en';
  try {
    const dayStr = new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' }).format(date);
    const timeStr = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(date);
    return `${dayStr} · ${timeStr}`;
  } catch {
    return date.toLocaleString();
  }
}

function renderHeroOrb(period, phaseFraction) {
  if (period === 'morning') {
    return renderRealisticSunSvg({ idPrefix: 'heroSun', className: 'home-hero__orb', includeRays: true });
  }
  if (period === 'evening') {
    return renderEveningSunsetSvg({ idPrefix: 'heroSunset', className: 'home-hero__orb' });
  }
  return renderRealisticMoonSvg(phaseFraction, {
    idPrefix: `heroMoon_${period}`,
    className: 'home-hero__orb',
    period,
    showStars: false,
  });
}

function renderCompanionOrbIcon(period) {
  if (period === 'morning') {
    return `
      <svg viewBox="0 0 28 28" aria-hidden="true">
        <defs>
          <radialGradient id="compSunGrad" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#FFF8D2"/>
            <stop offset="60%" stop-color="#FFCA4B"/>
            <stop offset="100%" stop-color="#F59E0B"/>
          </radialGradient>
        </defs>
        <g stroke="#FFB648" stroke-width="1.8" stroke-linecap="round">
          <line x1="14" y1="2.2" x2="14" y2="4.6"/>
          <line x1="14" y1="23.4" x2="14" y2="25.8"/>
          <line x1="2.2" y1="14" x2="4.6" y2="14"/>
          <line x1="23.4" y1="14" x2="25.8" y2="14"/>
          <line x1="5.7" y1="5.7" x2="7.4" y2="7.4"/>
          <line x1="20.6" y1="20.6" x2="22.3" y2="22.3"/>
          <line x1="22.3" y1="5.7" x2="20.6" y2="7.4"/>
          <line x1="7.4" y1="20.6" x2="5.7" y2="22.3"/>
        </g>
        <circle cx="14" cy="14" r="6.2" fill="url(#compSunGrad)"/>
      </svg>`;
  }
  if (period === 'evening') {
    return `
      <svg viewBox="0 0 28 28" aria-hidden="true">
        <defs>
          <linearGradient id="compMoonGrad" x1="20%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stop-color="#EDE9FF"/>
            <stop offset="100%" stop-color="#9C9BFF"/>
          </linearGradient>
        </defs>
        <path d="M 19.6 17.8 A 7.6 7.6 0 0 1 10.2 8.4 A 7.2 7.2 0 1 0 19.6 17.8 Z" fill="url(#compMoonGrad)"/>
        <circle cx="19.5" cy="7.8" r="1.4" fill="#E6E4FF"/>
      </svg>`;
  }
  return `
    <svg viewBox="0 0 28 28" aria-hidden="true">
      <defs>
        <linearGradient id="compBedGrad" x1="20%" y1="15%" x2="85%" y2="85%">
          <stop offset="0%" stop-color="#D8FFF8"/>
          <stop offset="100%" stop-color="#4FD1C5"/>
        </linearGradient>
      </defs>
      <path d="M 18.8 18.2 A 6.8 6.8 0 0 1 10.2 9.2 A 6.5 6.5 0 1 0 18.8 18.2 Z" fill="url(#compBedGrad)"/>
      <path d="M 18.5 5.2 L 19.3 7.4 L 21.5 8.2 L 19.3 9 L 18.5 11.2 L 17.7 9 L 15.5 8.2 L 17.7 7.4 Z" fill="#A5F3EB"/>
    </svg>`;
}

function getLast7Days() {
  const days = [];
  const todayKey = state.dateKey;
  const locale = state.prefs.selectedLanguage || 'en';
  const recMap = new Map((state.streakRecords || []).map((r) => [r.dateKey, r]));
  const base = new Date(state.now);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${day}`;
    let label = day;
    try {
      label = new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(d);
    } catch { /* fallback */ }
    const rec = recMap.get(key) || {};
    days.push({
      key,
      label,
      isToday: key === todayKey,
      morning: !!(rec.morningDone || rec.morningCompleted),
      evening: !!(rec.eveningDone || rec.eveningCompleted),
      bedtime: !!(rec.bedtimeDone || rec.bedtimeCompleted),
    });
  }
  return days;
}

export function renderHomeScreen(main) {
  cleanupHomeListeners();
  main.className = 'app-main screen--home';
  const lang = state.prefs.selectedLanguage;
  const moon = getMoonInfo(state.now, state.prefs.hijriDateCorrectionDays || 0, t);
  const stats = computeDailyStats(state.streakRecords, state.dailyProgressList);
  const salahStats = computeSalahStats(state.dailyProgressList, state.afterSalahStructure);
  const period = state.period || 'morning';

  const meta = {
    morning: {
      title: t('morning_title', 'Morning Dhikr'),
      subtitle: t('morning_subtitle', 'Recite from Fajr prayer until Sunrise'),
      badge: t('now_morning', 'Now · Morning'),
      icon: ICONS.sun(),
      cardIcon: renderCompanionOrbIcon('morning'),
      color: 'var(--streak-morning)',
    },
    evening: {
      title: t('evening_title', 'Evening Dhikr'),
      subtitle: t('evening_subtitle', 'Recite from Asr until Maghrib'),
      badge: t('now_evening', 'Now · Evening'),
      icon: ICONS.moon(),
      cardIcon: renderCompanionOrbIcon('evening'),
      color: 'var(--streak-evening)',
    },
    bedtime: {
      title: t('bedtime_title', 'Before bed'),
      subtitle: t('bedtime_subtitle', 'Recite before Sleep'),
      badge: t('now_bedtime', 'Now · Before bed'),
      icon: ICONS.sparkles(),
      cardIcon: renderCompanionOrbIcon('bedtime'),
      color: 'var(--streak-bedtime)',
    },
  };

  const progressMap = {
    morning: periodProgress('morning'),
    evening: periodProgress('evening'),
    bedtime: periodProgress('bedtime'),
  };

  const activeMeta = meta[period] || meta.morning;
  const activeProg = progressMap[period] || progressMap.morning;
  const activeDone = activeProg.total > 0 && activeProg.done >= activeProg.total;
  const ctaLabel = activeDone
    ? t('completed_btn', 'Completed')
    : activeProg.done > 0
      ? t('continue', 'Continue')
      : t('start', 'Start');

  const companionOrder = ['morning', 'evening', 'bedtime'].filter((k) => k !== period);
  const weekDays = getLast7Days();
  const pinnedItem = state.prefs.pinnedHomeDhikrId ? state.dhikrsById.get(state.prefs.pinnedHomeDhikrId) : null;

  const morningShort = t('cat_morning', 'Morning');
  const eveningShort = t('cat_evening', 'Evening');
  const bedtimeShort = t('cat_bedtime', 'Bedtime');
  const afterSalahLabel = t('after_salah_title', 'After salah');
  const longestDayLabel = t('longest_day_streak', 'Longest Day Streak');
  const historyLabel = t('history', 'History');
  const moreDhikrLabel = t('more_dhikr', 'More dhikr');
  const bookmarksCountSub = state.bookmarks.size === 1
    ? t('bookmarks_subtitle_one', '1 saved remembrance')
    : tf('bookmarks_subtitle_many', '{0} saved remembrances', state.bookmarks.size);
  const collectionsSub = tf('collections_subtitle_fmt', '{0} folders · {1} custom', state.customFolders.length, state.customDhikrs.length);

  main.innerHTML = `
    <header class="home-topbar">
      <button type="button" class="icon-btn" data-nav="#/settings" aria-label="${escapeHtml(t('settings', 'Settings'))}" title="${escapeHtml(t('settings', 'Settings'))}">
        ${ICONS.menu()}
      </button>
      <div class="home-clock-pill" id="home-live-clock" aria-label="${escapeHtml(t('current_datetime_label', 'Current date and time'))}">
        ${ICONS.clock()}
        <span>${escapeHtml(formatLiveDateTime(new Date()))}</span>
      </div>
    </header>

    <div class="stack" style="gap:1.05rem">
      <!-- HeroNowCard -->
      <button type="button" class="home-hero" data-nav="#/reader/${period}">
        <div class="home-hero__top">
          <span class="home-hero__badge">
            ${activeMeta.icon}
            <span>${escapeHtml(activeMeta.badge)}</span>
          </span>
          ${renderProgressRing({
            current: activeProg.done,
            target: Math.max(1, activeProg.total),
            size: 48,
            stroke: 4.5,
            label: activeDone ? '✓' : `${activeProg.done}/${activeProg.total}`,
            color: '#FFE6A3',
          })}
        </div>
        <div class="home-hero__body">
          <div style="min-width:0;flex:1">
            <h1 class="home-hero__title">${escapeHtml(activeMeta.title)}</h1>
            <p class="home-hero__sub">${escapeHtml(activeMeta.subtitle)}</p>
            <p class="home-hero__lunar">${escapeHtml(moon.formattedDate)} · ${escapeHtml(moon.phaseName)}</p>
            <span class="home-hero__cta">
              <span>${escapeHtml(ctaLabel)}</span>
              ${ICONS.chevronRight()}
            </span>
          </div>
          ${renderHeroOrb(period, moon.phaseFraction)}
        </div>
      </button>

      ${pinnedItem ? `
        <button type="button" class="glass-card glass-card--interactive" data-nav="${pinnedItem.hisnulCategoryId ? `#/reader/hisnul?hisnul=${encodeURIComponent(pinnedItem.hisnulCategoryId)}&dhikr=${encodeURIComponent(pinnedItem.id)}` : `#/reader/${pinnedItem.category}?dhikr=${encodeURIComponent(pinnedItem.id)}`}">
          <div class="section-label">${escapeHtml(t('daily_pin_label', 'Daily Pin'))}</div>
          <div style="font-weight:700;margin-bottom:0.25rem;color:var(--header-color)">${escapeHtml(localizedTitle(pinnedItem, lang))}</div>
          <div class="arabic-text" style="font-size:20px;line-height:1.7">${escapeHtml(pinnedItem.arabic.slice(0, 120))}${pinnedItem.arabic.length > 120 ? '…' : ''}</div>
        </button>` : ''}

      <!-- CompanionDhikrCard rows (matching Android vertical stacked glass cards) -->
      <section class="stack" style="gap:0.65rem" aria-label="${escapeHtml(t('other_daily_sessions', 'Other daily sessions'))}">
        ${companionOrder.map((key) => {
          const m = meta[key];
          const p = progressMap[key];
          const done = p.total > 0 && p.done >= p.total;
          return `
            <button type="button" class="glass-card glass-card--interactive companion-card" data-nav="#/reader/${key}">
              <span class="companion-card__icon" style="color:${m.color}">${m.cardIcon}</span>
              <span class="companion-card__body">
                <div class="companion-card__title">${escapeHtml(m.title)}</div>
                <div class="companion-card__sub">${escapeHtml(m.subtitle)}</div>
              </span>
              ${renderProgressRing({
                current: p.done,
                target: Math.max(1, p.total),
                size: 42,
                stroke: 4,
                label: done ? '✓' : `${p.done}`,
                sub: done ? '' : `/${p.total}`,
                color: m.color,
              })}
              <span class="companion-card__chev">${ICONS.chevronRight()}</span>
            </button>`;
        }).join('')}
      </section>

      <!-- YourWeekStreakSection -->
      <section aria-label="${escapeHtml(t('your_week_streak', 'Your week streak'))}">
        <div class="streak-section-head">
          <h2 class="home-section-heading" style="margin:0">${escapeHtml(t('your_week', 'Your week'))}</h2>
          <div class="streak-pills">
            <button type="button" class="streak-pill" data-nav="#/history" aria-label="${escapeHtml(t('streak_history_title', 'Streak History'))}">
              <span style="color:var(--streak-morning);display:inline-flex">${ICONS.flame()}</span>
              <span>${stats.currentStreak}d</span>
              <span style="color:var(--accent);display:inline-flex;margin-inline-start:0.25rem">${ICONS.trophy()}</span>
              <span>${stats.longestStreak}d</span>
            </button>
          </div>
        </div>

        <div class="glass-card week-streak-card">
          <button type="button" class="week-card-trigger" data-nav="#/history" aria-label="${escapeHtml(t('streak_history_title', 'Streak History'))}">
            <div class="week-card" style="padding:0">
              <div class="week-days">
                ${weekDays.map((d) => `
                  <div class="week-day ${d.isToday ? 'is-today' : ''}">
                    <span class="week-day__label">${escapeHtml(d.label)}</span>
                    <div class="week-dots">
                      <span class="streak-dot ${d.morning ? 'is-morning' : ''}" title="${escapeHtml(morningShort)}"></span>
                      <span class="streak-dot ${d.evening ? 'is-evening' : ''}" title="${escapeHtml(eveningShort)}"></span>
                      <span class="streak-dot ${d.bedtime ? 'is-bedtime' : ''}" title="${escapeHtml(bedtimeShort)}"></span>
                    </div>
                  </div>`).join('')}
              </div>
              <span class="companion-card__chev">${ICONS.chevronRight()}</span>
            </div>
          </button>
          <div class="week-legend" style="display:flex;align-items:center;justify-content:space-between">
            <div style="display:flex;flex-wrap:wrap;gap:0.75rem">
              <span class="legend-item"><span class="streak-dot is-morning"></span><span>${escapeHtml(morningShort)}</span></span>
              <span class="legend-item"><span class="streak-dot is-evening"></span><span>${escapeHtml(eveningShort)}</span></span>
              <span class="legend-item"><span class="streak-dot is-bedtime"></span><span>${escapeHtml(bedtimeShort)}</span></span>
            </div>
            <button type="button" class="btn btn--ghost" data-nav="#/history" style="font-size:0.76rem;padding:0.2rem 0.5rem;color:var(--accent)">
              <span>${escapeHtml(historyLabel)}</span>${ICONS.chevronRight()}
            </button>
          </div>
        </div>
      </section>

      <!-- MoreDhikrSection (grouped GlassCard list matching MoreRow in HomeScreen.kt) -->
      <section aria-label="${escapeHtml(moreDhikrLabel)}">
        <h2 class="home-section-heading">${escapeHtml(moreDhikrLabel)}</h2>
        <div class="glass-card menu-group-card">
          <button type="button" class="menu-row" data-nav="#/reader/after_salah">
            <span class="menu-row__icon">${ICONS.hands()}</span>
            <span class="menu-row__body">
              <div class="menu-row__title">${escapeHtml(afterSalahLabel)}</div>
              <div class="menu-row__sub">${escapeHtml(t('after_salah_subtitle', 'After every obligatory prayer'))}</div>
            </span>
            <span class="menu-row__chev">${ICONS.chevronRight()}</span>
          </button>

          <button type="button" class="menu-row" data-nav="#/more">
            <span class="menu-row__icon" style="color:var(--streak-evening)">${ICONS.menuBook()}</span>
            <span class="menu-row__body">
              <div class="menu-row__title">${escapeHtml(t('more_adhkar_title', 'More Adhkar'))}</div>
              <div class="menu-row__sub">${escapeHtml(t('more_adhkar_subtitle', 'Travel, Umrah, Hajj, Wellness & more'))}</div>
            </span>
            <span class="menu-row__chev">${ICONS.chevronRight()}</span>
          </button>

          <button type="button" class="menu-row" data-nav="#/bookmarks">
            <span class="menu-row__icon" style="color:var(--accent)">${ICONS.bookmark(true)}</span>
            <span class="menu-row__body">
              <div class="menu-row__title">${escapeHtml(t('bookmarks_title', 'Bookmarked dhikrs'))}</div>
              <div class="menu-row__sub">${escapeHtml(bookmarksCountSub)}</div>
            </span>
            <span class="menu-row__chev">${ICONS.chevronRight()}</span>
          </button>

          <button type="button" class="menu-row" data-nav="#/collections">
            <span class="menu-row__icon" style="color:var(--streak-bedtime)">${ICONS.folderPlus()}</span>
            <span class="menu-row__body">
              <div class="menu-row__title">${escapeHtml(t('collections_screen_title', 'Custom & collections'))}</div>
              <div class="menu-row__sub">${escapeHtml(collectionsSub)}</div>
            </span>
            <span class="menu-row__chev">${ICONS.chevronRight()}</span>
          </button>
        </div>
      </section>

      <div style="text-align:center;font-size:0.78rem;color:var(--text-muted);padding:0.25rem 0 0.5rem">
        <a href="../" style="text-decoration:underline">← ${escapeHtml(t('back_to_sadaqah_apps', 'Back to Sadaqah Apps'))}</a>
        · <a href="#/about" style="text-decoration:underline">${escapeHtml(t('about', 'About'))}</a>
        · <a href="#/license" style="text-decoration:underline">${escapeHtml(t('license_short', 'ISL-C 1.2'))}</a>
      </div>
    </div>`;

  hydrateMoonCanvases(main);

  main.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => navigate(el.dataset.nav));
  });

  // Refresh live clock pill every 15s (mirrors HomeTopBar in HomeScreen.kt)
  clockTimer = setInterval(() => {
    const span = main.querySelector('#home-live-clock span');
    if (span) span.textContent = formatLiveDateTime(new Date());
  }, 15000);
}
