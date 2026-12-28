/**
 * StreakHistoryScreen — Daily Dhikr & After-Salah stats and traditional 7-column
 * monthly calendars (General Adhkar vs After-Salah).
 */
import { state, t, tf } from '../state/store.js';
import { computeDailyStats, computeSalahStats } from '../core/achievements.js';
import { shiftDateKey, todayDateKey } from '../core/timeSchedule.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

const SALAH_PRAYERS = [
  { id: 'fajr', titleKey: 'salah_fajr', defaultTitle: 'Fajr' },
  { id: 'dhuhr', titleKey: 'salah_dhuhr', defaultTitle: 'Dhuhr' },
  { id: 'asr', titleKey: 'salah_asr', defaultTitle: 'Asr' },
  { id: 'maghrib', titleKey: 'salah_maghrib', defaultTitle: 'Maghrib' },
  { id: 'isha', titleKey: 'salah_isha', defaultTitle: 'Isha' },
];

const SALAH_PRAYER_ROWS = [
  SALAH_PRAYERS.slice(0, 3),
  SALAH_PRAYERS.slice(3, 5),
];

function getLocalizedWeekdays(locale = 'en') {
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const labels = [];
  for (let i = 0; i < 7; i++) {
    // Jan 7, 2024 is Sunday
    labels.push(fmt.format(new Date(2024, 0, 7 + i)));
  }
  return labels;
}

function getLocalizedMonthYear(year, month, locale = 'en') {
  try {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(year, month, 1));
  } catch {
    return `${year}-${String(month + 1).padStart(2, '0')}`;
  }
}

export function renderSalahCalendarDotsHtml(completedSet) {
  const count = completedSet ? completedSet.size : 0;
  const doneLabel = t('completed_btn', 'Completed');
  const incompleteLabel = t('status_incomplete', 'Incomplete');
  const rowsHtml = SALAH_PRAYER_ROWS.map((row) => {
    const dotsHtml = row.map(({ id, titleKey, defaultTitle }) => {
      const label = t(titleKey, defaultTitle);
      const done = !!(completedSet && completedSet.has(id));
      const cls = done ? `cal-dot is-${id}` : 'cal-dot cal-dot--salah-hollow';
      const status = done ? doneLabel : incompleteLabel;
      return `<span class="${cls}" data-prayer="${id}" title="${escapeHtml(`${label}: ${status}`)}" aria-label="${escapeHtml(`${label}: ${status}`)}"></span>`;
    }).join('');
    return `<span class="cal-dots">${dotsHtml}</span>`;
  }).join('');
  return `<span class="cal-salah-dots" aria-label="${escapeHtml(tf('prayers_completed_aria', '{0} of 5 prayers completed', count))}">${rowsHtml}</span>`;
}

export function getSalahWeekDays(refDate, todayKey, perDate, locale = 'en') {
  const weekdays = getLocalizedWeekdays(locale);
  const startOffset = -refDate.getDay(); // Sunday of current week -> Saturday
  return weekdays.map((label, i) => {
    const dateKey = shiftDateKey(todayKey, startOffset + i);
    const completedSet = perDate.get(dateKey);
    return {
      label,
      dateKey,
      isToday: dateKey === todayKey,
      completedSet,
    };
  });
}

export function shiftYearMonth(year, month, delta) {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

export function buildCalendarMonth(year, month, locale = 'en') {
  const firstDay = new Date(year, month, 1);
  const firstWeekday = firstDay.getDay(); // 0 = Sun .. 6 = Sat
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mm = String(month + 1).padStart(2, '0');
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dd = String(day).padStart(2, '0');
    cells.push({
      day,
      dateKey: `${year}-${mm}-${dd}`,
    });
  }
  return {
    year,
    month,
    label: getLocalizedMonthYear(year, month, locale),
    firstWeekday,
    daysInMonth,
    cells,
  };
}

function isFutureMonth(year, month, refDate = new Date()) {
  return year > refDate.getFullYear() || (year === refDate.getFullYear() && month >= refDate.getMonth());
}

export function renderStreakHistoryScreen(main) {
  main.className = 'app-main app-main--narrow screen--progress';
  const today = todayDateKey(state.now);
  const refNow = state.now || new Date();
  const locale = state.prefs.selectedLanguage || 'en';

  let dailyCalYear = refNow.getFullYear();
  let dailyCalMonth = refNow.getMonth();
  let salahCalYear = refNow.getFullYear();
  let salahCalMonth = refNow.getMonth();

  const draw = () => {
    const daily = computeDailyStats(state.streakRecords, state.dailyProgressList);
    const salah = computeSalahStats(state.dailyProgressList, state.afterSalahStructure);
    const recMap = new Map(state.streakRecords.map((r) => [r.dateKey, r]));
    const weekdays = getLocalizedWeekdays(locale);
    const salahWeek = getSalahWeekDays(refNow, today, salah.perDate, locale);

    const dailyCal = buildCalendarMonth(dailyCalYear, dailyCalMonth, locale);
    const salahCal = buildCalendarMonth(salahCalYear, salahCalMonth, locale);
    const dailyNextDisabled = isFutureMonth(dailyCalYear, dailyCalMonth, refNow);
    const salahNextDisabled = isFutureMonth(salahCalYear, salahCalMonth, refNow);

    const morningLabel = t('cat_morning', 'Morning');
    const eveningLabel = t('cat_evening', 'Evening');
    const bedtimeLabel = t('cat_bedtime', 'Bedtime');
    const doneLabel = t('completed_btn', 'Completed');
    const incompleteLabel = t('status_incomplete', 'Incomplete');
    const prevMonthLabel = t('previous_month', 'Previous month');
    const nextMonthLabel = t('next_month', 'Next month');

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('streak_history_title', 'Streak History'))}</h1>
          <p class="top-bar__subtitle">${escapeHtml(t('streak_history_web_sub', 'Daily Dhikr & After-Salah tracking'))}</p>
        </div>
        <button type="button" class="btn btn--sm" data-nav="#/achievements">${ICONS.trophy()}<span>${escapeHtml(t('badges_btn', 'Badges'))}</span></button>
      </header>

      <p class="section-label">${escapeHtml(t('daily_dhikr_periods_label', 'Daily Dhikr (Morning · Evening · Bedtime)'))}</p>
      <div class="grid-3" style="margin-bottom:0.75rem">
        <div class="glass-card stat-card"><div class="stat-card__value">${daily.currentStreak}</div><div class="stat-card__label">${escapeHtml(t('current_streak', 'Current streak'))}</div></div>
        <div class="glass-card stat-card"><div class="stat-card__value">${daily.longestStreak}</div><div class="stat-card__label">${escapeHtml(t('longest_streak', 'Longest streak'))}</div></div>
        <div class="glass-card stat-card"><div class="stat-card__value">${daily.perfectDays}</div><div class="stat-card__label">${escapeHtml(t('perfect_days_label', 'Perfect Days'))}</div></div>
      </div>

      <!-- Daily Dhikr Monthly Calendar (7-column Sun–Sat) -->
      <section class="glass-card cal-card" aria-label="${escapeHtml(t('daily_cal_aria', 'Daily Dhikr Monthly Calendar'))}" style="margin-bottom:1.1rem">
        <div class="cal-header">
          <button type="button" class="cal-nav-btn" data-cal="daily" data-dir="-1" aria-label="${escapeHtml(prevMonthLabel)}" title="${escapeHtml(prevMonthLabel)}"><span class="flip-rtl">${ICONS.back()}</span></button>
          <div class="cal-header__month" id="daily-cal-label">${escapeHtml(dailyCal.label)}</div>
          <button type="button" class="cal-nav-btn" data-cal="daily" data-dir="1" ${dailyNextDisabled ? 'disabled' : ''} aria-label="${escapeHtml(nextMonthLabel)}" title="${escapeHtml(nextMonthLabel)}">${ICONS.chevronRight()}</button>
        </div>
        <div class="cal-weekdays">
          ${weekdays.map((w) => `<div class="cal-weekday">${escapeHtml(w)}</div>`).join('')}
        </div>
        <div class="cal-grid" id="daily-cal-grid">
          ${dailyCal.cells.map((cell) => {
            if (!cell) return '<div class="cal-cell cal-cell--empty" aria-hidden="true"></div>';
            const rec = recMap.get(cell.dateKey);
            const mDone = !!(rec && (rec.morningDone || rec.morningCompleted));
            const eDone = !!(rec && (rec.eveningDone || rec.eveningCompleted));
            const bDone = !!(rec && (rec.bedtimeDone || rec.bedtimeCompleted));
            return `
              <div class="cal-cell ${cell.dateKey === today ? 'is-today' : ''}" data-date="${cell.dateKey}">
                <span class="cal-cell__day">${cell.day}</span>
                <span class="cal-dots">
                  <span class="cal-dot ${mDone ? 'is-morning' : ''}" title="${escapeHtml(morningLabel)}"></span>
                  <span class="cal-dot ${eDone ? 'is-evening' : ''}" title="${escapeHtml(eveningLabel)}"></span>
                  <span class="cal-dot ${bDone ? 'is-bedtime' : ''}" title="${escapeHtml(bedtimeLabel)}"></span>
                </span>
              </div>`;
          }).join('')}
        </div>
        <div class="week-legend">
          <span class="legend-item"><span class="streak-dot is-morning"></span><span>${escapeHtml(morningLabel)}</span></span>
          <span class="legend-item"><span class="streak-dot is-evening"></span><span>${escapeHtml(eveningLabel)}</span></span>
          <span class="legend-item"><span class="streak-dot is-bedtime"></span><span>${escapeHtml(bedtimeLabel)}</span></span>
        </div>
      </section>

      <p class="section-label">${escapeHtml(t('after_salah_prayers_label', 'After-Salah (Fajr · Dhuhr · Asr · Maghrib · Isha)'))}</p>
      <div class="grid-3" style="margin-bottom:0.75rem">
        <div class="glass-card stat-card"><div class="stat-card__value">${salah.currentStreak}</div><div class="stat-card__label">${escapeHtml(t('current_streak', 'Current streak'))}</div></div>
        <div class="glass-card stat-card"><div class="stat-card__value">${salah.all5Days}</div><div class="stat-card__label">${escapeHtml(t('all_5_days_label', 'All 5 Days'))}</div></div>
        <div class="glass-card stat-card"><div class="stat-card__value">${salah.totalSalahDhikrs}</div><div class="stat-card__label">${escapeHtml(t('salah_dhikrs_label', 'Salah Dhikrs'))}</div></div>
      </div>

      <!-- After-Salah Weekly Strip Card (matching Android After-Salah Streak card) -->
      <section class="glass-card cal-card salah-week-card" aria-label="${escapeHtml(t('salah_week_aria', 'After-Salah Weekly Progress'))}" style="margin-bottom:0.75rem">
        <div class="salah-week-days" id="salah-week-grid">
          ${salahWeek.map((d) => `
            <div class="salah-week-day ${d.isToday ? 'is-today' : ''}" data-week-date="${d.dateKey}">
              <span class="salah-week-day__label">${escapeHtml(d.label)}</span>
              <div class="salah-week-dots">
                ${SALAH_PRAYERS.map(({ id, titleKey, defaultTitle }) => {
                  const pLabel = t(titleKey, defaultTitle);
                  const done = !!(d.completedSet && d.completedSet.has(id));
                  return `<span class="salah-week-dot ${done ? `is-${id}` : 'is-hollow'}" title="${escapeHtml(`${pLabel}: ${done ? doneLabel : incompleteLabel}`)}"></span>`;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        <div class="week-legend salah-legend">
          ${SALAH_PRAYERS.map(({ id, titleKey, defaultTitle }) => `
            <span class="legend-item"><span class="streak-dot is-${id}"></span><span>${escapeHtml(t(titleKey, defaultTitle))}</span></span>
          `).join('')}
        </div>
      </section>

      <!-- Separate After-Salah Monthly Calendar (7-column Sun–Sat, 3-over-2 per-prayer dots) -->
      <section class="glass-card cal-card salah-cal-card" aria-label="${escapeHtml(t('salah_cal_aria', 'After-Salah Monthly Calendar'))}" style="margin-bottom:1.1rem">
        <div class="cal-header salah-cal-header">
          <button type="button" class="cal-nav-btn salah-cal-nav-btn" data-cal="salah" data-dir="-1" aria-label="${escapeHtml(prevMonthLabel)}" title="${escapeHtml(prevMonthLabel)}"><span class="flip-rtl">${ICONS.back()}</span></button>
          <div class="cal-header__month" id="salah-cal-label">${escapeHtml(salahCal.label)}</div>
          <button type="button" class="cal-nav-btn salah-cal-nav-btn" data-cal="salah" data-dir="1" ${salahNextDisabled ? 'disabled' : ''} aria-label="${escapeHtml(nextMonthLabel)}" title="${escapeHtml(nextMonthLabel)}">${ICONS.chevronRight()}</button>
        </div>
        <div class="cal-weekdays">
          ${weekdays.map((w) => `<div class="cal-weekday">${escapeHtml(w)}</div>`).join('')}
        </div>
        <div class="cal-grid salah-cal-grid" id="salah-cal-grid">
          ${salahCal.cells.map((cell) => {
            if (!cell) return '<div class="cal-cell cal-cell--empty" aria-hidden="true"></div>';
            const ps = salah.perDate.get(cell.dateKey);
            return `
              <div class="cal-cell cal-cell--salah ${cell.dateKey === today ? 'is-today' : ''}" data-salah-date="${cell.dateKey}">
                <span class="cal-cell__day">${cell.day}</span>
                ${renderSalahCalendarDotsHtml(ps)}
              </div>`;
          }).join('')}
        </div>
      </section>
    `;

    main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));
    main.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
    main.querySelectorAll('[data-cal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.dir);
        if (btn.dataset.cal === 'daily') {
          const next = shiftYearMonth(dailyCalYear, dailyCalMonth, delta);
          dailyCalYear = next.year;
          dailyCalMonth = next.month;
        } else {
          const next = shiftYearMonth(salahCalYear, salahCalMonth, delta);
          salahCalYear = next.year;
          salahCalMonth = next.month;
        }
        draw();
      });
    });
  };

  draw();
}
