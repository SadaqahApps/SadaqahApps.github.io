/**
 * Reactive central state store (mirrors Android DhikrViewModel + MainUiState).
 * Coordinates data JSONs, prefs (localStorage), IndexedDB, i18n, theme tokens, and subscriptions.
 */
import { loadPrefs, savePrefs, replaceAllPrefs, normalizeFontTargets } from './prefs.js';
import { getAll, put, remove, getOne, exportAllData, importAllData, requestPersistentStorage } from './db.js';
import { currentPeriodFor, effectiveIsDay, todayDateKey, getDhikrAvailabilityWindow, dateKeyForCategory } from '../core/timeSchedule.js';
import { activePrayerFor } from '../core/salahTimeCalculator.js';
import { initI18n, loadLanguagePack, loadWbwPack, applyDocumentDirection, ui, uiFormat } from '../core/i18n.js';
import { computeThemeCssVars } from '../core/themeEngine.js';

const listeners = new Set();

export const state = {
  ready: false,
  prefs: loadPrefs(),
  now: new Date(),
  period: currentPeriodFor(),
  dateKey: todayDateKey(),
  bedtimeDateKey: dateKeyForCategory('bedtime'),
  availabilityWindow: null,
  activePrayer: 'dhuhr',

  // Static extracted datasets
  dhikrs: [],
  dhikrsById: new Map(),
  hisnulCategories: [],
  afterSalahStructure: { prayers: [], sharedBaseIds: [], idsByPrayer: {} },
  openDuaMapping: {},
  frames: [],
  themes: { day: {}, night: {} },
  tzCoords: {},

  // User data from IndexedDB
  bookmarks: new Set(),
  customFolders: [],
  customDhikrs: [],
  dailyProgress: new Map(), // `${dateKey}::${dhikrId}` -> record
  dailyProgressList: [],
  streakRecords: [],

  // Custom theme background Object URLs
  customBgMorningUrl: null,
  customBgEveningUrl: null,
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify() {
  listeners.forEach((fn) => fn(state));
}

export function t(key, fallback = '') {
  return ui(key, state.prefs.selectedLanguage, fallback);
}

export function tf(key, fallback = '', ...args) {
  return uiFormat(key, state.prefs.selectedLanguage, fallback, ...args);
}

export function getIsDay() {
  return effectiveIsDay(state.prefs.appearanceMode, state.period);
}

export function applyThemeTokens() {
  const root = document.documentElement;
  const isDay = getIsDay();
  root.dataset.appearance = isDay ? 'day' : 'night';
  root.dataset.fontUi = state.prefs.selectedFontKey || 'default';
  root.dataset.fontTarget = normalizeFontTargets(state.prefs.fontTargetPages).join(' ');
  root.style.setProperty('--arabic-size', `${state.prefs.arabicFontSize || 27}px`);
  root.style.setProperty('--translit-size', `${state.prefs.translitFontSize || 15}px`);
  root.style.setProperty('--translation-size', `${state.prefs.translationFontSize || 15}px`);
  root.style.setProperty('--wbw-size', `${state.prefs.wbwFontSize || 12}px`);

  const vars = computeThemeCssVars({
    themes: state.themes,
    colorTheme: state.prefs.colorTheme || 'default',
    isDay,
    period: state.period,
    prefs: state.prefs,
  });
  for (const [prop, value] of Object.entries(vars)) {
    root.style.setProperty(prop, value);
  }
}

export async function refreshUserData() {
  const [bms, folders, customs, progress, streaks] = await Promise.all([
    getAll('bookmarks'),
    getAll('custom_folders'),
    getAll('custom_dhikrs'),
    getAll('daily_progress'),
    getAll('streak_records'),
  ]);
  state.bookmarks = new Set(bms.map((b) => String(b.dhikrId)));
  state.customFolders = folders;
  state.customDhikrs = customs.map((c) => ({ ...c, id: `custom_${c.id}`, rawId: c.id, isCustom: true, category: 'custom' }));
  state.dailyProgressList = progress;
  state.dailyProgress = new Map(progress.map((p) => [`${p.dateKey}::${p.dhikrId}`, p]));
  state.streakRecords = streaks;

  // Rebuild lookup map including custom dhikrs
  state.dhikrsById = new Map();
  for (const d of state.dhikrs) state.dhikrsById.set(d.id, d);
  for (const c of state.customDhikrs) state.dhikrsById.set(c.id, c);

  // Load custom background blobs if saved
  for (const [k, prop] of [['morning', 'customBgMorningUrl'], ['evening', 'customBgEveningUrl']]) {
    const rec = await getOne('custom_backgrounds', k);
    if (rec?.blob) {
      if (state[prop]) URL.revokeObjectURL(state[prop]);
      state[prop] = URL.createObjectURL(rec.blob);
    }
  }
}

function getScheduleOptions() {
  return {
    latitude: state.prefs.approxLat,
    longitude: state.prefs.approxLon,
    tzTable: state.tzCoords,
  };
}

function syncSchedule(now = new Date()) {
  const opts = getScheduleOptions();
  const win = getDhikrAvailabilityWindow(now, opts);
  state.now = now;
  state.availabilityWindow = win;
  state.period = win.period;
  state.dateKey = win.calendarDateKey;
  state.bedtimeDateKey = dateKeyForCategory('bedtime', now, opts);
  state.activePrayer = activePrayerFor({ now, ...opts });
}

export async function initStore() {
  requestPersistentStorage();
  const [dhikrs, cats, salahStruct, odMap, frames, themes, canonicalKeys, tzCoords] = await Promise.all([
    fetch('./data/dhikrs.json').then((r) => r.json()),
    fetch('./data/hisnul-categories.json').then((r) => r.json()),
    fetch('./data/after-salah-structure.json').then((r) => r.json()),
    fetch('./data/opendua-mapping.json').then((r) => r.json()),
    fetch('./data/frames.json').then((r) => r.json()),
    fetch('./data/themes.json').then((r) => r.json()),
    fetch('./data/canonical-keys.json').then((r) => r.json()),
    fetch('./data/tz-coords.json').then((r) => r.json()),
  ]);

  state.dhikrs = dhikrs;
  state.hisnulCategories = cats;
  state.afterSalahStructure = salahStruct;
  state.openDuaMapping = odMap;
  state.frames = frames;
  state.themes = themes;
  state.tzCoords = tzCoords;

  await initI18n(canonicalKeys);
  const lang = state.prefs.selectedLanguage || 'en';
  applyDocumentDirection(lang);
  await Promise.all([loadLanguagePack(lang), loadWbwPack(lang)]);
  await refreshUserData();

  syncSchedule(state.now);
  applyThemeTokens();
  state.ready = true;
  notify();
}

export function updatePrefs(partial) {
  state.prefs = savePrefs(partial);
  if (partial && ('approxLat' in partial || 'approxLon' in partial)) {
    syncSchedule(state.now);
  }
  applyThemeTokens();
  notify();
}

export async function setLanguage(code) {
  applyDocumentDirection(code);
  await Promise.all([loadLanguagePack(code), loadWbwPack(code)]);
  updatePrefs({ selectedLanguage: code, selectedLanguageExplicit: true });
}

export function getTargetCountFor(item) {
  if (item.id === 'm_la_ilaha_10') {
    return Number(state.prefs.morningTahlilTargetCount) === 100 ? 100 : 10;
  }
  return Math.max(1, Number(item.targetCount) || 1);
}

export function isStreakIncluded(item) {
  const ov = state.prefs.streakIncludedOverrides?.[item.id];
  if (typeof ov === 'boolean') return ov;
  return item.category === 'morning' || item.category === 'evening' || item.category === 'bedtime';
}

export function isDisabled(itemId) {
  return (state.prefs.disabledDhikrIds || []).includes(itemId);
}

export function isOneTap(itemId) {
  return (state.prefs.oneTapCompleteDhikrIds || []).includes(itemId);
}

export function getOrderKey(category, prayer = null) {
  return category === 'after_salah' && prayer ? `after_salah_${prayer}` : category;
}

export function getProgressKey(dhikrId, category, prayer = null) {
  return category === 'after_salah' && prayer ? `${dhikrId}__${prayer}` : dhikrId;
}

export function getItemsForCategory(category, { prayer = null, includeDisabled = false, hisnulCategoryId = null, folderId = null, bookmarksOnly = false } = {}) {
  let list = [];
  if (bookmarksOnly) {
    list = [...state.bookmarks].map((id) => state.dhikrsById.get(id)).filter(Boolean);
  } else if (hisnulCategoryId) {
    const cat = state.hisnulCategories.find((c) => c.id === hisnulCategoryId);
    list = (cat?.itemIds || []).map((id) => state.dhikrsById.get(id)).filter(Boolean);
  } else if (folderId != null) {
    const ids = state.prefs.folderDhikrIdsMap?.[String(folderId)] || [];
    const customInFolder = state.customDhikrs.filter((c) => Number(c.folderId) === Number(folderId));
    const map = new Map();
    for (const c of customInFolder) map.set(c.id, c);
    for (const id of ids) {
      const it = state.dhikrsById.get(id);
      if (it) map.set(it.id, it);
    }
    list = [...map.values()];
  } else if (category === 'after_salah') {
    const p = prayer || state.activePrayer || 'dhuhr';
    const ids = state.afterSalahStructure.idsByPrayer?.[p] || [];
    list = ids.map((id) => state.dhikrsById.get(id)).filter(Boolean);
  } else if (category === 'custom') {
    list = [...state.customDhikrs];
  } else {
    const built = state.dhikrs.filter((d) => d.category === category);
    const assignedCustom = state.customDhikrs.filter((c) =>
      (state.prefs.customDhikrPeriods?.[c.id] || []).includes(category)
    );
    list = [...built, ...assignedCustom];
  }

  if (!includeDisabled && !hisnulCategoryId && !bookmarksOnly && folderId == null) {
    list = list.filter((d) => !isDisabled(d.id));
  }

  const orderKey = folderId != null ? `folder_${folderId}` : getOrderKey(category, prayer);
  const customOrder = state.prefs.dhikrOrderMap?.[orderKey];
  if (Array.isArray(customOrder) && customOrder.length > 0) {
    const idxMap = new Map(customOrder.map((id, i) => [id, i]));
    list.sort((a, b) => (idxMap.get(a.id) ?? 9999) - (idxMap.get(b.id) ?? 9999));
  }
  return list;
}

export function getDateKeyForCategory(category) {
  return category === 'bedtime' ? (state.bedtimeDateKey || state.dateKey) : state.dateKey;
}

export function getProgress(dhikrId, category, prayer = null, dateKey = getDateKeyForCategory(category)) {
  const key = `${dateKey}::${getProgressKey(dhikrId, category, prayer)}`;
  return state.dailyProgress.get(key) || { dateKey, dhikrId: getProgressKey(dhikrId, category, prayer), currentCount: 0, targetCount: 1, completed: false };
}

export async function setItemProgress(item, category, count, { prayer = null, forceComplete = null } = {}) {
  const target = getTargetCountFor(item);
  const clamped = Math.max(0, Math.min(target, count));
  const completed = forceComplete != null ? forceComplete : clamped >= target;
  const dateKey = getDateKeyForCategory(category);
  const pKey = getProgressKey(item.id, category, prayer);
  const record = {
    dateKey,
    dhikrId: pKey,
    categoryId: category,
    currentCount: completed ? target : clamped,
    targetCount: target,
    completed,
    updatedAt: Date.now(),
  };
  await put('daily_progress', record);
  state.dailyProgress.set(`${dateKey}::${pKey}`, record);
  state.dailyProgressList = [...state.dailyProgress.values()];

  if (state.prefs.hapticFeedback && navigator.vibrate) {
    try { navigator.vibrate(10); } catch { /* ignore */ }
  }

  await recomputeTodayStreak(category, dateKey);
  notify();
  return record;
}

export async function resetCategoryProgress(category, prayer = null) {
  const dateKey = getDateKeyForCategory(category);
  const items = getItemsForCategory(category, { prayer, includeDisabled: true });
  for (const item of items) {
    const pKey = getProgressKey(item.id, category, prayer);
    const full = `${dateKey}::${pKey}`;
    if (state.dailyProgress.has(full)) {
      await remove('daily_progress', [dateKey, pKey]);
      state.dailyProgress.delete(full);
    }
  }
  state.dailyProgressList = [...state.dailyProgress.values()];
  await recomputeTodayStreak(category, dateKey);
  notify();
}

export async function recomputeTodayStreak(category, dateKey = getDateKeyForCategory(category)) {
  if (!['morning', 'evening', 'bedtime'].includes(category)) return;
  const items = getItemsForCategory(category).filter((it) => isStreakIncluded(it));
  const allDone = items.length > 0 && items.every((it) => getProgress(it.id, category, null, dateKey).completed);
  const existing = state.streakRecords.find((r) => r.dateKey === dateKey) || {
    dateKey,
    morningDone: false,
    eveningDone: false,
    bedtimeDone: false,
  };
  const updated = { ...existing };
  if (category === 'morning') updated.morningDone = allDone;
  if (category === 'evening') updated.eveningDone = allDone;
  if (category === 'bedtime') updated.bedtimeDone = allDone;
  await put('streak_records', updated);
  state.streakRecords = state.streakRecords.filter((r) => r.dateKey !== dateKey).concat(updated);
}

export async function toggleBookmark(dhikrId) {
  if (state.bookmarks.has(dhikrId)) {
    await remove('bookmarks', dhikrId);
    state.bookmarks.delete(dhikrId);
  } else {
    await put('bookmarks', { dhikrId, bookmarkedAt: Date.now() });
    state.bookmarks.add(dhikrId);
  }
  notify();
}

export async function saveCustomFolder(folder, parentId = null) {
  const id = await put('custom_folders', {
    ...folder,
    createdAt: folder.createdAt || Date.now(),
  });
  const map = { ...(state.prefs.folderParentMap || {}) };
  if (parentId != null) map[String(id)] = Number(parentId);
  else delete map[String(id)];
  await refreshUserData();
  updatePrefs({ folderParentMap: map });
  return id;
}

export async function deleteCustomFolder(folderId) {
  await remove('custom_folders', Number(folderId));
  const pMap = { ...(state.prefs.folderParentMap || {}) };
  delete pMap[String(folderId)];
  const dMap = { ...(state.prefs.folderDhikrIdsMap || {}) };
  delete dMap[String(folderId)];
  await refreshUserData();
  updatePrefs({ folderParentMap: pMap, folderDhikrIdsMap: dMap });
}

export async function saveCustomDhikr(dhikr, assignPeriods = []) {
  const payload = {
    title: dhikr.title || t('custom_dhikr_title', 'Custom Dhikr'),
    arabic: dhikr.arabic || '',
    transliteration: dhikr.transliteration || '',
    translation: dhikr.translation || '',
    benefits: dhikr.benefits || '',
    reference: dhikr.reference || '',
    targetCount: Math.max(1, Number(dhikr.targetCount) || 1),
    folderId: dhikr.folderId != null ? Number(dhikr.folderId) : null,
    createdAt: dhikr.createdAt || Date.now(),
  };
  if (dhikr.rawId != null) payload.id = Number(dhikr.rawId);
  const rawId = await put('custom_dhikrs', payload);
  const fullId = `custom_${rawId}`;
  const periodsMap = { ...(state.prefs.customDhikrPeriods || {}) };
  periodsMap[fullId] = assignPeriods;
  await refreshUserData();
  updatePrefs({ customDhikrPeriods: periodsMap });
  return fullId;
}

export async function deleteCustomDhikr(rawId) {
  await remove('custom_dhikrs', Number(rawId));
  await refreshUserData();
  notify();
}

export async function saveCustomBgBlob(slot, blob) {
  await put('custom_backgrounds', { key: slot, blob });
  await refreshUserData();
  updatePrefs(slot === 'morning' ? { hasCustomBgMorning: true } : { hasCustomBgEvening: true });
}

export async function clearCustomBgBlob(slot) {
  await remove('custom_backgrounds', slot);
  const prop = slot === 'morning' ? 'customBgMorningUrl' : 'customBgEveningUrl';
  if (state[prop]) URL.revokeObjectURL(state[prop]);
  state[prop] = null;
  updatePrefs(slot === 'morning' ? { hasCustomBgMorning: false } : { hasCustomBgEvening: false });
}

export async function exportBackupJson() {
  return exportAllData(state.prefs);
}

export async function importBackupJson(payload) {
  const restoredPrefs = await importAllData(payload);
  if (restoredPrefs) {
    state.prefs = replaceAllPrefs(restoredPrefs);
    applyDocumentDirection(state.prefs.selectedLanguage || 'en');
    await Promise.all([
      loadLanguagePack(state.prefs.selectedLanguage || 'en'),
      loadWbwPack(state.prefs.selectedLanguage || 'en'),
    ]);
  }
  await refreshUserData();
  syncSchedule(state.now);
  applyThemeTokens();
  notify();
}

export function getAllSearchableItems() {
  return [...state.dhikrs, ...state.customDhikrs];
}

export function showToast(msg, duration = 2600) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, duration);
}

export function tickClock() {
  const now = new Date();
  const prevPeriod = state.period;
  const prevDate = state.dateKey;
  const prevBedtimeDate = state.bedtimeDateKey;
  const prevPrayer = state.activePrayer;
  syncSchedule(now);
  if (
    prevPeriod !== state.period ||
    prevDate !== state.dateKey ||
    prevBedtimeDate !== state.bedtimeDateKey ||
    prevPrayer !== state.activePrayer
  ) {
    applyThemeTokens();
    notify();
  }
}
