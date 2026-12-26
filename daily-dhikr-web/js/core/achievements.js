/**
 * Port of AchievementCalculator.kt (34 Daily Dhikr badges) and
 * SalahAchievementCalculator.kt (46 After-Salah badges), matching all 80 PNGs in assets/badges/.
 */
import { shiftDateKey, todayDateKey } from './timeSchedule.js';

export function computeDailyStats(streakRecords, dailyProgress) {
  const byDate = new Map();
  for (const r of streakRecords) {
    byDate.set(r.dateKey, r);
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
  for (const r of streakRecords) {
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
  const today = todayDateKey();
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
  const totalDhikrs = dailyProgress.filter((p) => p.completed && !String(p.dhikrId).includes('__')).length;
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

export function computeSalahStats(dailyProgress, afterSalahStructure) {
  const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const perDate = new Map();
  let totalSalahDhikrs = 0;

  for (const p of dailyProgress) {
    if (!p.completed || !String(p.dhikrId).includes('__')) continue;
    const [, prayerId] = String(p.dhikrId).split('__');
    if (!prayers.includes(prayerId)) continue;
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
  const today = todayDateKey();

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

export function buildDailyBadges(stats) {
  const mk = (id, title, desc, img, current, target, group, groupTitle) => ({
    id, title, desc,
    icon: `./assets/badges/${img}.png`,
    current: Math.min(current, target),
    target,
    unlocked: current >= target,
    group,
    groupTitle,
  });

  return [
    mk('first_steps', 'First Steps', 'Complete your first dhikr session', 'badge_daily_first_steps', stats.totalSessions, 1, 'milestones', 'Milestones'),
    mk('early_bird', 'Early Bird', 'Complete Morning Dhikr', 'badge_daily_early_bird', stats.morningTotal, 1, 'milestones', 'Milestones'),
    mk('evening_calm', 'Evening Calm', 'Complete Evening Dhikr', 'badge_daily_evening_calm', stats.eveningTotal, 1, 'milestones', 'Milestones'),
    mk('bedtime_peace', 'Bedtime Peace', 'Complete Bedtime Dhikr', 'badge_daily_bedtime_peace', stats.bedtimeTotal, 1, 'milestones', 'Milestones'),
    mk('comeback', 'Comeback', 'Return after a 3-day break', 'badge_daily_comeback', stats.hasComeback ? 1 : 0, 1, 'milestones', 'Milestones'),
    mk('perfect_day', 'Perfect Day', 'All 3 sessions in one day', 'badge_daily_perfect_day', stats.perfectDays, 1, 'perfect', 'Perfect Days'),
    mk('perfect_week', 'Perfect Week', 'All 3 sessions for 7 days straight', 'badge_daily_perfect_week', stats.longestPerfectStreak, 7, 'perfect', 'Perfect Days'),
    mk('perfect_month', 'Perfect Month', 'All 3 sessions for 30 days straight', 'badge_daily_perfect_month', stats.longestPerfectStreak, 30, 'perfect', 'Perfect Days'),
    mk('perfect_6m', 'Half-Year Devotion', 'All 3 sessions for 180 days straight', 'badge_daily_perfect_6m', stats.longestPerfectStreak, 180, 'perfect', 'Perfect Days'),
    mk('perfect_1y', 'Year of Remembrance', 'All 3 sessions for 365 days straight', 'badge_daily_perfect_1y', stats.longestPerfectStreak, 365, 'perfect', 'Perfect Days'),
    ...[1, 3, 7, 14, 30, 60, 90, 180, 365].map((d) =>
      mk(`d_streak_${d}`, `${d}-Day Streak`, `Maintain a ${d}-day daily streak`, `badge_daily_streak_${d}d`, stats.longestStreak, d, 'streaks', 'Streak Milestones')
    ),
    ...[1, 2, 4, 12, 26, 38, 52].map((w) =>
      mk(`d_week_${w}`, `${w} ${w === 1 ? 'Week' : 'Weeks'}`, `Complete ${w} weeks of consistency`, `badge_daily_week_${w}`, stats.completedWeeks, w, 'weeks', 'Consistency Weeks')
    ),
    ...[33, 100, 500, 1000, 5000, 10000, 50000, 100000].map((n) =>
      mk(`d_vol_${n}`, `${n.toLocaleString()} Dhikrs`, `Complete ${n.toLocaleString()} daily dhikrs`, `badge_daily_dhikrs_${n}`, stats.totalDhikrs, n, 'volume', 'Total Dhikr Volume')
    ),
  ];
}

export function buildSalahBadges(stats) {
  const mk = (id, title, desc, img, current, target, group, groupTitle) => ({
    id, title, desc,
    icon: `./assets/badges/${img}.png`,
    current: Math.min(current, target),
    target,
    unlocked: current >= target,
    group,
    groupTitle,
  });

  return [
    ...[1, 3, 7, 14, 30, 60, 90, 180, 365].map((d) =>
      mk(`s_streak_${d}`, `${d}-Day Salah Streak`, `After-Salah dhikr for ${d} days`, `badge_salah_streak_${d}d`, stats.longestStreak, d, 's_streaks', 'Salah Streak Milestones')
    ),
    ...[1, 3, 7, 14, 30, 90, 180, 365].map((d) =>
      mk(`s_all5_${d}`, `All 5 (${d}d)`, `All 5 prayers in one day (${d} days)`, `badge_salah_all5_${d}d`, stats.longestAll5, d, 's_all5', 'All 5 Prayers Days')
    ),
    ...[1, 3, 7, 14, 30, 90, 180, 365].map((d) =>
      mk(`s_ind_${d}`, `Prayer Habit (${d})`, `Complete one prayer slot ${d} times`, `badge_salah_ind_${d}`, stats.maxIndividualPrayerDays, d, 's_habit', 'Single Prayer Habit')
    ),
    ...[1, 3, 4, 12, 26, 52].map((w) =>
      mk(`s_fri_${w}`, `${w} Fridays`, `After-Salah dhikr on ${w} Fridays`, `badge_salah_fri_${w}`, stats.fridayDays, w, 's_fridays', 'Blessed Fridays')
    ),
    ...[1, 2, 4, 12, 26, 38, 52].map((w) =>
      mk(`s_week_${w}`, `${w} Salah ${w === 1 ? 'Week' : 'Weeks'}`, `${w} weeks of After-Salah dhikr`, `badge_salah_week_${w}`, stats.completedWeeks, w, 's_weeks', 'Consistency Weeks')
    ),
    ...[33, 100, 500, 1000, 5000, 10000, 50000, 100000].map((n) =>
      mk(`s_vol_${n}`, `${n.toLocaleString()} Salah Dhikrs`, `Complete ${n.toLocaleString()} After-Salah dhikrs`, `badge_salah_dhikrs_${n}`, stats.totalSalahDhikrs, n, 's_volume', 'Total Volume')
    ),
  ];
}

export function groupBadgesByCategory(badges) {
  const groups = [];
  const byKey = new Map();
  for (const badge of badges || []) {
    const key = badge.group || 'other';
    let entry = byKey.get(key);
    if (!entry) {
      entry = { key, title: badge.groupTitle || 'Badges', badges: [] };
      byKey.set(key, entry);
      groups.push(entry);
    }
    entry.badges.push(badge);
  }
  return groups;
}
