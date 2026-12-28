/**
 * OpenDua v2 API client & Cache API offline audio storage.
 * Verified CORS: both https://api.opendua.org/v2 and https://audio.opendua.org
 * return Access-Control-Allow-Origin: *, enabling genuine browser offline caching.
 * Reciter: Muhammad Jumah (reciter-0001), Licence: CC BY 4.0.
 */
import { ui } from '../core/i18n.js';

const API_BASE = 'https://api.opendua.org/v2';
const AUDIO_CACHE_NAME = 'daily-dhikr-audio-v1';
const API_CACHE_NAME = 'daily-dhikr-opendua-api-v1';
const PREFERRED_RECITER = 'reciter-0001';

const metaMemCache = new Map();

export function storageKeyForRef(ref) {
  if (!ref) return null;
  const v = ref.preferredVariationId || 'standard';
  const r = ref.preferredRecordingId ? `[${ref.preferredRecordingId}]` : '';
  return `${ref.entryId}${v}${r}`;
}

function pickAudioUrl(entryJson, ref) {
  const variations = Array.isArray(entryJson?.variations) ? entryJson.variations : [];
  if (variations.length === 0) return null;
  const prefVar = ref.preferredVariationId
    ? variations.find((v) => v.id === ref.preferredVariationId || v.slug === ref.preferredVariationId || v.type === ref.preferredVariationId)
    : null;
  const candidates = prefVar ? [prefVar, ...variations.filter((v) => v !== prefVar)] : variations;

  for (const v of candidates) {
    const recs = Array.isArray(v.recordings) ? v.recordings : [];
    if (ref.preferredRecordingId) {
      const exact = recs.find((r) => r.id === ref.preferredRecordingId && r.audioUrl);
      if (exact) return { url: exact.audioUrl, reciter: exact.reciterName || 'Muhammad Jumah', durationSec: exact.durationSec || null };
    }
    const jumah = recs.find((r) => (r.reciterId === PREFERRED_RECITER || /jumah/i.test(r.reciterName || '')) && r.audioUrl);
    if (jumah) return { url: jumah.audioUrl, reciter: jumah.reciterName || 'Muhammad Jumah', durationSec: jumah.durationSec || null };
    const first = recs.find((r) => r.audioUrl);
    if (first) return { url: first.audioUrl, reciter: first.reciterName || 'Muhammad Jumah', durationSec: first.durationSec || null };
    // Fallback nested media shape
    const urlStr = JSON.stringify(v).match(/https:\/\/audio\.opendua\.org\/[^"]+\.mp3/);
    if (urlStr) return { url: urlStr[0], reciter: 'Muhammad Jumah', durationSec: null };
  }
  const anyMp3 = JSON.stringify(entryJson).match(/https:\/\/audio\.opendua\.org\/[^"]+\.mp3/);
  return anyMp3 ? { url: anyMp3[0], reciter: 'Muhammad Jumah', durationSec: null } : null;
}

export async function fetchOpenDuaAudioInfo(ref) {
  if (!ref || !ref.entryId) return null;
  const sKey = storageKeyForRef(ref);
  if (metaMemCache.has(sKey)) return metaMemCache.get(sKey);

  const apiUrl = `${API_BASE}/entries/${encodeURIComponent(ref.entryId)}`;
  let json = null;

  // Check API Cache first
  try {
    if ('caches' in window) {
      const cache = await caches.open(API_CACHE_NAME);
      const cached = await cache.match(apiUrl);
      if (cached) {
        json = await cached.json();
      }
    }
  } catch { /* ignore */ }

  if (!json) {
    const res = await fetch(apiUrl);
    if (!res.ok) throw new Error(ui('audio_err_failed', document.documentElement.lang || 'en', 'Audio playback failed.'));
    const clone = res.clone();
    json = await res.json();
    try {
      if ('caches' in window) {
        const cache = await caches.open(API_CACHE_NAME);
        await cache.put(apiUrl, clone);
      }
    } catch { /* ignore */ }
  }

  const picked = pickAudioUrl(json, ref);
  if (!picked) return null;
  const result = { ...picked, entryId: ref.entryId, storageKey: sKey, title: json.title || '' };
  metaMemCache.set(sKey, result);
  return result;
}

export async function isAudioCached(audioUrl) {
  if (!('caches' in window) || !audioUrl) return false;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    return !!(await cache.match(audioUrl));
  } catch {
    return false;
  }
}

export async function cacheAudioForOffline(ref) {
  const lang = document.documentElement.lang || 'en';
  const info = await fetchOpenDuaAudioInfo(ref);
  if (!info?.url) throw new Error(ui('audio_err_no_recording', lang, 'No Muhammad Jumah recording is available for this dhikr.'));
  if (!('caches' in window)) throw new Error(ui('msg_audio_dl_err', lang, 'Could not download audio.'));
  const cache = await caches.open(AUDIO_CACHE_NAME);
  const existing = await cache.match(info.url);
  if (existing) return info;
  const res = await fetch(info.url);
  if (!res.ok) throw new Error(ui('msg_audio_dl_err', lang, 'Could not download audio.'));
  await cache.put(info.url, res);
  return info;
}

export async function removeCachedAudio(audioUrl) {
  if (!('caches' in window) || !audioUrl) return;
  const cache = await caches.open(AUDIO_CACHE_NAME);
  await cache.delete(audioUrl);
}

export async function getAudioCacheStats() {
  if (!('caches' in window)) return { count: 0, bytes: 0 };
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    let bytes = 0;
    for (const req of keys) {
      const res = await cache.match(req);
      const len = Number(res?.headers?.get('content-length') || 0);
      if (len > 0) bytes += len;
    }
    return { count: keys.length, bytes };
  } catch {
    return { count: 0, bytes: 0 };
  }
}

export async function clearAllAudioCache() {
  if (!('caches' in window)) return;
  await caches.delete(AUDIO_CACHE_NAME);
  await caches.delete(API_CACHE_NAME);
  metaMemCache.clear();
}
