/**
 * Renders the time-aware Day/Night background (Morning-web.jpeg / Evening-web.jpeg or custom uploaded image)
 * with theme color tint and contrast scrim (without floating celestial overlays).
 */
import { state, getIsDay } from '../state/store.js';
import { MORNING_BG_SRC, EVENING_BG_SRC } from '../core/themeEngine.js';

export function updateAtmosphericBg() {
  const host = document.getElementById('atmospheric-bg');
  if (!host) return;
  const isDay = getIsDay();
  const customUrl = isDay ? state.customBgMorningUrl : state.customBgEveningUrl;
  const src = customUrl || (isDay ? MORNING_BG_SRC : EVENING_BG_SRC);

  host.innerHTML = `
    <img class="atmospheric-bg__img" src="${src}" alt="" />
    <div class="atmospheric-bg__tint"></div>
    <div class="atmospheric-bg__scrim"></div>
  `;
}
