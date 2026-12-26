/**
 * Floating audio overlay supporting MINI_BAR, EXPANDED, MINIMIZED_AVATAR, and HIDDEN.
 * Includes mandatory OpenDua attribution: Recitation by Muhammad Jumah (CC BY 4.0).
 */
import {
  playerState, subscribePlayer, togglePlayPause, seekTo, setPlaybackRate,
  setOverlayMode, skipPrev, skipNext, setSleepTimer, stop,
} from '../audio/audioPlayer.js';
import { state, t, updatePrefs } from '../state/store.js';
import { localizedTitle } from '../core/i18n.js';
import { escapeHtml } from './modals.js';
import { ICONS } from './icons.js';

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function mountAudioOverlay() {
  const root = document.getElementById('audio-overlay-root');
  if (!root) return;

  const render = () => {
    if (playerState.mode === 'HIDDEN' || !playerState.currentItem) {
      root.innerHTML = '';
      return;
    }
    const title = localizedTitle(playerState.currentItem, state.prefs.selectedLanguage);
    const sub = playerState.error
      ? playerState.error
      : playerState.loading
        ? t('loading_recitation', 'Loading recitation…')
        : `${t('reciter_name', 'Muhammad Jumah')} · ${playerState.currentRepeat + 1}/${playerState.targetRepeat}`;

    if (playerState.mode === 'MINIMIZED_AVATAR') {
      root.innerHTML = `<button type="button" class="audio-avatar" data-mode="MINI_BAR" aria-label="Expand audio player">MJ</button>`;
      root.querySelector('[data-mode]')?.addEventListener('click', () => setOverlayMode('MINI_BAR'));
      return;
    }

    if (playerState.mode === 'MINI_BAR') {
      root.innerHTML = `
        <div class="audio-mini">
          <button type="button" class="icon-btn" style="width:36px;height:36px" data-toggle aria-label="${playerState.playing ? 'Pause' : 'Play'}">
            ${playerState.playing ? ICONS.pause() : ICONS.play()}
          </button>
          <div class="audio-mini__meta" data-mode="EXPANDED" style="cursor:pointer">
            <div class="audio-mini__title">${escapeHtml(title)}</div>
            <div class="audio-mini__sub">${escapeHtml(sub)}</div>
          </div>
          <button type="button" class="icon-btn" style="width:34px;height:34px" data-mode="EXPANDED" aria-label="Expand">${ICONS.maximize()}</button>
          <button type="button" class="icon-btn" style="width:34px;height:34px" data-stop aria-label="Close audio">${ICONS.close()}</button>
        </div>`;
    } else {
      const rates = [0.75, 1, 1.25, 1.5, 2];
      root.innerHTML = `
        <div class="audio-expanded stack" style="gap:0.65rem">
          <div class="row row--between">
            <div style="min-width:0">
              <div style="font-weight:700;font-size:0.96rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(title)}</div>
              <div style="font-size:0.74rem;color:rgba(240,232,210,0.78)">${escapeHtml(sub)}</div>
            </div>
            <div class="row" style="gap:0.3rem">
              <button type="button" class="icon-btn" style="width:34px;height:34px" data-mode="MINI_BAR" aria-label="Minimize">${ICONS.minimize()}</button>
              <button type="button" class="icon-btn" style="width:34px;height:34px" data-mode="MINIMIZED_AVATAR" aria-label="Float">MJ</button>
              <button type="button" class="icon-btn" style="width:34px;height:34px" data-stop aria-label="Stop">${ICONS.close()}</button>
            </div>
          </div>
          <div>
            <input type="range" min="0" max="${Math.max(1, Math.floor(playerState.duration))}" value="${Math.floor(playerState.currentTime)}" data-seek aria-label="Seek"/>
            <div class="row row--between" style="font-size:0.72rem;opacity:0.78">
              <span>${fmtTime(playerState.currentTime)}</span>
              <span>${fmtTime(playerState.duration)}</span>
            </div>
          </div>
          <div class="row" style="justify-content:center;gap:0.9rem">
            <button type="button" class="icon-btn" data-prev aria-label="Previous">${ICONS.prev()}</button>
            <button type="button" class="icon-btn" style="width:48px;height:48px;background:var(--accent);color:var(--accent-contrast)" data-toggle aria-label="${playerState.playing ? 'Pause' : 'Play'}">
              ${playerState.playing ? ICONS.pause() : ICONS.play()}
            </button>
            <button type="button" class="icon-btn" data-next aria-label="Next">${ICONS.next()}</button>
          </div>
          <div class="row row--between row--wrap" style="font-size:0.78rem">
            <div class="row" style="gap:0.25rem">
              ${rates.map((r) => `<button type="button" class="btn btn--sm ${playerState.playbackRate === r ? 'btn--primary' : ''}" data-rate="${r}">${r}×</button>`).join('')}
            </div>
            <select class="select" style="width:auto;min-height:34px;padding:0.2rem 0.5rem;font-size:0.76rem" data-sleep aria-label="Sleep timer">
              <option value="0">${playerState.sleepRemainingSec > 0 ? fmtTime(playerState.sleepRemainingSec) : 'Timer: Off'}</option>
              <option value="5">5 min</option>
              <option value="15">15 min</option>
              <option value="30">30 min</option>
            </select>
          </div>
          <div class="row row--wrap" style="font-size:0.78rem">
            <label class="row" style="gap:0.35rem;cursor:pointer">
              <input type="checkbox" data-repeat ${state.prefs.repeatToFullCount ? 'checked' : ''} style="accent-color:var(--accent)"/>
              <span>${escapeHtml(t('opendua_repeats', 'Repeat to full count'))}</span>
            </label>
            <label class="row" style="gap:0.35rem;cursor:pointer">
              <input type="checkbox" data-count-streak ${state.prefs.countTowardStreakAudio ? 'checked' : ''} style="accent-color:var(--accent)"/>
              <span>Count toward progress</span>
            </label>
          </div>
          <div style="font-size:0.68rem;opacity:0.72;text-align:center">
            Recitation by Muhammad Jumah for OpenDua · <a href="https://opendua.org/licence/audio" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">CC BY 4.0</a>
          </div>
        </div>`;
    }

    root.querySelector('[data-toggle]')?.addEventListener('click', togglePlayPause);
    root.querySelector('[data-stop]')?.addEventListener('click', stop);
    root.querySelector('[data-prev]')?.addEventListener('click', skipPrev);
    root.querySelector('[data-next]')?.addEventListener('click', skipNext);
    root.querySelectorAll('[data-mode]').forEach((b) =>
      b.addEventListener('click', () => setOverlayMode(b.dataset.mode))
    );
    root.querySelector('[data-seek]')?.addEventListener('input', (e) => seekTo(Number(e.target.value)));
    root.querySelectorAll('[data-rate]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = Number(b.dataset.rate);
        setPlaybackRate(r);
        updatePrefs({ audioPlaybackRate: r });
      })
    );
    root.querySelector('[data-sleep]')?.addEventListener('change', (e) => {
      const m = Number(e.target.value);
      if (m > 0) setSleepTimer(m);
    });
    root.querySelector('[data-repeat]')?.addEventListener('change', (e) =>
      updatePrefs({ repeatToFullCount: e.target.checked })
    );
    root.querySelector('[data-count-streak]')?.addEventListener('change', (e) =>
      updatePrefs({ countTowardStreakAudio: e.target.checked })
    );
  };

  subscribePlayer(render);
  render();
}
