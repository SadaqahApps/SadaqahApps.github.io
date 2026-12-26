/**
 * Port of TimeSchedule.kt
 * Morning (Day):   02:00 – 13:59
 * Evening (Night): 14:00 – 20:59
 * Bedtime (Night): 21:00 – 01:59
 */
export function currentPeriodFor(date = new Date()) {
  const h = date.getHours();
  if (h >= 2 && h < 14) return 'morning';
  if (h >= 14 && h < 21) return 'evening';
  return 'bedtime';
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
