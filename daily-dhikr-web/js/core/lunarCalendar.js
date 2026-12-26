/**
 * Port of IslamicLunarCalendar.kt using browser Intl Islamic calendar + synodic lunar phase math.
 */
const SYNODIC_MONTH = 29.53058867;
// Reference known New Moon: 2000-01-06T18:14:00Z
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

export function getLunarPhase(date = new Date()) {
  const daysSince = (date.getTime() - REF_NEW_MOON_MS) / 86400000;
  let phase = (daysSince / SYNODIC_MONTH) % 1;
  if (phase < 0) phase += 1;
  const illumination = Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100);
  let phaseKey = 'moon_new';
  if (phase < 0.03 || phase >= 0.97) phaseKey = 'moon_new';
  else if (phase < 0.22) phaseKey = 'moon_waxing_crescent';
  else if (phase < 0.28) phaseKey = 'moon_first_quarter';
  else if (phase < 0.47) phaseKey = 'moon_waxing_gibbous';
  else if (phase < 0.53) phaseKey = 'moon_full';
  else if (phase < 0.72) phaseKey = 'moon_waning_gibbous';
  else if (phase < 0.78) phaseKey = 'moon_last_quarter';
  else if (phase < 0.91) phaseKey = 'moon_waning_crescent';
  else phaseKey = 'moon_late_crescent';
  return { phaseFraction: phase, illuminationPercent: illumination, phaseKey };
}

export function getMoonInfo(date = new Date(), correctionDays = 0, t = (k, f) => f) {
  const adj = new Date(date.getTime() + correctionDays * 86400000);
  let day = 1;
  let monthIndex = 0;
  let year = 1446;

  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(adj);
    day = Number(parts.find((p) => p.type === 'day')?.value || 1);
    monthIndex = Math.max(0, Math.min(11, Number(parts.find((p) => p.type === 'month')?.value || 1) - 1));
    year = Number((parts.find((p) => p.type === 'year')?.value || '1446').replace(/[^\d]/g, ''));
  } catch {
    // Fallback approximate tabular offset
    const approxYears = (adj.getUTCFullYear() - 622) * 1.030684;
    year = Math.floor(approxYears) + 1;
    monthIndex = adj.getUTCMonth();
    day = adj.getUTCDate();
  }

  const monthNamesFallback = [
    'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani",
    'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban",
    'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah',
  ];
  const monthName = t(`hijri_month_${monthIndex}`, monthNamesFallback[monthIndex]);
  const lunar = getLunarPhase(adj);
  const yearFmt = t('hijri_year_fmt', '{0} AH').replace('{0}', String(year));

  return {
    hijriDay: day,
    hijriMonthIndex: monthIndex,
    hijriMonthName: monthName,
    hijriYear: year,
    formattedDate: `${day} ${monthName} ${yearFmt}`,
    phaseFraction: lunar.phaseFraction,
    illuminationPercent: lunar.illuminationPercent,
    phaseKey: lunar.phaseKey,
    phaseName: t(lunar.phaseKey, lunar.phaseKey),
  };
}
