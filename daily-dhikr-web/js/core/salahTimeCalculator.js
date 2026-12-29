/**
 * Port of SalahTimeCalculator.kt (NOAA / MWL solar math, backend-only for After-Salah tab switching).
 * Fajr 18°, Isha 17°, Shafi'i Asr shadow factor 1.0, advanceMinutes = 60.
 * Safe polar latitude fallback (no NaN).
 */
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

const sinDeg = (d) => Math.sin(d * DEG_TO_RAD);
const cosDeg = (d) => Math.cos(d * DEG_TO_RAD);
const tanDeg = (d) => Math.tan(d * DEG_TO_RAD);
const asinDeg = (v) => Math.asin(Math.max(-1, Math.min(1, v))) * RAD_TO_DEG;
const acosDeg = (v) => Math.acos(Math.max(-1, Math.min(1, v))) * RAD_TO_DEG;
const atanDeg = (v) => Math.atan(v) * RAD_TO_DEG;
const atan2Deg = (y, x) => Math.atan2(y, x) * RAD_TO_DEG;

function fixAngle(a) {
  let r = a % 360;
  if (r < 0) r += 360;
  return r;
}

function fixHour(h) {
  let r = h % 24;
  if (r < 0) r += 24;
  return r;
}

function julianDate(year, month, day) {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

function hourAngleHours(lat, decl, angleBelowHorizonDeg) {
  const cosH =
    (-sinDeg(angleBelowHorizonDeg) - sinDeg(lat) * sinDeg(decl)) /
    (cosDeg(lat) * cosDeg(decl));
  if (!Number.isFinite(cosH) || cosH < -1 || cosH > 1) return null;
  return acosDeg(cosH) / 15.0;
}

export function calculatePrayerMinutes({ year, month, day, latitude, longitude, tzOffsetHours }) {
  const jd = julianDate(year, month, day) - longitude / (15.0 * 24.0);
  const d = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const L = fixAngle(q + 1.915 * sinDeg(g) + 0.020 * sinDeg(2 * g));
  const e = 23.439 - 0.00000036 * d;
  const RA = fixHour(atan2Deg(cosDeg(e) * sinDeg(L), cosDeg(L)) / 15.0);
  const decl = asinDeg(sinDeg(e) * sinDeg(L));
  const eqT = q / 15.0 - RA;

  const dhuhrHours = 12.0 + tzOffsetHours - longitude / 15.0 - eqT;
  const safeClamp = (m) => Math.max(0, Math.min(1439, Math.round(m)));

  const sunriseH = hourAngleHours(latitude, decl, 0.833);
  const fajrH = hourAngleHours(latitude, decl, 18.0);
  const ishaH = hourAngleHours(latitude, decl, 17.0);

  const sunrise = sunriseH != null ? (dhuhrHours - sunriseH) * 60 : (dhuhrHours - 6) * 60;
  const maghrib = sunriseH != null ? (dhuhrHours + sunriseH) * 60 : (dhuhrHours + 6) * 60;
  const fajr = fajrH != null ? (dhuhrHours - fajrH) * 60 : sunrise - 90;
  const isha = ishaH != null ? (dhuhrHours + ishaH) * 60 : maghrib + 90;

  // Shafi'i Asr (shadow factor 1.0)
  const asrAngle = -atanDeg(1.0 / (1.0 + tanDeg(Math.abs(latitude - decl))));
  const asrH = hourAngleHours(latitude, decl, asrAngle);
  const asr = asrH != null ? (dhuhrHours + asrH) * 60 : (dhuhrHours * 60 + maghrib) / 2;

  return {
    fajr: safeClamp(fajr),
    sunrise: safeClamp(sunrise),
    dhuhr: safeClamp(dhuhrHours * 60),
    asr: safeClamp(asr),
    maghrib: safeClamp(maghrib),
    isha: safeClamp(isha),
  };
}

export function buildSwitchThresholds(times, advanceMinutes = 60) {
  return {
    fajr: Math.max(0, times.fajr - advanceMinutes),
    dhuhr: Math.max(0, times.dhuhr - advanceMinutes),
    asr: Math.max(0, times.asr - advanceMinutes),
    maghrib: Math.max(0, times.maghrib - advanceMinutes),
    isha: Math.max(0, times.isha - advanceMinutes),
  };
}

export function selectPrayerForMinute(minuteOfDay, thresholds) {
  if (minuteOfDay >= thresholds.isha) return 'isha';
  if (minuteOfDay >= thresholds.maghrib) return 'maghrib';
  if (minuteOfDay >= thresholds.asr) return 'asr';
  if (minuteOfDay >= thresholds.dhuhr) return 'dhuhr';
  if (minuteOfDay >= thresholds.fajr) return 'fajr';
  return 'isha';
}

export function approxCoordinatesForTimeZone(tzId, tzTable = {}) {
  if (tzId && tzTable[tzId]) return tzTable[tzId];
  const id = tzId || '';
  if (id.startsWith('Europe/')) return [48.0, 10.0];
  if (id.startsWith('America/Argentina') || id.startsWith('America/Sao_Paulo') || id.startsWith('America/Santiago')) {
    return [-30.0, -58.0];
  }
  if (id.startsWith('America/')) return [37.0, -95.0];
  if (id.startsWith('Africa/Johannesburg')) return [-26.2, 28.0];
  if (id.startsWith('Africa/')) return [15.0, 15.0];
  if (id.startsWith('Asia/')) return [28.0, 60.0];
  return [21.4, 39.8];
}

export function resolveLocationCoords({ latitude = null, longitude = null, tzTable = {} } = {}) {
  const tzId = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  return latitude != null && longitude != null && Number.isFinite(latitude) && Number.isFinite(longitude)
    ? [latitude, longitude]
    : approxCoordinatesForTimeZone(tzId, tzTable);
}

/**
 * Computes prayer times for a specific local calendar date using the existing
 * NOAA/MWL solar calculator and returns both local minute-of-day values and
 * exact UTC epoch timestamps (DST-safe via noon offset lookup).
 */
export function calculatePrayerTimesForDay({
  year,
  month,
  day,
  latitude = null,
  longitude = null,
  tzTable = {},
  tzOffsetHours = null,
} = {}) {
  const [lat, lon] = resolveLocationCoords({ latitude, longitude, tzTable });
  // Use local noon so DST spring-forward/fall-back at 01:00–02:00 does not skew the day's offset.
  const offsetHours = tzOffsetHours != null && Number.isFinite(tzOffsetHours)
    ? tzOffsetHours
    : -new Date(year, month - 1, day, 12, 0, 0, 0).getTimezoneOffset() / 60.0;
  const minutes = calculatePrayerMinutes({
    year,
    month,
    day,
    latitude: lat,
    longitude: lon,
    tzOffsetHours: offsetHours,
  });
  const utcDayStartMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
  const toUtcMs = (minOfDay) => utcDayStartMs + (minOfDay - offsetHours * 60) * 60000;
  return {
    minutes,
    tzOffsetHours: offsetHours,
    fajrMs: toUtcMs(minutes.fajr),
    sunriseMs: toUtcMs(minutes.sunrise),
    dhuhrMs: toUtcMs(minutes.dhuhr),
    asrMs: toUtcMs(minutes.asr),
    maghribMs: toUtcMs(minutes.maghrib),
    ishaMs: toUtcMs(minutes.isha),
  };
}

export function activePrayerFor({ now = new Date(), latitude = null, longitude = null, tzTable = {}, advanceMinutes = 60 } = {}) {
  const [lat, lon] = resolveLocationCoords({ latitude, longitude, tzTable });
  const tzOffsetHours = -now.getTimezoneOffset() / 60.0;
  const times = calculatePrayerMinutes({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    latitude: lat,
    longitude: lon,
    tzOffsetHours,
  });
  const thresholds = buildSwitchThresholds(times, advanceMinutes);
  const minuteOfDay = now.getHours() * 60 + now.getMinutes();
  return selectPrayerForMinute(minuteOfDay, thresholds);
}
