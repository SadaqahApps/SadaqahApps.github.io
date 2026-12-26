/**
 * Singleton HTML5 <audio> player mirroring OpenDuaAudioPlayer.kt:
 * Play/pause/replay/stop/seek/skip, variable playbackRate, repeatToFullCount,
 * countTowardStreak, sleep timer, Play All queue, and Media Session API.
 */
import { state, getTargetCountFor, setItemProgress, showToast, t } from '../state/store.js';
import { fetchOpenDuaAudioInfo } from './openDuaClient.js';
import { localizedTitle } from '../core/i18n.js';

const audio = new Audio();
audio.preload = 'auto';

const listeners = new Set();
let sleepInterval = null;

export const playerState = {
  mode: 'HIDDEN', // HIDDEN | MINI_BAR | EXPANDED | MINIMIZED_AVATAR
  loading: false,
  playing: false,
  error: null,
  currentItem: null,
  currentCategory: 'morning',
  currentPrayer: null,
  currentUrl: null,
  currentRepeat: 0,
  targetRepeat: 1,
  currentTime: 0,
  duration: 0,
  playbackRate: state.prefs.audioPlaybackRate || 1.0,
  queue: [],
  queueIndex: -1,
  isPlayAllActive: false,
  sleepRemainingSec: 0,
};

export function subscribePlayer(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  listeners.forEach((fn) => fn(playerState));
}

function updateMediaSession() {
  if (!('mediaSession' in navigator) || !playerState.currentItem) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: localizedTitle(playerState.currentItem, state.prefs.selectedLanguage),
      artist: 'Muhammad Jumah — OpenDua (CC BY 4.0)',
      album: 'Daily Dhikr',
    });
    navigator.mediaSession.setActionHandler('play', () => resume());
    navigator.mediaSession.setActionHandler('pause', () => pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => skipPrev());
    navigator.mediaSession.setActionHandler('nexttrack', () => skipNext());
    navigator.mediaSession.setActionHandler('stop', () => stop());
  } catch { /* ignore */ }
}

audio.addEventListener('timeupdate', () => {
  playerState.currentTime = audio.currentTime || 0;
  playerState.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  emit();
});

audio.addEventListener('play', () => {
  playerState.playing = true;
  playerState.loading = false;
  emit();
});

audio.addEventListener('pause', () => {
  playerState.playing = false;
  emit();
});

audio.addEventListener('error', () => {
  playerState.playing = false;
  playerState.loading = false;
  playerState.error = navigator.onLine ? t('audio_err_failed', 'Audio playback failed.') : t('audio_err_offline', 'Offline — connect to stream.');
  emit();
});

audio.addEventListener('ended', async () => {
  const repeat = state.prefs.repeatToFullCount;
  if (repeat && playerState.currentRepeat + 1 < playerState.targetRepeat) {
    playerState.currentRepeat++;
    if (state.prefs.countTowardStreakAudio && playerState.currentItem) {
      await setItemProgress(playerState.currentItem, playerState.currentCategory, playerState.currentRepeat, {
        prayer: playerState.currentPrayer,
      });
    }
    audio.currentTime = 0;
    audio.play().catch(() => {});
    emit();
    return;
  }

  if (state.prefs.countTowardStreakAudio && playerState.currentItem) {
    await setItemProgress(playerState.currentItem, playerState.currentCategory, playerState.targetRepeat, {
      prayer: playerState.currentPrayer,
      forceComplete: true,
    });
  }

  if (playerState.isPlayAllActive && playerState.queueIndex + 1 < playerState.queue.length) {
    await playQueueIndex(playerState.queueIndex + 1);
  } else {
    playerState.playing = false;
    playerState.isPlayAllActive = false;
    emit();
  }
});

async function playQueueIndex(idx) {
  const item = playerState.queue[idx];
  if (!item) return;
  playerState.queueIndex = idx;
  await playItem(item, playerState.currentCategory, {
    prayer: playerState.currentPrayer,
    keepQueue: true,
  });
}

export async function playItem(item, category = 'morning', { prayer = null, queue = null, keepQueue = false } = {}) {
  const ref = state.openDuaMapping[item.id];
  if (!ref) {
    showToast(t('audio_err_no_recording', 'No Muhammad Jumah recording is available for this dhikr.'));
    return;
  }
  if (!keepQueue) {
    playerState.queue = queue || [item];
    playerState.queueIndex = Math.max(0, playerState.queue.findIndex((x) => x.id === item.id));
    playerState.isPlayAllActive = !!queue;
  }
  playerState.currentItem = item;
  playerState.currentCategory = category;
  playerState.currentPrayer = prayer;
  playerState.targetRepeat = getTargetCountFor(item);
  playerState.currentRepeat = 0;
  playerState.loading = true;
  playerState.error = null;
  if (playerState.mode === 'HIDDEN') playerState.mode = 'MINI_BAR';
  emit();

  try {
    const info = await fetchOpenDuaAudioInfo(ref);
    if (!info?.url) throw new Error(t('audio_err_no_recording', 'No recording found.'));
    playerState.currentUrl = info.url;
    audio.src = info.url;
    audio.playbackRate = playerState.playbackRate;
    updateMediaSession();
    await audio.play();
  } catch (err) {
    playerState.loading = false;
    playerState.playing = false;
    playerState.error = err?.message || t('audio_err_failed', 'Audio playback failed.');
    emit();
  }
}

export function resume() {
  audio.play().catch(() => {});
}

export function pause() {
  audio.pause();
}

export function togglePlayPause() {
  if (playerState.playing) pause();
  else if (audio.src) resume();
}

export function replayCurrent() {
  if (!audio.src) return;
  playerState.currentRepeat = 0;
  audio.currentTime = 0;
  audio.play().catch(() => {});
  emit();
}

export function seekTo(seconds) {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = Math.max(0, Math.min(audio.duration, seconds));
  }
}

export function setPlaybackRate(rate) {
  playerState.playbackRate = rate;
  audio.playbackRate = rate;
  emit();
}

export function setOverlayMode(mode) {
  playerState.mode = mode;
  emit();
}

export function skipPrev() {
  if (playerState.queueIndex > 0) playQueueIndex(playerState.queueIndex - 1);
  else { audio.currentTime = 0; }
}

export function skipNext() {
  if (playerState.queueIndex + 1 < playerState.queue.length) playQueueIndex(playerState.queueIndex + 1);
}

export function setSleepTimer(minutes) {
  if (sleepInterval) clearInterval(sleepInterval);
  sleepInterval = null;
  playerState.sleepRemainingSec = Math.max(0, Math.round(minutes * 60));
  if (playerState.sleepRemainingSec > 0) {
    sleepInterval = setInterval(() => {
      playerState.sleepRemainingSec--;
      if (playerState.sleepRemainingSec <= 0) {
        clearInterval(sleepInterval);
        sleepInterval = null;
        pause();
      }
      emit();
    }, 1000);
  }
  emit();
}

export function stop() {
  audio.pause();
  audio.removeAttribute('src');
  if (sleepInterval) clearInterval(sleepInterval);
  sleepInterval = null;
  playerState.playing = false;
  playerState.loading = false;
  playerState.isPlayAllActive = false;
  playerState.sleepRemainingSec = 0;
  playerState.mode = 'HIDDEN';
  emit();
}
