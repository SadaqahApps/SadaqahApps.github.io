/**
 * Realistic astronomical Sun, Sunset Sun, and dynamic Lunar-Phase Moon SVG renderers
 * for the Now Dhikr hero container.
 */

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
 * 1. Morning — Rising Sun with warm golden sunlight, soft volumetric rays, and natural glow.
 */
export function renderRealisticSunSvg({ idPrefix = 'heroSun', className = 'home-hero__orb', includeRays = true } = {}) {
  const cx = 50;
  const cy = 48;
  const sunR = 20.5;

  // Broad volumetric sunlight wedges + crisp feathered rays fanning smoothly outward
  const wedgeSpecs = [
    { angle: -72, spread: 16, len: 52, op: 0.16 },
    { angle: -42, spread: 15, len: 54, op: 0.24 },
    { angle: -16, spread: 17, len: 56, op: 0.28 },
    { angle: 12, spread: 15, len: 54, op: 0.24 },
    { angle: 40, spread: 16, len: 50, op: 0.18 },
    { angle: -108, spread: 16, len: 48, op: 0.14 },
    { angle: -142, spread: 18, len: 48, op: 0.16 },
    { angle: 148, spread: 16, len: 46, op: 0.13 },
  ];

  // Visible luminous golden solar shafts (tapered softly, fading to 0 at tips)
  const shaftSpecs = Array.from({ length: 16 }, (_, i) => {
    const angle = i * 22.5 - 90;
    const isMajor = i % 2 === 0;
    return {
      angle,
      len: isMajor ? 47 : 39,
      halfWidth: isMajor ? 2.1 : 1.35,
      op: isMajor ? 0.42 : 0.28,
    };
  });

  const rayDefs = includeRays
    ? [
        ...wedgeSpecs.map((spec, idx) => {
          const rad = (spec.angle * Math.PI) / 180;
          const mx = cx + Math.cos(rad) * spec.len;
          const my = cy + Math.sin(rad) * spec.len;
          return `
            <linearGradient id="${idPrefix}_wedge_${idx}" x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" gradientUnits="userSpaceOnUse">
              <stop offset="28%" stop-color="#FFF7D0" stop-opacity="${spec.op}"/>
              <stop offset="72%" stop-color="#FFD464" stop-opacity="${(spec.op * 0.45).toFixed(2)}"/>
              <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
            </linearGradient>`;
        }),
        ...shaftSpecs.map((spec, idx) => {
          const rad = (spec.angle * Math.PI) / 180;
          const x1 = cx + Math.cos(rad) * (sunR * 0.92);
          const y1 = cy + Math.sin(rad) * (sunR * 0.92);
          const x2 = cx + Math.cos(rad) * spec.len;
          const y2 = cy + Math.sin(rad) * spec.len;
          return `
            <linearGradient id="${idPrefix}_shaft_${idx}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFF9DB" stop-opacity="${spec.op}"/>
              <stop offset="55%" stop-color="#FFE07D" stop-opacity="${(spec.op * 0.52).toFixed(2)}"/>
              <stop offset="100%" stop-color="#FBBF24" stop-opacity="0"/>
            </linearGradient>`;
        }),
      ].join('')
    : '';

  const raysMarkup = includeRays
    ? [
        ...wedgeSpecs.map((spec, idx) => {
          const a1 = ((spec.angle - spec.spread / 2) * Math.PI) / 180;
          const a2 = ((spec.angle + spec.spread / 2) * Math.PI) / 180;
          const x1 = cx + Math.cos(a1) * spec.len;
          const y1 = cy + Math.sin(a1) * spec.len;
          const x2 = cx + Math.cos(a2) * spec.len;
          const y2 = cy + Math.sin(a2) * spec.len;
          return `<polygon points="${cx},${cy} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="url(#${idPrefix}_wedge_${idx})"/>`;
        }),
        ...shaftSpecs.map((spec, idx) => {
          const rad = (spec.angle * Math.PI) / 180;
          const perp = rad + Math.PI / 2;
          const bx = cx + Math.cos(rad) * (sunR * 0.85);
          const by = cy + Math.sin(rad) * (sunR * 0.85);
          const b1x = bx + Math.cos(perp) * spec.halfWidth;
          const b1y = by + Math.sin(perp) * spec.halfWidth;
          const b2x = bx - Math.cos(perp) * spec.halfWidth;
          const b2y = by - Math.sin(perp) * spec.halfWidth;
          const tx = cx + Math.cos(rad) * spec.len;
          const ty = cy + Math.sin(rad) * spec.len;
          return `<polygon points="${b1x.toFixed(1)},${b1y.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} ${b2x.toFixed(1)},${b2y.toFixed(1)}" fill="url(#${idPrefix}_shaft_${idx})"/>`;
        }),
      ].join('')
    : '';

  return `
    <svg class="${className}" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        ${rayDefs}
        <radialGradient id="${idPrefix}_morningMist" cx="50%" cy="68%" r="50%">
          <stop offset="0%" stop-color="#FFE694" stop-opacity="0.34"/>
          <stop offset="65%" stop-color="#FBBF24" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_coronaOuter" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stop-color="#FFFDF0" stop-opacity="0.98"/>
          <stop offset="36%" stop-color="#FFE48F" stop-opacity="0.62"/>
          <stop offset="70%" stop-color="#F59E0B" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#D97706" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_coronaInner" cx="50%" cy="50%" r="50%">
          <stop offset="46%" stop-color="#FFF8DC" stop-opacity="0.96"/>
          <stop offset="78%" stop-color="#FFD05B" stop-opacity="0.54"/>
          <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_photosphere" cx="42%" cy="38%" r="62%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="28%" stop-color="#FFFBE4"/>
          <stop offset="64%" stop-color="#FFDB6E"/>
          <stop offset="88%" stop-color="#F59E0B"/>
          <stop offset="100%" stop-color="#D97706"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_limbWarmth" cx="64%" cy="68%" r="54%">
          <stop offset="0%" stop-color="#D97706" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#D97706" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="68" rx="44" ry="20" fill="url(#${idPrefix}_morningMist)"/>
      <circle cx="${cx}" cy="${cy}" r="49" fill="url(#${idPrefix}_coronaOuter)"/>
      ${raysMarkup}
      <circle cx="${cx}" cy="${cy}" r="28.5" fill="url(#${idPrefix}_coronaInner)"/>
      <circle cx="${cx}" cy="${cy}" r="${sunR}" fill="url(#${idPrefix}_photosphere)"/>
      <circle cx="${cx}" cy="${cy}" r="${sunR}" fill="url(#${idPrefix}_limbWarmth)"/>
      <circle cx="${cx}" cy="${cy}" r="${(sunR - 0.2).toFixed(1)}" fill="none" stroke="rgba(255, 251, 224, 0.72)" stroke-width="0.7"/>
    </svg>`;
}

/**
 * 2. Evening — Realistic setting sun descending toward the horizon with warm orange, gold, and crimson tones.
 */
export function renderEveningSunsetSvg({ idPrefix = 'heroSunset', className = 'home-hero__orb' } = {}) {
  const cx = 50;
  const cy = 58;
  const sunR = 20.5;
  const horizonY = 67;

  return `
    <svg class="${className}" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <clipPath id="${idPrefix}_frameClip">
          <circle cx="50" cy="50" r="48"/>
        </clipPath>
        <clipPath id="${idPrefix}_aboveHorizon">
          <rect x="0" y="0" width="100" height="${horizonY + 1}"/>
        </clipPath>
        <clipPath id="${idPrefix}_sunDiscClip">
          <circle cx="${cx}" cy="${cy}" r="${sunR}"/>
        </clipPath>
        <radialGradient id="${idPrefix}_skyBloom" cx="50%" cy="62%" r="54%">
          <stop offset="0%" stop-color="#FFB74D" stop-opacity="0.78"/>
          <stop offset="38%" stop-color="#F97316" stop-opacity="0.52"/>
          <stop offset="68%" stop-color="#C2410C" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#7C2D12" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_sunsetCorona" cx="50%" cy="56%" r="50%">
          <stop offset="0%" stop-color="#FFF0B8" stop-opacity="0.92"/>
          <stop offset="36%" stop-color="#FF9A3C" stop-opacity="0.62"/>
          <stop offset="72%" stop-color="#DC2626" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#991B1B" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${idPrefix}_settingSun" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#FFF3B8"/>
          <stop offset="32%" stop-color="#FFB347"/>
          <stop offset="66%" stop-color="#F97316"/>
          <stop offset="90%" stop-color="#DC2626"/>
          <stop offset="100%" stop-color="#991B1B"/>
        </linearGradient>
        <radialGradient id="${idPrefix}_sunCoreGlow" cx="46%" cy="34%" r="54%">
          <stop offset="0%" stop-color="#FFFCE6" stop-opacity="0.78"/>
          <stop offset="55%" stop-color="#FFCC66" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#EA580C" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${idPrefix}_horizonBand" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stop-color="#FF8C42" stop-opacity="0"/>
          <stop offset="28%" stop-color="#FFB257" stop-opacity="0.58"/>
          <stop offset="50%" stop-color="#FFE08C" stop-opacity="0.88"/>
          <stop offset="72%" stop-color="#FFB257" stop-opacity="0.58"/>
          <stop offset="100%" stop-color="#FF8C42" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${idPrefix}_horizonTerrain" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#2D1635" stop-opacity="0.94"/>
          <stop offset="55%" stop-color="#1E1028" stop-opacity="0.78"/>
          <stop offset="100%" stop-color="#140B1D" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${idPrefix}_waterGlow" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#FFB347" stop-opacity="0.55"/>
          <stop offset="55%" stop-color="#EA580C" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#9A3412" stop-opacity="0"/>
        </linearGradient>
      </defs>

      <g clip-path="url(#${idPrefix}_frameClip)">
        <!-- Warm evening atmospheric sky dome -->
        <circle cx="50" cy="54" r="47" fill="url(#${idPrefix}_skyBloom)"/>
        <circle cx="${cx}" cy="${cy - 2}" r="36" fill="url(#${idPrefix}_sunsetCorona)"/>

        <!-- Subtle horizon sunset glow band -->
        <ellipse cx="50" cy="${horizonY}" rx="44" ry="8.5" fill="url(#${idPrefix}_horizonBand)"/>

        <!-- Descending sun clipped gracefully at the horizon -->
        <g clip-path="url(#${idPrefix}_aboveHorizon)">
          <g clip-path="url(#${idPrefix}_sunDiscClip)">
            <circle cx="${cx}" cy="${cy}" r="${sunR}" fill="url(#${idPrefix}_settingSun)"/>
            <circle cx="${cx}" cy="${cy}" r="${sunR}" fill="url(#${idPrefix}_sunCoreGlow)"/>
            <!-- Delicate horizontal atmospheric haze bands near the horizon -->
            <rect x="24" y="${horizonY - 9}" width="52" height="1.6" rx="0.8" fill="rgba(124, 45, 18, 0.24)"/>
            <rect x="24" y="${horizonY - 4.5}" width="52" height="2.0" rx="1.0" fill="rgba(127, 29, 29, 0.28)"/>
          </g>
        </g>

        <!-- Distant sunset horizon ridge and warm twilight reflection below -->
        <path d="M 4 ${horizonY + 1.5} Q 20 ${horizonY - 2}, 35 ${horizonY} T 66 ${horizonY - 0.5} Q 82 ${horizonY - 2.2}, 96 ${horizonY + 1.5} L 96 92 L 4 92 Z" fill="url(#${idPrefix}_horizonTerrain)"/>
        <ellipse cx="50" cy="${horizonY + 5.5}" rx="20" ry="2.2" fill="url(#${idPrefix}_waterGlow)"/>
        <ellipse cx="50" cy="${horizonY + 9.5}" rx="12" ry="1.4" fill="url(#${idPrefix}_waterGlow)" opacity="0.72"/>
        <ellipse cx="50" cy="${horizonY + 13}" rx="7" ry="1.0" fill="url(#${idPrefix}_waterGlow)" opacity="0.45"/>
      </g>
    </svg>`;
}

/**
 * 3. Bedtime — Astronomically accurate realistic moon reflecting current lunar phase & surface topography.
 */
export function renderRealisticMoonSvg(phaseFraction, { idPrefix = 'moonHero', className = 'home-hero__orb', period = 'bedtime', showStars = true } = {}) {
  const geom = computeMoonTerminatorPath(phaseFraction, 50, 50, 30);
  const isBed = period === 'bedtime';
  const haloTint = isBed ? '#9DEBE2' : '#DCE4FF';
  const glowStrength = Math.max(0.16, 0.16 + geom.illumination * 0.28);
  // Orient crater inner-rim sunlight direction subtly toward the lit hemisphere
  const craterLitOffset = geom.isWaxing ? -0.35 : 0.35;

  const mariaMarkup = `
    <g opacity="0.46" fill="#6D7484">
      <path d="M 29 33 C 34 27, 43 28, 46 33 C 49 38, 45 45, 39 45 C 33 45, 26 39, 29 33 Z"/>
      <path d="M 48 31 C 53 27.5, 60.5 30.5, 61.5 36 C 62.5 41.5, 56.5 44.5, 51 42 C 47 39.5, 45.5 34, 48 31 Z"/>
      <path d="M 55 41 C 61.5 39.5, 67.5 44, 66.5 50.5 C 65.5 56, 57 57.5, 52 53 C 49 49.5, 50.5 42.5, 55 41 Z"/>
      <ellipse cx="70.5" cy="39.5" rx="3.4" ry="4.4" transform="rotate(-14 70.5 39.5)"/>
      <path d="M 23.5 44 C 27.5 38.5, 35.5 41.5, 37.5 49 C 39.5 56.5, 34.5 64, 28.5 61 C 22.5 58, 20.5 50, 23.5 44 Z"/>
      <ellipse cx="44" cy="58.5" rx="6.5" ry="4.4" transform="rotate(13 44 58.5)" opacity="0.78"/>
      <ellipse cx="59.5" cy="56.5" rx="4.2" ry="3.1" transform="rotate(-10 59.5 56.5)" opacity="0.65"/>
    </g>
    <g opacity="0.30" fill="#4E5566">
      <circle cx="38" cy="37" r="4.3"/>
      <circle cx="57" cy="47" r="3.8"/>
      <circle cx="31" cy="53" r="3.4"/>
      <ellipse cx="46" cy="27" rx="2.4" ry="1.4"/>
    </g>
    <!-- Faint highland ejecta ray system around Tycho -->
    <g stroke="#FFFFFF" stroke-linecap="round" opacity="0.16">
      <line x1="42" y1="67" x2="34" y2="56" stroke-width="0.6"/>
      <line x1="42" y1="67" x2="49" y2="54" stroke-width="0.5"/>
      <line x1="42" y1="67" x2="55" y2="62" stroke-width="0.45"/>
      <line x1="42" y1="67" x2="31" y2="65" stroke-width="0.4"/>
    </g>
    <!-- Relief impact craters with subtle sunlit inner wall vs floor shadow -->
    <g>
      <circle cx="42" cy="67" r="2.7" fill="rgba(72,78,92,0.44)"/>
      <circle cx="${(42 + craterLitOffset).toFixed(2)}" cy="67" r="2.4" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="0.55"/>
      <circle cx="36" cy="47" r="2.0" fill="rgba(68,74,88,0.42)"/>
      <circle cx="${(36 + craterLitOffset).toFixed(2)}" cy="47" r="1.7" fill="none" stroke="rgba(255,255,255,0.38)" stroke-width="0.45"/>
      <circle cx="59" cy="61" r="2.2" fill="rgba(68,74,88,0.42)"/>
      <circle cx="${(59 + craterLitOffset).toFixed(2)}" cy="61" r="1.9" fill="none" stroke="rgba(255,255,255,0.36)" stroke-width="0.45"/>
      <circle cx="51" cy="29" r="1.5" fill="rgba(68,74,88,0.38)"/>
      <circle cx="${(51 + craterLitOffset).toFixed(2)}" cy="29" r="1.3" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="0.4"/>
      <circle cx="28" cy="41" r="1.3" fill="rgba(255,255,255,0.32)"/>
    </g>`;

  const starsMarkup = showStars
    ? `
      <circle cx="16" cy="27" r="1.1" fill="#F8FAFF" opacity="0.82"/>
      <circle cx="83" cy="24" r="1.25" fill="#FFF7DF" opacity="0.78"/>
      <circle cx="13.5" cy="62" r="0.8" fill="#DCE8FF" opacity="0.60"/>
      <circle cx="85" cy="69" r="0.95" fill="#FFF8E8" opacity="0.66"/>
      <circle cx="75" cy="15" r="0.7" fill="#E0EEFF" opacity="0.52"/>
    `
    : '';

  return `
    <svg class="${className}" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <clipPath id="${idPrefix}_discClip">
          <circle cx="50" cy="50" r="30"/>
        </clipPath>
        <radialGradient id="${idPrefix}_halo" cx="50%" cy="50%" r="50%">
          <stop offset="34%" stop-color="${haloTint}" stop-opacity="${glowStrength.toFixed(2)}"/>
          <stop offset="72%" stop-color="${haloTint}" stop-opacity="${(glowStrength * 0.34).toFixed(2)}"/>
          <stop offset="100%" stop-color="${haloTint}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_sunlitRegolith" cx="44%" cy="38%" r="62%">
          <stop offset="0%" stop-color="#FFFDF8"/>
          <stop offset="50%" stop-color="#EAE5D7"/>
          <stop offset="85%" stop-color="#C8C3B5"/>
          <stop offset="100%" stop-color="#969187"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_earthshine" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#3C4A6B"/>
          <stop offset="78%" stop-color="#222C46"/>
          <stop offset="100%" stop-color="#151C30"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_limbShadow" cx="50%" cy="50%" r="50%">
          <stop offset="66%" stop-color="#141829" stop-opacity="0"/>
          <stop offset="91%" stop-color="#141829" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#0C101E" stop-opacity="0.46"/>
        </radialGradient>
        <filter id="${idPrefix}_termSoft" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="1.45"/>
        </filter>
        <mask id="${idPrefix}_litMask">
          <rect x="0" y="0" width="100" height="100" fill="black"/>
          <g clip-path="url(#${idPrefix}_discClip)">
            ${geom.path
              ? `<path d="${geom.path}" fill="white" filter="url(#${idPrefix}_termSoft)"/>`
              : ''}
          </g>
        </mask>
      </defs>

      <circle cx="50" cy="50" r="47" fill="url(#${idPrefix}_halo)"/>
      ${starsMarkup}

      <!-- Unlit lunar hemisphere subtly visible via Earthshine -->
      <g clip-path="url(#${idPrefix}_discClip)">
        <circle cx="50" cy="50" r="30" fill="url(#${idPrefix}_earthshine)"/>
        <g opacity="0.24">${mariaMarkup}</g>
        <circle cx="50" cy="50" r="29.7" fill="none" stroke="rgba(210, 224, 255, 0.22)" stroke-width="0.6"/>
      </g>

      <!-- Astronomically illuminated lunar hemisphere with soft terminator shadow falloff -->
      <g clip-path="url(#${idPrefix}_discClip)" mask="url(#${idPrefix}_litMask)">
        <circle cx="50" cy="50" r="30" fill="url(#${idPrefix}_sunlitRegolith)"/>
        ${mariaMarkup}
        <circle cx="50" cy="50" r="30" fill="url(#${idPrefix}_limbShadow)"/>
      </g>
    </svg>`;
}
