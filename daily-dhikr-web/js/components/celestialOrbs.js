/**
 * Hyperrealistic Sun, Sunset Sun, and dynamic live-phase 3D Moon renderers
 * for the Now Dhikr hero container in /daily-dhikr-web/.
 *
 * Lunar phase fraction and waxing/waning convention are strictly preserved from
 * ./core/lunarCalendar.js (0 = new, 0.25 = first quarter [right lit], 0.5 = full,
 * 0.75 = last quarter [left lit]).
 */

const SUN_ASSET_URL = './assets/celestial/sun-realistic.webp';
const SUNSET_ASSET_URL = './assets/celestial/sunset-realistic.webp';
const MOON_TEXTURE_URL = './assets/celestial/moon-texture.webp';

// In the processed 480x480 moon-texture.webp, the full-moon disc radius is 0.44 * 480.
const MOON_TEX_DISC_RATIO = 0.44;
const MOON_CANVAS_SIZE = 384;
// Rendered disc radius inside the 384x384 canvas (balanced harmoniously with the supplied Morning & Evening Sun discs).
const MOON_DISC_NORM_R = 0.315;

let moonTexturePromise = null;
let moonTextureCache = null;
const moonPhaseCache = new Map();
const MAX_PHASE_CACHE = 16;

export function computeMoonTerminatorPath(phaseFraction, cx = 50, cy = 50, r = 30) {
  const f = Number.isFinite(phaseFraction) ? ((phaseFraction % 1) + 1) % 1 : 0.25;
  if (f <= 0.015 || f >= 0.985) {
    return { kind: 'new', phase: f, illumination: 0, isWaxing: true, path: '' };
  }
  if (Math.abs(f - 0.5) < 0.015) {
    return {
      kind: 'full',
      phase: f,
      illumination: 1,
      isWaxing: true,
      path: `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`,
    };
  }

  const isWaxing = f < 0.5;
  const cosPhase = Math.cos(f * 2 * Math.PI); // +1 new -> 0 quarter -> -1 full
  const illumination = (1 - cosPhase) / 2;
  const rx = Math.abs(cosPhase) * r;
  const sweepA = isWaxing ? 1 : 0; // Right limb if waxing, Left limb if waning
  const sweepB = isWaxing
    ? (cosPhase >= 0 ? 0 : 1) // Waxing: crescent curves right (0), gibbous curves left (1)
    : (cosPhase < 0 ? 0 : 1); // Waning: gibbous curves right (0), crescent curves left (1)

  const returnArc = rx < 0.45
    ? `L ${cx} ${cy - r}`
    : `A ${rx.toFixed(2)} ${r} 0 0 ${sweepB} ${cx} ${cy - r}`;

  const path = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweepA} ${cx} ${cy + r} ${returnArc} Z`;
  return {
    kind: isWaxing ? (cosPhase >= 0 ? 'waxing_crescent' : 'waxing_gibbous') : (cosPhase < 0 ? 'waning_gibbous' : 'waning_crescent'),
    isWaxing,
    phase: f,
    illumination,
    rx,
    sweepA,
    sweepB,
    path,
  };
}

/**
 * 1. Morning — Isolated golden morning sun as seen from Earth with natural radial rays.
 */
export function renderRealisticSunSvg({ className = 'home-hero__orb' } = {}) {
  return `
    <span class="${className} home-hero__orb--sun" aria-hidden="true">
      <img
        class="home-hero__orb-img"
        src="${SUN_ASSET_URL}"
        alt=""
        width="760"
        height="760"
        decoding="async"
        fetchpriority="high"
      />
    </span>`;
}

/**
 * 2. Evening — Isolated warm amber/orange-red sunset solar disc with gentle rays.
 */
export function renderEveningSunsetSvg({ className = 'home-hero__orb' } = {}) {
  return `
    <span class="${className} home-hero__orb--sunset" aria-hidden="true">
      <img
        class="home-hero__orb-img"
        src="${SUNSET_ASSET_URL}"
        alt=""
        width="760"
        height="760"
        decoding="async"
        fetchpriority="high"
      />
    </span>`;
}

/**
 * 3. Bedtime / Night — Isolated natural Earth-view moon driven live by phaseFraction.
 * Renders an instant accurate SVG fallback while moon-texture.webp loads, then hydrates
 * to a clean transparent <canvas> with natural photographic phase illumination via hydrateMoonCanvases().
 */
export function renderRealisticMoonSvg(phaseFraction, { idPrefix = 'moonHero', className = 'home-hero__orb', period = 'bedtime', showStars = false } = {}) {
  const f = Number.isFinite(phaseFraction) ? ((phaseFraction % 1) + 1) % 1 : 0.25;
  const discR = 31.5;
  const geom = computeMoonTerminatorPath(f, 50, 50, discR);

  const fallbackSvg = `
    <svg class="home-hero__moon-fallback" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <clipPath id="${idPrefix}_discClip">
          <circle cx="50" cy="50" r="${discR}"/>
        </clipPath>
        <radialGradient id="${idPrefix}_sunlit" cx="46%" cy="42%" r="60%">
          <stop offset="0%" stop-color="#F6F8FB"/>
          <stop offset="68%" stop-color="#D7DDE5"/>
          <stop offset="100%" stop-color="#B0B8C4"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_earth" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#293242"/>
          <stop offset="100%" stop-color="#171D29"/>
        </radialGradient>
        <filter id="${idPrefix}_soft" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="1.15"/>
        </filter>
        <mask id="${idPrefix}_litMask">
          <rect x="0" y="0" width="100" height="100" fill="black"/>
          <g clip-path="url(#${idPrefix}_discClip)">
            ${geom.path ? `<path d="${geom.path}" fill="white" filter="url(#${idPrefix}_soft)"/>` : ''}
          </g>
        </mask>
      </defs>
      <circle cx="50" cy="50" r="${discR}" fill="url(#${idPrefix}_earth)" opacity="0.58"/>
      <g clip-path="url(#${idPrefix}_discClip)" mask="url(#${idPrefix}_litMask)">
        <circle cx="50" cy="50" r="${discR}" fill="url(#${idPrefix}_sunlit)"/>
      </g>
    </svg>`;

  return `
    <span
      class="${className} home-hero__orb--moon"
      data-moon-orb
      data-moon-phase="${f.toFixed(6)}"
      data-moon-period="${period}"
      data-moon-stars="${showStars ? '1' : '0'}"
      aria-hidden="true"
    >
      ${fallbackSvg}
      <canvas class="home-hero__moon-canvas" width="${MOON_CANVAS_SIZE}" height="${MOON_CANVAS_SIZE}"></canvas>
    </span>`;
}

function loadMoonTexture() {
  if (moonTextureCache) return Promise.resolve(moonTextureCache);
  if (moonTexturePromise) return moonTexturePromise;

  moonTexturePromise = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const size = MOON_CANVAS_SIZE;
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Fit full-moon disc cleanly to MOON_DISC_NORM_R * size centered at (size/2, size/2).
      const srcDiscRatio = MOON_TEX_DISC_RATIO;
      const scale = MOON_DISC_NORM_R / srcDiscRatio;
      const drawW = size * scale;
      const drawH = size * scale;
      const dx = (size - drawW) * 0.5;
      const dy = (size - drawH) * 0.5;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const pixels = ctx.getImageData(0, 0, size, size).data;
      const lum = new Float32Array(size * size);
      for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
        lum[i] = (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255;
      }

      moonTextureCache = { size, pixels, lum };
      resolve(moonTextureCache);
    };
    img.onerror = (err) => {
      moonTexturePromise = null;
      reject(err);
    };
    img.src = MOON_TEXTURE_URL;
  });

  return moonTexturePromise;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function renderPhaseToOffscreen(phaseFraction, period, showStars, tex) {
  const f = Number.isFinite(phaseFraction) ? ((phaseFraction % 1) + 1) % 1 : 0.25;
  const bucket = Math.round(f * 360) % 360;
  const key = `${bucket}|${period}|${showStars ? 1 : 0}`;
  const cached = moonPhaseCache.get(key);
  if (cached) return cached;

  const size = tex.size;
  const pixels = tex.pixels;
  const lum = tex.lum;
  const discR = size * MOON_DISC_NORM_R;
  const half = (size - 1) * 0.5;

  // Illumination vector preserving lunarCalendar.js & northern-hemisphere convention:
  // f=0 New -> S=(0,0,-1); f=0.25 First Quarter (right lit) -> S=(+1,0,0);
  // f=0.5 Full -> S=(0,0,+1); f=0.75 Last Quarter (left lit) -> S=(-1,0,0).
  const theta = f * Math.PI * 2;
  const sx = Math.sin(theta);
  const sz = -Math.cos(theta);
  const sy = -0.04;
  const sLen = Math.hypot(sx, sy, sz);
  const lX = sx / sLen;
  const lY = sy / sLen;
  const lZ = sz / sLen;

  const illumination = (1 - Math.cos(theta)) * 0.5;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const outCtx = outCanvas.getContext('2d');

  // Pure isolated lunar disc on transparent canvas — NO decorative stars, NO outer ring, NO halo box
  const moonLayer = outCtx.createImageData(size, size);
  const md = moonLayer.data;

  // Subtle neutral Earthshine strength so the dark portion still reads gently like the real moon from Earth
  const earthAlphaBase = 0.28 + (1 - illumination) * 0.26; // ~0.54 at New Moon, ~0.34 at Crescent/Quarter

  for (let y = 0; y < size; y++) {
    const ny = (y - half) / discR;
    const ny2 = ny * ny;
    for (let x = 0; x < size; x++) {
      const nx = (x - half) / discR;
      const r2 = nx * nx + ny2;
      if (r2 > 1.015) continue;

      const idx = y * size + x;
      const p = idx * 4;
      const dist = Math.sqrt(r2);
      // Clean antialiased circular cutout edge
      const edgeA = clamp01((1.005 - dist) / 0.015);
      if (edgeA <= 0.004) continue;

      const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, r2)));
      const texR = pixels[p];
      const texG = pixels[p + 1];
      const texB = pixels[p + 2];

      const dot = nx * lX + ny * lY + nz * lZ;
      // Soft photographic terminator transition matching how the real Moon shades in Earth's sky
      const termMask = smoothstep(-0.085, 0.14, dot);

      // Gentle photographic phase falloff — preserves the real pearl-ivory texture without harsh CGI contrast
      const softPhase = Math.pow(Math.max(0, dot), 0.34);
      const fullFactor = 0.90 + smoothstep(0.32, 0.50, Math.min(f, 1 - f)) * 0.12;
      const litGain = (0.76 + 0.28 * softPhase) * fullFactor;

      // Very subtle cool silver-slate Earthshine matching the supplied moon.jpeg aesthetic
      const earthNorm = 0.34 + lum[idx] * 0.66;
      const er = texR * 0.40 * earthNorm + 20;
      const eg = texG * 0.43 * earthNorm + 25;
      const eb = texB * 0.49 * earthNorm + 35;

      const sr = Math.min(255, texR * litGain);
      const sg = Math.min(255, texG * litGain);
      const sb = Math.min(255, texB * litGain);

      // Blend RGB and alpha cleanly: sunlit side is 100% opaque, unlit side softly translucent
      const finalR = Math.round(er * (1 - termMask) + sr * termMask);
      const finalG = Math.round(eg * (1 - termMask) + sg * termMask);
      const finalB = Math.round(eb * (1 - termMask) + sb * termMask);
      const phaseAlpha = earthAlphaBase * (1 - termMask) + 1.0 * termMask;

      md[p] = finalR;
      md[p + 1] = finalG;
      md[p + 2] = finalB;
      md[p + 3] = Math.round(edgeA * phaseAlpha * 255);
    }
  }

  outCtx.putImageData(moonLayer, 0, 0);

  if (moonPhaseCache.size >= MAX_PHASE_CACHE) {
    const oldest = moonPhaseCache.keys().next().value;
    if (oldest !== undefined) moonPhaseCache.delete(oldest);
  }
  moonPhaseCache.set(key, outCanvas);
  return outCanvas;
}

/**
 * Renders a specific live lunar phase onto a target <canvas> element.
 */
export async function renderMoonPhaseToCanvas(canvas, phaseFraction, { period = 'bedtime', showStars = false } = {}) {
  if (!canvas) return false;
  const tex = await loadMoonTexture();
  if (!canvas.isConnected) return false;
  const rendered = renderPhaseToOffscreen(phaseFraction, period, showStars, tex);
  if (canvas.width !== rendered.width) canvas.width = rendered.width;
  if (canvas.height !== rendered.height) canvas.height = rendered.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(rendered, 0, 0);
  return true;
}

/**
 * Hydrates all live Moon orbs inside the provided root element using the real-time
 * lunar phase supplied via data-moon-phase from lunarCalendar.js.
 */
export function hydrateMoonCanvases(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const orbs = root.querySelectorAll('[data-moon-orb]');
  orbs.forEach((orb) => {
    const canvas = orb.querySelector('.home-hero__moon-canvas');
    if (!canvas) return;
    const phase = Number.parseFloat(orb.dataset.moonPhase);
    const period = orb.dataset.moonPeriod || 'bedtime';
    const showStars = orb.dataset.moonStars === '1';
    renderMoonPhaseToCanvas(canvas, phase, { period, showStars })
      .then((ok) => {
        if (ok && orb.isConnected) orb.classList.add('is-ready');
      })
      .catch(() => {
        // Fallback inline SVG remains cleanly visible if texture fails to load offline.
      });
  });
}
