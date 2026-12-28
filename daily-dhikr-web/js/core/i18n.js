/**
 * Port of DhikrTranslations.kt — all 15 languages, lazy pack loading,
 * canonicalKeyById lookup (covering 68 Morning/Evening/Bedtime/After-Salah items),
 * RTL detection, and Arabic Arabic-only mode.
 */
export const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', rtl: false, hidesTrans: false, hasWbw: false },
  { code: 'fr', name: 'French', nativeName: 'Français', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'de', name: 'German', nativeName: 'Deutsch', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'bs', name: 'Bosnian', nativeName: 'Bosanski', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'so', name: 'Somali', nativeName: 'Soomaali', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'fa', name: 'Farsi', nativeName: 'فارسی', rtl: true, hidesTrans: false, hasWbw: true },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', rtl: true, hidesTrans: false, hasWbw: true },
  { code: 'ps', name: 'Pashto (Afghani)', nativeName: 'پښتو', rtl: true, hidesTrans: false, hasWbw: true },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', rtl: false, hidesTrans: false, hasWbw: true },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true, hidesTrans: true, hasWbw: false },
];

export const RTL_CODES = new Set(['ar', 'fa', 'ur', 'ps']);

const packCache = new Map();
const wbwCache = new Map();
let canonicalKeys = {};
let enPack = { ui: {}, titles: {}, translations: {}, benefits: {} };

export function getLanguageMeta(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export function isRtl(code) {
  return RTL_CODES.has(code);
}

export function hidesTranslationAndTransliteration(code) {
  return code === 'ar';
}

export async function initI18n(canonicalMap) {
  canonicalKeys = canonicalMap || {};
  try {
    const res = await fetch('./translations/en.json');
    if (res.ok) enPack = await res.json();
  } catch {
    // fallback to inline defaults
  }
  packCache.set('en', enPack);
}

export async function loadLanguagePack(code) {
  if (packCache.has(code)) return packCache.get(code);
  try {
    const res = await fetch(`./translations/${code}.json`);
    if (res.ok) {
      const data = await res.json();
      packCache.set(code, data);
      return data;
    }
  } catch {
    // Offline fallback to cached/en
  }
  return packCache.get('en') || enPack;
}

export async function loadWbwPack(code) {
  const meta = getLanguageMeta(code);
  if (!meta.hasWbw) return {};
  if (wbwCache.has(code)) return wbwCache.get(code);
  try {
    const res = await fetch(`./translations/wbw/${code}.json`);
    if (res.ok) {
      const data = await res.json();
      wbwCache.set(code, data);
      return data;
    }
  } catch {
    // Offline fallback
  }
  return {};
}

export async function ensureAllPacksLoaded() {
  await Promise.all(
    LANGUAGES.filter((l) => l.code !== 'en').map((l) => loadLanguagePack(l.code))
  );
}

export function getLoadedPacks() {
  return packCache;
}

export function applyDocumentDirection(code) {
  document.documentElement.lang = code;
  document.documentElement.dir = isRtl(code) ? 'rtl' : 'ltr';
  const skip = document.querySelector('.skip-link');
  if (skip) skip.textContent = ui('skip_to_content', code, 'Skip to content');
}

export function ui(key, code, fallback = '') {
  if (code === 'en') {
    return (enPack.ui && enPack.ui[key]) || fallback || key;
  }
  const pack = packCache.get(code);
  const val = pack && pack.ui && pack.ui[key];
  if (val && String(val).trim().length > 0) return val;
  if (fallback) return fallback;
  return (enPack.ui && enPack.ui[key]) || key;
}

export function uiFormat(key, code, fallback, ...args) {
  let out = ui(key, code, fallback);
  args.forEach((arg, idx) => {
    out = out.replaceAll(`{${idx}}`, String(arg));
  });
  return out;
}

function resolveLookupKey(itemId) {
  return canonicalKeys[itemId] || itemId;
}

export function localizedTitle(item, code) {
  if (!item || item.isCustom || code === 'en') return item?.title || '';
  const pack = packCache.get(code);
  if (!pack || !pack.titles) return item.title;
  return pack.titles[item.id] || pack.titles[resolveLookupKey(item.id)] || item.title;
}

export function localizedTranslation(item, code) {
  if (!item) return '';
  if (item.isCustom || code === 'en') return item.translation || '';
  if (hidesTranslationAndTransliteration(code)) return '';
  const pack = packCache.get(code);
  if (!pack || !pack.translations) return item.translation || '';
  return pack.translations[item.id] || pack.translations[resolveLookupKey(item.id)] || item.translation || '';
}

export function localizedBenefits(item, code) {
  if (!item) return '';
  if (item.isCustom || code === 'en') return item.benefits || '';
  const pack = packCache.get(code);
  if (!pack || !pack.benefits) return item.benefits || '';
  return pack.benefits[item.id] || pack.benefits[resolveLookupKey(item.id)] || item.benefits || '';
}

export function localizedWbwMeaning(englishMeaning, code) {
  if (!englishMeaning || code === 'en' || code === 'ar') return englishMeaning;
  const map = wbwCache.get(code);
  if (!map) return englishMeaning;
  return map[englishMeaning] || englishMeaning;
}

export function resolveCanonicalKey(itemId) {
  return resolveLookupKey(itemId);
}
