/**
 * StreakHistoryScreen — Daily Dhikr & After-Salah stats and traditional 7-column
 * monthly calendars (General Adhkar vs After-Salah).
 */
import { state, t } from '../state/store.js';
import { computeDailyStats, computeSalahStats } from '../core/achievements.js';
import { shiftDateKey, todayDateKey } from '../core/timeSchedule.js';
import { goBack, navigate } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SALAH_PRAYERS = [
  { id: 'fajr', label: 'Fajr' },
  { id: 'dhuhr', label: 'Dhuhr' },
  { id: 'asr', label: 'Asr' },
  { id: 'maghrib', label: 'Maghrib' },
  { id: 'isha', label: 'Isha' },
];

const SALAH_PRAYER_ROWS = [
  SALAH_PRAYERS.slice(0, 3),
  SALAH_PRAYERS.slice(3, 5),
];

export function renderSalahCalendarDotsHtml(completedSet) {
  const count = completedSet ? completedSet.size : 0;
  const rowsHtml = SALAH_PRAYER_ROWS.map((row) => {
    const dotsHtml = row.map(({ id, label }) => {
      const done = !!(completedSet && completedSet.has(id));
      const cls = done ? `cal-dot is-${id}` : 'cal-dot cal-dot--salah-hollow';
      const status = done ? 'Completed' : 'Incomplete';
      return `<span class="${cls}" data-prayer="${id}" title="${label}: ${status}" aria-label="${label}: ${status}"></span>`;
    }).join('');
    return `<span class="cal-dots">${dotsHtml}</span>`;
  }).join('');
  return `<span class="cal-salah-dots" aria-label="${count} of 5 prayers completed">${rowsHtml}</span>`;
}

export function getSalahWeekDays(refDate, todayKey, perDate) {
  const startOffset = -refDate.getDay(); // Sunday of current week -> Saturday
  return WEEKDAYS.map((label, i) => {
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

export function buildCalendarMonth(year, month) {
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
    label: `${MONTH_NAMES[month]} ${year}`,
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

  let dailyCalYear = refNow.getFullYear();
  let dailyCalMonth = refNow.getMonth();
  let salahCalYear = refNow.getFullYear();
  let salahCalMonth = refNow.getMonth();

  const draw = () => {
    const daily = computeDailyStats(state.streakRecords, state.dailyProgressList);
    const salah = computeSalahStats(state.dailyProgressList, state.afterSalahStructure);
    const recMap = new Map(state.streakRecords.map((r) => [r.dateKey, r]));
    const salahWeek = getSalahWeekDays(refNow, today, salah.perDate);

    const dailyCal = buildCalendarMonth(dailyCalYear, dailyCalMonth);
    const salahCal = buildCalendarMonth(salahCalYear, salahCalMonth);
    const dailyNextDisabled = isFutureMonth(dailyCalYear, dailyCalMonth, refNow);
    const salahNextDisabled = isFutureMonth(salahCalYear, salahCalMonth, refNow);

    main.innerHTML = `
      <header class="top-bar">
        <button type="button" class="icon-btn" data-back aria-label="Back">${ICONS.back()}</button>
        <div class="top-bar__title-wrap">
          <h1 class="top-bar__title">${escapeHtml(t('streak_history', 'Streak History'))}</h1>
          <p class="top-bar__subtitle">Daily Dhikr &amp; After-Salah tracking</p>
        </div>
        <button type="button" class="btn btn--sm" data-nav="#/achievements">${ICONS.trophy()}<span>Badges</span></button>
      </header>

      <p class="section-label">Daily Dhikr (Morning · Evening · Bedtime)</p>
      <div class="grid-3" style="margin-bottom:0.75rem">
        <div class="glass-card stat-card"><div class="stat-card__value">${daily.currentStreak}</div><div class="stat-card__label">Current Streak</div></div>
        <div class="glass-card stat-card"><div class="stat-card__value">${daily.longestStreak}</div><div class="stat-card__label">Longest Streak</div></div>
        <div class="glass-card stat-card"><div class="stat-card__value">${daily.perfectDays}</div><div class="stat-card__label">Perfect Days</div></div>
      </div>

      <!-- Daily Dhikr Monthly Calendar (7-column Sun–Sat) -->
      <section class="glass-card cal-card" aria-label="Daily Dhikr Monthly Calendar" style="margin-bottom:1.1rem">
        <div class="cal-header">
          <button type="button" class="cal-nav-btn" data-cal="daily" data-dir="-1" aria-label="Previous month"><span class="flip-rtl">${ICONS.back()}</span></button>
          <div class="cal-header__month" id="daily-cal-label">${escapeHtml(dailyCal.label)}</div>
          <button type="button" class="cal-nav-btn" data-cal="daily" data-dir="1" ${dailyNextDisabled ? 'disabled' : ''} aria-label="Next month">${ICONS.chevronRight()}</button>
        </div>
        <div class="cal-weekdays">
          ${WEEKDAYS.map((w) => `<div class="cal-weekday">${w}</div>`).join('')}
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
                  <span class="cal-dot ${mDone ? 'is-morning' : ''}" title="Morning"></span>
                  <span class="cal-dot ${eDone ? 'is-evening' : ''}" title="Evening"></span>
                  <span class="cal-dot ${bDone ? 'is-bedtime' : ''}" title="Bedtime"></span>
                </span>
              </div>`;
          }).join('')}
        </div>
        <div class="week-legend">
          <span class="legend-item"><span class="streak-dot is-morning"></span><span>${escapeHtml(t('morning_short', 'Morning'))}</span></span>
          <span class="legend-item"><span class="streak-dot is-evening"></span><span>${escapeHtml(t('evening_short', 'Evening'))}</span></span>
          <span class="legend-item"><span class="streak-dot is-bedtime"></span><span>${escapeHtml(t('bedtime_short', 'Bedtime'))}</span></span>
        </div>
      </section>

      <p class="section-label">After-Salah (Fajr · Dhuhr · Asr · Maghrib · Isha)</p>
      <div class="grid-3" style="margin-bottom:0.75rem">
        <div class="glass-card stat-card"><div class="stat-card__value">${salah.currentStreak}</div><div class="stat-card__label">Current Streak</div></div>
        <div class="glass-card stat-card"><div class="stat-card__value">${salah.all5Days}</div><div class="stat-card__label">All 5 Days</div></div>
        <div class="glass-card stat-card"><div class="stat-card__value">${salah.totalSalahDhikrs}</div><div class="stat-card__label">Salah Dhikrs</div></div>
      </div>

      <!-- After-Salah Weekly Strip Card (matching Android After-Salah Streak card) -->
      <section class="glass-card cal-card salah-week-card" aria-label="After-Salah Weekly Progress" style="margin-bottom:0.75rem">
        <div class="salah-week-days" id="salah-week-grid">
          ${salahWeek.map((d) => `
            <div class="salah-week-day ${d.isToday ? 'is-today' : ''}" data-week-date="${d.dateKey}">
              <span class="salah-week-day__label">${d.label}</span>
              <div class="salah-week-dots">
                ${SALAH_PRAYERS.map(({ id, label }) => {
                  const done = !!(d.completedSet && d.completedSet.has(id));
                  return `<span class="salah-week-dot ${done ? `is-${id}` : 'is-hollow'}" title="${label}: ${done ? 'Completed' : 'Incomplete'}"></span>`;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        <div class="week-legend salah-legend">
          ${SALAH_PRAYERS.map(({ id, label }) => `
            <span class="legend-item"><span class="streak-dot is-${id}"></span><span>${label}</span></span>
          `).join('')}
        </div>
      </section>

      <!-- Separate After-Salah Monthly Calendar (7-column Sun–Sat, 3-over-2 per-prayer dots) -->
      <section class="glass-card cal-card salah-cal-card" aria-label="After-Salah Monthly Calendar" style="margin-bottom:1.1rem">
        <div class="cal-header salah-cal-header">
          <button type="button" class="cal-nav-btn salah-cal-nav-btn" data-cal="salah" data-dir="-1" aria-label="Previous Salah month"><span class="flip-rtl">${ICONS.back()}</span></button>
          <div class="cal-header__month" id="salah-cal-label">${escapeHtml(salahCal.label)}</div>
          <button type="button" class="cal-nav-btn salah-cal-nav-btn" data-cal="salah" data-dir="1" ${salahNextDisabled ? 'disabled' : ''} aria-label="Next Salah month">${ICONS.chevronRight()}</button>
        </div>
        <div class="cal-weekdays">
          ${WEEKDAYS.map((w) => `<div class="cal-weekday">${w}</div>`).join('')}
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
