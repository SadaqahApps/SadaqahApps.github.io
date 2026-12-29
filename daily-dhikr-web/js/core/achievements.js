/**
 * Port of AchievementCalculator.kt (34 Daily Dhikr badges) and
 * SalahAchievementCalculator.kt (46 After-Salah badges), matching all 80 PNGs in assets/badges/.
 */
import { shiftDateKey, todayDateKey } from './timeSchedule.js';
import { ui, uiFormat } from './i18n.js';

export function computeDailyStats(streakRecords, dailyProgress, refDate = new Date()) {
  const byDate = new Map();
  for (const r of Array.isArray(streakRecords) ? streakRecords : []) {
    if (!r || typeof r !== 'object' || typeof r.dateKey !== 'string' || !r.dateKey) continue;
    const prev = byDate.get(r.dateKey);
    if (prev) {
      byDate.set(r.dateKey, {
        ...prev,
        ...r,
        dateKey: r.dateKey,
        morningDone: !!(prev.morningDone || r.morningDone),
        eveningDone: !!(prev.eveningDone || r.eveningDone),
        bedtimeDone: !!(prev.bedtimeDone || r.bedtimeDone),
      });
    } else {
      byDate.set(r.dateKey, {
        ...r,
        dateKey: r.dateKey,
        morningDone: !!r.morningDone,
        eveningDone: !!r.eveningDone,
        bedtimeDone: !!r.bedtimeDone,
      });
    }
  }
  let morningTotal = 0;
  let eveningTotal = 0;
  let bedtimeTotal = 0;
  let perfectDays = 0;
  let activeDays = 0;
  let perfectStreak = 0;
  let longestPerfectStreak = 0;

  const activeDates = [];
  const perfectDates = new Set();
  for (const r of byDate.values()) {
    const anyDone = !!(r.morningDone || r.eveningDone || r.bedtimeDone);
    if (r.morningDone) morningTotal++;
    if (r.eveningDone) eveningTotal++;
    if (r.bedtimeDone) bedtimeTotal++;
    if (anyDone) {
      activeDays++;
      activeDates.push(r.dateKey);
    }
    if (r.morningDone && r.eveningDone && r.bedtimeDone) {
      perfectDays++;
      perfectDates.add(r.dateKey);
    }
  }
  activeDates.sort();

  const activeSet = new Set(activeDates);
  const today = todayDateKey(refDate);
  let currentStreak = 0;
  let cursor = activeSet.has(today) ? today : shiftDateKey(today, -1);
  while (activeSet.has(cursor)) {
    currentStreak++;
    cursor = shiftDateKey(cursor, -1);
  }

  let longestStreak = 0;
  let run = 0;
  let prev = null;
  for (const d of activeDates) {
    if (prev && shiftDateKey(prev, 1) === d) run++;
    else run = 1;
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  // Perfect streak
  const pSorted = [...perfectDates].sort();
  prev = null;
  run = 0;
  for (const d of pSorted) {
    if (prev && shiftDateKey(prev, 1) === d) run++;
    else run = 1;
    if (run > longestPerfectStreak) longestPerfectStreak = run;
    prev = d;
  }
  let pCursor = perfectDates.has(today) ? today : shiftDateKey(today, -1);
  while (perfectDates.has(pCursor)) {
    perfectStreak++;
    pCursor = shiftDateKey(pCursor, -1);
  }

  const totalSessions = morningTotal + eveningTotal + bedtimeTotal;
  const seenDailyProgress = new Set();
  let totalDhikrs = 0;
  for (const p of Array.isArray(dailyProgress) ? dailyProgress : []) {
    if (!p || typeof p !== 'object' || !p.completed) continue;
    if (typeof p.dateKey !== 'string' || !p.dateKey || p.dhikrId == null || p.dhikrId === '') continue;
    const dhikrId = String(p.dhikrId);
    if (dhikrId.includes('__')) continue;
    const progressKey = `${p.dateKey}::${dhikrId}`;
    if (seenDailyProgress.has(progressKey)) continue;
    seenDailyProgress.add(progressKey);
    totalDhikrs++;
  }
  const completedWeeks = Math.floor(longestStreak / 7);

  // Comeback: had an active date with >= 3 day gap before a later active date
  let hasComeback = false;
  for (let i = 1; i < activeDates.length; i++) {
    const gap = (new Date(activeDates[i]) - new Date(activeDates[i - 1])) / 86400000;
    if (gap >= 3) { hasComeback = true; break; }
  }

  return {
    morningTotal, eveningTotal, bedtimeTotal, totalSessions, totalDhikrs,
    activeDays, currentStreak, longestStreak, perfectDays, perfectStreak,
    longestPerfectStreak, completedWeeks, hasComeback,
  };
}

export function computeSalahStats(dailyProgress, afterSalahStructure, refDate = new Date()) {
  const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const perDate = new Map();
  const seenProgress = new Set();
  let totalSalahDhikrs = 0;

  for (const p of Array.isArray(dailyProgress) ? dailyProgress : []) {
    if (!p || typeof p !== 'object' || !p.completed) continue;
    if (typeof p.dateKey !== 'string' || !p.dateKey || p.dhikrId == null || p.dhikrId === '') continue;
    const dhikrId = String(p.dhikrId);
    if (!dhikrId.includes('__')) continue;
    const [, prayerId] = dhikrId.split('__');
    if (!prayers.includes(prayerId)) continue;
    const progressKey = `${p.dateKey}::${dhikrId}`;
    if (seenProgress.has(progressKey)) continue;
    seenProgress.add(progressKey);
    totalSalahDhikrs++;
    if (!perDate.has(p.dateKey)) perDate.set(p.dateKey, new Set());
    perDate.get(p.dateKey).add(prayerId);
  }

  const perPrayerDays = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
  const activeDates = [];
  const all5Dates = new Set();
  const fridayDates = new Set();

  for (const [dateKey, set] of perDate.entries()) {
    if (set.size > 0) activeDates.push(dateKey);
    for (const pr of set) perPrayerDays[pr]++;
    if (set.size === 5) all5Dates.add(dateKey);
    const [y, m, d] = dateKey.split('-').map(Number);
    if (new Date(y, m - 1, d).getDay() === 5 && set.size > 0) fridayDates.add(dateKey);
  }
  activeDates.sort();
  const activeSet = new Set(activeDates);
  const today = todayDateKey(refDate);

  let currentStreak = 0;
  let cursor = activeSet.has(today) ? today : shiftDateKey(today, -1);
  while (activeSet.has(cursor)) { currentStreak++; cursor = shiftDateKey(cursor, -1); }

  let longestStreak = 0, run = 0, prev = null;
  for (const d of activeDates) {
    run = prev && shiftDateKey(prev, 1) === d ? run + 1 : 1;
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  let longestAll5 = 0;
  run = 0; prev = null;
  for (const d of [...all5Dates].sort()) {
    run = prev && shiftDateKey(prev, 1) === d ? run + 1 : 1;
    if (run > longestAll5) longestAll5 = run;
    prev = d;
  }

  const maxIndividualPrayerDays = Math.max(...Object.values(perPrayerDays));
  const totalSessions = Object.values(perPrayerDays).reduce((a, b) => a + b, 0);

  return {
    perPrayerDays, totalSessions, totalSalahDhikrs,
    activeDays: activeDates.length, currentStreak, longestStreak,
    all5Days: all5Dates.size, longestAll5,
    fridayDays: fridayDates.size,
    maxIndividualPrayerDays,
    completedWeeks: Math.floor(longestStreak / 7),
    perDate,
    afterSalahStructure,
  };
}

function formatLocaleNum(n, lang) {
  try {
    return Number(n).toLocaleString(lang || 'en');
  } catch {
    return String(n);
  }
}

export function buildDailyBadges(stats, lang = 'en') {
  const tr = (key, fb) => ui(key, lang, fb);
  const tf = (key, fb, ...args) => uiFormat(key, lang, fb, ...args);
  const mk = (id, title, desc, img, current, target, group, groupTitle) => ({
    id, title, desc,
    icon: `./assets/badges/${img}.png`,
    current: Math.min(current, target),
    target,
    unlocked: current >= target,
    group,
    groupTitle,
  });

  const gStarter = tr('ach_sec_daily_starter', 'Starter & Early Steps');
  const gPerfect = tr('ach_sec_daily_special', 'Special Habits & Challenges');
  const gStreaks = tr('ach_sec_daily_streaks', 'Daily Consistency Streaks');
  const gWeeks = tr('ach_sec_daily_weekly', 'Weekly Steadfastness');
  const gVolume = tr('ach_sec_daily_volume', 'Total Dhikr Count');

  return [
    mk('first_steps', tr('ach_first_steps_t', 'First Steps'), tr('ach_first_steps_d', 'Complete your first daily dhikr session.'), 'badge_daily_first_steps', stats.totalSessions, 1, 'milestones', gStarter),
    mk('early_bird', tr('ach_early_bird_t', 'Early Bird'), tr('ach_early_bird_d', 'Complete Morning Dhikr.'), 'badge_daily_early_bird', stats.morningTotal, 1, 'milestones', gStarter),
    mk('evening_calm', tr('ach_evening_calm_t', 'Evening Calm'), tr('ach_evening_calm_d', 'Complete Evening Dhikr.'), 'badge_daily_evening_calm', stats.eveningTotal, 1, 'milestones', gStarter),
    mk('bedtime_peace', tr('ach_bedtime_peace_t', 'Bedtime Peace'), tr('ach_bedtime_peace_d', 'Complete Bedtime Dhikr.'), 'badge_daily_bedtime_peace', stats.bedtimeTotal, 1, 'milestones', gStarter),
    mk('comeback', tr('ach_comeback_t', 'Comeback'), tr('ach_comeback_d', 'Return and complete a session after a break.'), 'badge_daily_comeback', stats.hasComeback ? 1 : 0, 1, 'milestones', gStarter),
    mk('perfect_day', tr('ach_perfect_day_t', 'Perfect Day'), tr('ach_d_perfect_1', 'Morning, Evening & Bedtime completed in 1 day.'), 'badge_daily_perfect_day', stats.perfectDays, 1, 'perfect', gPerfect),
    mk('perfect_week', tr('ach_perfect_week_t', 'Perfect Week'), tr('ach_perfect_week_d', 'Complete all 3 sessions for 7 consecutive days.'), 'badge_daily_perfect_week', stats.longestPerfectStreak, 7, 'perfect', gPerfect),
    mk('perfect_month', tr('ach_perfect_month_t', 'Perfect Month'), tr('ach_perfect_month_d', 'Complete all 3 sessions for 30 consecutive days.'), 'badge_daily_perfect_month', stats.longestPerfectStreak, 30, 'perfect', gPerfect),
    mk('perfect_6m', tr('ach_perfect_6m_t', '6 Months Perfect'), tf('ach_d_perfect_fmt', 'Morning, Evening & Bedtime daily for {0} days.', 180), 'badge_daily_perfect_6m', stats.longestPerfectStreak, 180, 'perfect', gPerfect),
    mk('perfect_1y', tr('ach_perfect_1y_t', '1 Year Master'), tf('ach_d_perfect_fmt', 'Morning, Evening & Bedtime daily for {0} days.', 365), 'badge_daily_perfect_1y', stats.longestPerfectStreak, 365, 'perfect', gPerfect),
    ...[1, 3, 7, 14, 30, 60, 90, 180, 365].map((d) =>
      mk(
        `d_streak_${d}`,
        d === 1 ? tr('ach_unit_day_one', '1 Day') : tf('ach_unit_days_fmt', '{0} Days', d),
        d === 1 ? tr('ach_d_daily_streak_1', 'Maintain a daily dhikr streak for 1 day.') : tf('ach_d_daily_streak_fmt', 'Maintain a daily dhikr streak for {0} consecutive days.', d),
        `badge_daily_streak_${d}d`,
        stats.longestStreak,
        d,
        'streaks',
        gStreaks
      )
    ),
    ...[1, 2, 4, 12, 26, 38, 52].map((w) =>
      mk(
        `d_week_${w}`,
        w === 1 ? tr('ach_unit_week_one', '1 Week') : tf('ach_unit_weeks_fmt', '{0} Weeks', w),
        w === 1 ? tr('ach_d_daily_week_1', 'Complete at least one daily dhikr session for 1 week.') : tf('ach_d_daily_week_fmt', 'Stay consistent with daily dhikr for {0} consecutive weeks.', w),
        `badge_daily_week_${w}`,
        stats.completedWeeks,
        w,
        'weeks',
        gWeeks
      )
    ),
    ...[33, 100, 500, 1000, 5000, 10000, 50000, 100000].map((n) => {
      const nFmt = formatLocaleNum(n, lang);
      return mk(
        `d_vol_${n}`,
        tf('ach_unit_dhikrs_fmt', '{0} Dhikrs', nFmt),
        tf('ach_d_daily_vol_fmt', 'Complete {0} Morning, Evening, or Bedtime dhikr entries.', nFmt),
        `badge_daily_dhikrs_${n}`,
        stats.totalDhikrs,
        n,
        'volume',
        gVolume
      );
    }),
  ];
}

export function buildSalahBadges(stats, lang = 'en') {
  const tr = (key, fb) => ui(key, lang, fb);
  const tf = (key, fb, ...args) => uiFormat(key, lang, fb, ...args);
  const mk = (id, title, desc, img, current, target, group, groupTitle) => ({
    id, title, desc,
    icon: `./assets/badges/${img}.png`,
    current: Math.min(current, target),
    target,
    unlocked: current >= target,
    group,
    groupTitle,
  });

  const gStreaks = tr('ach_sec_salah_streaks', 'Streak Progression');
  const gAll5 = tr('ach_sec_salah_full_mastery', 'Daily Full Mastery');
  const gHabit = tr('ach_sec_salah_individual', 'Individual Prayer Habit');
  const gFridays = tr('ach_sec_salah_friday', 'Friday Blessings');
  const gWeeks = tr('ach_sec_salah_weekly', 'Weekly Consistency');
  const gVolume = tr('ach_sec_salah_volume', 'Total Dhikr Volume');

  return [
    ...[1, 3, 7, 14, 30, 60, 90, 180, 365].map((d) =>
      mk(
        `s_streak_${d}`,
        d === 1 ? tr('ach_unit_day_one', '1 Day') : tf('ach_unit_days_fmt', '{0} Days', d),
        d === 1 ? tr('ach_d_salah_streak_1', 'Maintain an After Salah dhikr streak for 1 day.') : tf('ach_d_salah_streak_fmt', 'Maintain an After Salah dhikr streak for {0} consecutive days.', d),
        `badge_salah_streak_${d}d`,
        stats.longestStreak,
        d,
        's_streaks',
        gStreaks
      )
    ),
    ...[1, 3, 7, 14, 30, 90, 180, 365].map((d) =>
      mk(
        `s_all5_${d}`,
        tf('ach_salah_all5_title_fmt', 'All 5 ({0}d)', d),
        d === 1 ? tr('ach_d_salah_all5_1', 'Complete After Salah dhikr for all 5 prayers in one day.') : tf('ach_d_salah_all5_fmt', "Complete all 5 prayers' After Salah dhikr for {0} consecutive days.", d),
        `badge_salah_all5_${d}d`,
        stats.longestAll5,
        d,
        's_all5',
        gAll5
      )
    ),
    ...[1, 3, 7, 14, 30, 90, 180, 365].map((d) =>
      mk(
        `s_ind_${d}`,
        tf('ach_salah_habit_title_fmt', 'Prayer Habit ({0})', d),
        d === 1 ? tr('ach_d_salah_ind_1', "Complete the same prayer's After Salah dhikr 1 time (e.g., Fajr / Dawn).") : tf('ach_d_salah_ind_fmt', "Complete the same prayer's After Salah dhikr {0} times (e.g., Fajr / Dawn).", d),
        `badge_salah_ind_${d}`,
        stats.maxIndividualPrayerDays,
        d,
        's_habit',
        gHabit
      )
    ),
    ...[1, 3, 4, 12, 26, 52].map((w) =>
      mk(
        `s_fri_${w}`,
        w === 1 ? tr('ach_unit_friday_one', '1 Friday') : tf('ach_unit_fridays_fmt', '{0} Fridays', w),
        w === 1 ? tr('ach_d_salah_fri_1', "Complete After Salah dhikr on 1 Friday (Jumu'ah).") : tf('ach_d_salah_fri_fmt', "Complete After Salah dhikr on {0} Fridays (Jumu'ah).", w),
        `badge_salah_fri_${w}`,
        stats.fridayDays,
        w,
        's_fridays',
        gFridays
      )
    ),
    ...[1, 2, 4, 12, 26, 38, 52].map((w) =>
      mk(
        `s_week_${w}`,
        w === 1 ? tr('ach_unit_week_one', '1 Week') : tf('ach_unit_weeks_fmt', '{0} Weeks', w),
        w === 1 ? tr('ach_d_salah_week_1', 'Complete After Salah dhikr in 1 week.') : tf('ach_d_salah_week_fmt', 'Complete After Salah dhikr for {0} consecutive weeks.', w),
        `badge_salah_week_${w}`,
        stats.completedWeeks,
        w,
        's_weeks',
        gWeeks
      )
    ),
    ...[33, 100, 500, 1000, 5000, 10000, 50000, 100000].map((n) => {
      const nFmt = formatLocaleNum(n, lang);
      return mk(
        `s_vol_${n}`,
        tf('ach_unit_dhikrs_fmt', '{0} Dhikrs', nFmt),
        tf('ach_d_salah_vol_fmt', 'Complete {0} After Salah dhikr entries across Fajr–Isha.', nFmt),
        `badge_salah_dhikrs_${n}`,
        stats.totalSalahDhikrs,
        n,
        's_volume',
        gVolume
      );
    }),
  ];
}

export function groupBadgesByCategory(badges) {
  const groups = [];
  const byKey = new Map();
  for (const badge of badges || []) {
    const key = badge.group || 'other';
    let entry = byKey.get(key);
    if (!entry) {
      entry = { key, title: badge.groupTitle || '', badges: [] };
      byKey.set(key, entry);
      groups.push(entry);
    }
    entry.badges.push(badge);
  }
  return groups;
}
