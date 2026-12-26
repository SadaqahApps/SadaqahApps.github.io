/**
 * Lightweight localStorage preferences mirroring Android SharedPreferences (daily_dhikr_prefs).
 */
const STORAGE_KEY = 'dd_settings_v1';

export const DEFAULT_PREFS = {
  // Typography
  arabicFontSize: 27,
  translitFontSize: 15,
  translationFontSize: 15,
  wbwFontSize: 12,
  selectedFontKey: 'default',
  fontTargetPages: 'all',

  // Display toggles
  showTranslation: true,
  showTransliteration: true,
  showWordByWord: false,
  hapticFeedback: true,
  hijriDateCorrectionDays: 0,
  readerScrollMode: false,

  // Theme
  appearanceMode: 'auto', // auto | day | night
  colorTheme: 'default',
  customContainerColorHex: '#13202E',
  customContainerAlpha: 0.78,
  customPrimaryTextHex: '#F7F5EE',
  customSecondaryTextHex: '#DCD8C8',
  customHeaderColorHex: '#FBF8F0',
  customTranslitColorHex: '#B7DAB9',
  customWbwColorHex: '#E3D7BA',
  hasCustomBgMorning: false,
  hasCustomBgEvening: false,

  // Language
  selectedLanguage: 'en',
  selectedLanguageExplicit: false,

  // Customization & Hierarchy
  disabledDhikrIds: [],
  customDhikrPeriods: {}, // { [dhikrId]: ['morning'|'evening'|'bedtime'] }
  dhikrOrderMap: {}, // { [categoryKey]: [id1, id2, ...] }
  streakIncludedOverrides: {}, // { [dhikrId]: boolean }
  morningTahlilTargetCount: 10, // 10 or 100
  oneTapCompleteDhikrIds: [],
  folderParentMap: {}, // { [folderId]: parentFolderId }
  folderDhikrIdsMap: {}, // { [folderId]: [dhikrId1, ...] }

  // Audio
  repeatToFullCount: false,
  countTowardStreakAudio: false,
  audioPlaybackRate: 1.0,

  // Reminder note preference (web limitation: in-tab only)
  reminderBannerEnabled: false,
  reminderHourMorning: 6,
  reminderHourEvening: 16,
  reminderHourBedtime: 21,

  // Approximate geolocation (cached coarse)
  approxLat: null,
  approxLon: null,
  approxLocationPrompted: false,

  // Web-only daily pinned dhikr card on Home
  pinnedHomeDhikrId: null,
};

let cache = null;

export const FONT_TARGET_PAGE_KEYS = ['all', 'home', 'reader', 'settings', 'collections', 'progress'];

export function normalizeFontTargets(raw) {
  if (Array.isArray(raw)) {
    const clean = raw.map((x) => String(x || '').trim()).filter((x) => FONT_TARGET_PAGE_KEYS.includes(x));
    if (clean.includes('all') || clean.length === 0) return ['all'];
    return [...new Set(clean)];
  }
  const str = String(raw || '').trim();
  if (!str || str === 'all') return ['all'];
  const tokens = str.split(/\s+/).filter((x) => FONT_TARGET_PAGE_KEYS.includes(x));
  if (tokens.includes('all') || tokens.length === 0) return ['all'];
  return [...new Set(tokens)];
}

export function toggleFontTarget(current, key, checked) {
  const cur = normalizeFontTargets(current);
  if (key === 'all') {
    return checked ? ['all'] : ['home'];
  }
  const specific = cur.filter((x) => x !== 'all');
  const set = new Set(specific);
  if (checked) set.add(key);
  else set.delete(key);
  if (set.size === 0) return ['all'];
  return [...set];
}

export function loadPrefs() {
  if (cache) return { ...cache };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    cache = { ...DEFAULT_PREFS, ...parsed };
  } catch {
    cache = { ...DEFAULT_PREFS };
  }
  return { ...cache };
}

export function savePrefs(partial) {
  const next = { ...loadPrefs(), ...partial };
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Quota or private mode
  }
  return { ...next };
}

export function replaceAllPrefs(obj) {
  cache = { ...DEFAULT_PREFS, ...(obj || {}) };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore
  }
  return { ...cache };
}
