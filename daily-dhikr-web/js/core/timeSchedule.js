/**
 * Prayer-time-based Dhikr availability schedule reusing salahTimeCalculator.js:
 * - Morning (Day):   Fajr - 30 min  -> Asr
 * - Evening (Night): Asr            -> Maghrib + 60 min
 * - Bedtime (Night): Maghrib + 60m  -> Next Fajr - 30 min
 *
 * Bedtime date-rollover:
 * - After Maghrib + 60 min until midnight -> attributed to the current calendar day.
 * - After midnight until next Fajr - 30m  -> still attributed to the previous calendar day.
 */
import { calculatePrayerTimesForDay } from './salahTimeCalculator.js';

export const MORNING_LEAD_MINUTES = 30;
export const EVENING_TAIL_MINUTES = 60;

const MS_PER_MINUTE = 60000;

function getPrayerTimes(year, month, day, options = {}) {
  if (typeof options.prayerTimesProvider === 'function') {
    return options.prayerTimesProvider({ year, month, day });
  }
  return calculatePrayerTimesForDay({
    year,
    month,
    day,
    latitude: options.latitude ?? null,
    longitude: options.longitude ?? null,
    tzTable: options.tzTable || {},
    tzOffsetHours: options.tzOffsetHours ?? null,
  });
}

function addLocalDays(year, month, day, deltaDays) {
  const dt = new Date(year, month - 1, day + deltaDays, 12, 0, 0, 0);
  return {
    year: dt.getFullYear(),
    month: dt.getMonth() + 1,
    day: dt.getDate(),
  };
}

export function getDhikrAvailabilityWindow(date = new Date(), options = {}) {
  const t = date.getTime();
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();

  const calendarDateKey = todayDateKey(date);
  const prevDateKey = shiftDateKey(calendarDateKey, -1);

  const prevParts = addLocalDays(y, m, d, -1);
  const nextParts = addLocalDays(y, m, d, 1);

  const prevTimes = getPrayerTimes(prevParts.year, prevParts.month, prevParts.day, options);
  const todayTimes = getPrayerTimes(y, m, d, options);
  const nextTimes = getPrayerTimes(nextParts.year, nextParts.month, nextParts.day, options);

  const prevEveningStartMs = prevTimes.asrMs;
  const prevBedtimeStartMs = prevTimes.maghribMs + EVENING_TAIL_MINUTES * MS_PER_MINUTE;
  const morningStartMs = todayTimes.fajrMs - MORNING_LEAD_MINUTES * MS_PER_MINUTE;
  const eveningStartMs = todayTimes.asrMs;
  const bedtimeStartMs = todayTimes.maghribMs + EVENING_TAIL_MINUTES * MS_PER_MINUTE;
  const nextMorningStartMs = nextTimes.fajrMs - MORNING_LEAD_MINUTES * MS_PER_MINUTE;

  const boundaries = {
    prevEveningStartMs,
    prevBedtimeStartMs,
    morningStartMs,
    eveningStartMs,
    bedtimeStartMs,
    nextMorningStartMs,
  };

  // Edge case: extreme high-latitude summer where yesterday's Maghrib + 60m crosses midnight.
  if (t < prevBedtimeStartMs) {
    return {
      period: 'evening',
      windowStartMs: prevEveningStartMs,
      windowEndMs: prevBedtimeStartMs,
      calendarDateKey,
      effectiveDateKey: prevDateKey,
      isPreviousDayBedtime: false,
      boundaries,
    };
  }

  // Post-midnight continuation of previous night's bedtime window until Fajr - 30 min.
  if (t < morningStartMs) {
    return {
      period: 'bedtime',
      windowStartMs: prevBedtimeStartMs,
      windowEndMs: morningStartMs,
      calendarDateKey,
      effectiveDateKey: prevDateKey,
      isPreviousDayBedtime: true,
      boundaries,
    };
  }

  // Morning window: Fajr - 30 min until Asr.
  if (t < eveningStartMs) {
    return {
      period: 'morning',
      windowStartMs: morningStartMs,
      windowEndMs: eveningStartMs,
      calendarDateKey,
      effectiveDateKey: calendarDateKey,
      isPreviousDayBedtime: false,
      boundaries,
    };
  }

  // Evening window: Asr until Maghrib + 60 min.
  if (t < bedtimeStartMs) {
    return {
      period: 'evening',
      windowStartMs: eveningStartMs,
      windowEndMs: bedtimeStartMs,
      calendarDateKey,
      effectiveDateKey: calendarDateKey,
      isPreviousDayBedtime: false,
      boundaries,
    };
  }

  // Bedtime window starting today after Maghrib + 60 min until next Fajr - 30 min.
  return {
    period: 'bedtime',
    windowStartMs: bedtimeStartMs,
    windowEndMs: nextMorningStartMs,
    calendarDateKey,
    effectiveDateKey: calendarDateKey,
    isPreviousDayBedtime: false,
    boundaries,
  };
}

export function currentPeriodFor(date = new Date(), options = {}) {
  return getDhikrAvailabilityWindow(date, options).period;
}

/**
 * Returns the dateKey used for completion tracking and streak attribution for a category.
 * Bedtime completions after midnight (before Fajr - 30 min) count toward the previous day.
 */
export function dateKeyForCategory(category, date = new Date(), options = {}) {
  if (category === 'bedtime') {
    const win = getDhikrAvailabilityWindow(date, options);
    if (win.period === 'bedtime' && win.isPreviousDayBedtime) {
      return win.effectiveDateKey;
    }
  }
  return todayDateKey(date);
}

export function isDayForPeriod(period) {
  return period === 'morning';
}

export function effectiveIsDay(appearanceMode, period) {
  if (appearanceMode === 'day') return true;
  if (appearanceMode === 'night') return false;
  return isDayForPeriod(period);
}

export function todayDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return todayDateKey(dt);
}
