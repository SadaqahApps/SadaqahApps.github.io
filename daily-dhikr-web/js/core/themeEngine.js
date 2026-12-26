/**
 * ThemeEngine — shared Day/Night preset tinting, surface coordination,
 * and WCAG contrast verification for Daily Dhikr Web.
 */

export const THEME_LABELS = {
  default: 'Default',
  indigo: 'Indigo',
  emerald: 'Emerald',
  sapphire: 'Sapphire',
  amber: 'Amber',
  rose: 'Rose',
  teal: 'Teal',
  plum: 'Plum',
  slate: 'Slate',
  garnet: 'Garnet',
  copper: 'Copper',
  lavender: 'Lavender',
};

export const MORNING_BG_SRC = './assets/bg/Morning-web.jpeg';
export const EVENING_BG_SRC = './assets/bg/Evening-web.jpeg';

export function parseHex(hex) {
  if (typeof hex !== 'string') return null;
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function toHex({ r, g, b }) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function hexToRgba(hex, alpha, fallbackHex = '#23613B') {
  const rgb = parseHex(hex) || parseHex(fallbackHex) || { r: 35, g: 97, b: 59 };
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function mixHex(hexA, hexB, weightB = 0.5) {
  const a = parseHex(hexA) || { r: 0, g: 0, b: 0 };
  const b = parseHex(hexB) || { r: 255, g: 255, b: 255 };
  const w = Math.max(0, Math.min(1, weightB));
  return toHex({
    r: a.r + (b.r - a.r) * w,
    g: a.g + (b.g - a.g) * w,
    b: a.b + (b.b - a.b) * w,
  });
}

export function relativeLuminance(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const linear = [rgb.r, rgb.g, rgb.b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(hexA, hexB) {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Blends `fgHex` toward `targetHex` until contrast against `bgHex` reaches `minRatio`.
 */
export function ensureMinContrast(fgHex, bgHex, minRatio = 4.5, preferLight = false) {
  if (contrastRatio(fgHex, bgHex) >= minRatio) return fgHex;
  const anchor = preferLight ? '#FFFFFF' : '#0B0F14';
  for (let step = 1; step <= 20; step++) {
    const candidate = mixHex(fgHex, anchor, step / 20);
    if (contrastRatio(candidate, bgHex) >= minRatio) return candidate;
  }
  return anchor;
}

/**
 * Produces the coordinated translucent background tint gradient for a preset.
 * Shared between the Color Theme Preset dual preview cards and the live app backdrop.
 */
export function buildPresetTint(preset = {}, bucketKey = 'day', presetKey = 'default', intensity = 'thumb') {
  const isNight = bucketKey === 'night';
  const topHex = preset.heroEnd || preset.accent || (isNight ? '#6D62DE' : '#4A7D5B');
  const bottomHex = isNight
    ? (preset.heroMid || preset.accent || '#3F398F')
    : (preset.accent || preset.heroMid || '#23613B');
  const isDefault = presetKey === 'default';
  const isFullBg = intensity === 'backdrop';

  let topAlpha;
  let bottomAlpha;
  if (isFullBg) {
    topAlpha = isDefault ? (isNight ? 0.20 : 0.14) : (isNight ? 0.36 : 0.30);
    bottomAlpha = isDefault ? (isNight ? 0.12 : 0.08) : (isNight ? 0.24 : 0.20);
  } else {
    topAlpha = isDefault ? (isNight ? 0.24 : 0.18) : (isNight ? 0.46 : 0.40);
    bottomAlpha = isDefault ? (isNight ? 0.16 : 0.12) : (isNight ? 0.34 : 0.28);
  }
  return `linear-gradient(160deg, ${hexToRgba(topHex, topAlpha)}, ${hexToRgba(bottomHex, bottomAlpha)})`;
}

/**
 * Computes coordinated CSS custom properties for the active theme + Day/Night bucket.
 */
export function computeThemeCssVars({ themes, colorTheme = 'default', isDay = true, period = 'morning', prefs = {} }) {
  const modeKey = isDay ? 'day' : 'night';
  const isCustom = colorTheme === 'custom';
  const effectiveKey = isCustom ? 'default' : colorTheme;
  const preset = (!isDay && effectiveKey === 'default' && period === 'bedtime' && themes?.bedtime?.default)
    ? themes.bedtime.default
    : (themes?.[modeKey]?.[effectiveKey] || themes?.[modeKey]?.default || {});

  const cardAlpha = isCustom
    ? (prefs.customContainerAlpha ?? 0.78)
    : (isDay ? 0.76 : 0.72);
  const elevatedAlpha = isCustom
    ? Math.min(0.95, cardAlpha + 0.14)
    : (isDay ? 0.92 : 0.90);

  const cardBaseHex = isCustom
    ? (prefs.customContainerColorHex || '#13202E')
    : (preset.cardBase || (isDay ? '#F7F3EA' : '#10132A'));
  const cardElevatedHex = isCustom
    ? mixHex(cardBaseHex, isDay ? '#FFFFFF' : '#0B0E1A', 0.25)
    : (preset.cardElevatedBase || mixHex(cardBaseHex, isDay ? '#FFFFFF' : '#0A0D18', 0.18));

  const darkCard = isCustom ? relativeLuminance(cardBaseHex) < 0.35 : !isDay;
  const lightSurface = !darkCard;

  const rawAccent = preset.accent || (isDay ? '#23613B' : '#A4A2FF');
  const accentOnCardMin = 3.2;
  const accent = isCustom
    ? rawAccent
    : ensureMinContrast(rawAccent, cardBaseHex, accentOnCardMin, darkCard);

  // Pick crisp button foreground (#FFFFFF vs #0C111B) for highest contrast on --accent
  const whiteContrast = contrastRatio('#FFFFFF', accent);
  const inkContrast = contrastRatio('#0C111B', accent);
  const accentContrast = whiteContrast >= inkContrast ? '#FFFFFF' : '#0C111B';

  const heroStartRaw = preset.heroStart || (isDay ? '#1A3324' : '#201B4D');
  const heroMidRaw = preset.heroMid || (isDay ? '#2E573C' : '#3F398F');
  const heroEndRaw = preset.heroEnd || (isDay ? '#4A7D5B' : '#6D62DE');

  // Ensure crisp white text contrast across hero card gradient
  const heroStart = ensureMinContrast(heroStartRaw, '#FFFFFF', 7.0, false);
  const heroMid = ensureMinContrast(heroMidRaw, '#FFFFFF', 4.6, false);

  // Coordinate typography with the theme while preserving high WCAG contrast
  const surfaceSeed = lightSurface ? heroStart : heroEndRaw;
  let headerColor;
  let textPrimary;
  let textSecondary;
  let textMuted;
  let translitColor;
  let wbwColor;

  const worstCaseSurface = isCustom
    ? cardBaseHex
    : (lightSurface
        ? mixHex(cardBaseHex, '#141914', 1 - cardAlpha)
        : mixHex(cardBaseHex, '#F4EAD8', 1 - cardAlpha));

  if (lightSurface) {
    headerColor = ensureMinContrast(mixHex(heroStart, '#0B0F14', 0.45), worstCaseSurface, 7.0, false);
    textPrimary = ensureMinContrast(mixHex('#181B20', heroStart, 0.22), worstCaseSurface, 6.8, false);
    textSecondary = ensureMinContrast(mixHex('#2D333B', heroMid, 0.25), worstCaseSurface, 5.2, false);
    textMuted = ensureMinContrast(mixHex('#4B525C', heroMid, 0.22), worstCaseSurface, 4.6, false);
    translitColor = ensureMinContrast(mixHex(accent, heroStart, 0.28), worstCaseSurface, 4.7, false);
    wbwColor = ensureMinContrast(mixHex('#3B352C', heroMid, 0.30), worstCaseSurface, 4.8, false);
  } else {
    headerColor = ensureMinContrast(mixHex('#FFFFFF', accent, 0.12), worstCaseSurface, 7.5, true);
    textPrimary = ensureMinContrast(mixHex('#F8FAFF', accent, 0.10), worstCaseSurface, 7.2, true);
    textSecondary = ensureMinContrast(mixHex('#DCE3F5', accent, 0.20), worstCaseSurface, 5.5, true);
    textMuted = ensureMinContrast(mixHex('#BAC5E0', accent, 0.22), worstCaseSurface, 4.6, true);
    translitColor = ensureMinContrast(mixHex('#FFFFFF', accent, 0.42), worstCaseSurface, 4.8, true);
    wbwColor = ensureMinContrast(mixHex('#F3EDE0', accent, 0.22), worstCaseSurface, 5.0, true);
  }

  const dotBaseHex = isCustom
    ? ensureMinContrast(
        mixHex(cardBaseHex, accent, darkCard ? 0.55 : 0.45),
        darkCard ? '#0E1520' : '#E7DEC8',
        2.6,
        darkCard
      )
    : ensureMinContrast(
        accent,
        darkCard ? '#0E1520' : '#EFE7D4',
        2.8,
        darkCard
      );
  const dotActiveHex = isCustom
    ? ensureMinContrast(
        mixHex(cardBaseHex, accent, darkCard ? 0.72 : 0.65),
        darkCard ? '#0E1520' : '#E7DEC8',
        3.4,
        darkCard
      )
    : accent;

  const vars = {
    '--bg-backdrop-base': heroStart,
    '--bg-tint': isCustom ? 'transparent' : buildPresetTint(preset, modeKey, effectiveKey, 'backdrop'),
    '--bg-scrim-top': isDay ? hexToRgba(cardBaseHex, 0.08) : hexToRgba(heroStart, 0.22),
    '--bg-scrim-mid': isDay ? hexToRgba(cardBaseHex, 0.04) : hexToRgba(heroStart, 0.10),
    '--bg-scrim-bot': isDay ? hexToRgba(cardBaseHex, 0.18) : hexToRgba(heroStart, 0.36),

    '--card-bg': hexToRgba(cardBaseHex, cardAlpha),
    '--card-elevated': hexToRgba(cardElevatedHex, elevatedAlpha),
    '--card-border': preset.border || hexToRgba(accent, lightSurface ? 0.28 : 0.38),
    '--accent': accent,
    '--accent-contrast': accentContrast,
    '--accent-soft': hexToRgba(accent, lightSurface ? 0.14 : 0.20),
    '--hero-start': heroStart,
    '--hero-mid': heroMid,
    '--hero-end': heroEndRaw,

    '--dot-nav-color': hexToRgba(dotBaseHex, lightSurface ? 0.50 : 0.46),
    '--dot-nav-border': hexToRgba(lightSurface ? heroStart : dotBaseHex, lightSurface ? 0.48 : 0.72),
    '--dot-nav-done': hexToRgba(dotBaseHex, lightSurface ? 0.80 : 0.78),
    '--dot-nav-active': dotActiveHex,

    '--surface-pill': hexToRgba(surfaceSeed, lightSurface ? 0.09 : 0.16),
    '--surface-pill-hover': hexToRgba(surfaceSeed, lightSurface ? 0.16 : 0.24),
    '--divider': hexToRgba(surfaceSeed, lightSurface ? 0.14 : 0.18),

    '--header-color': headerColor,
    '--text-primary': textPrimary,
    '--text-secondary': textSecondary,
    '--text-muted': textMuted,
    '--translit-color': translitColor,
    '--wbw-color': wbwColor,
  };

  if (isCustom) {
    if (prefs.customPrimaryTextHex) vars['--text-primary'] = prefs.customPrimaryTextHex;
    if (prefs.customSecondaryTextHex) vars['--text-secondary'] = prefs.customSecondaryTextHex;
    if (prefs.customHeaderColorHex) vars['--header-color'] = prefs.customHeaderColorHex;
    if (prefs.customTranslitColorHex) vars['--translit-color'] = prefs.customTranslitColorHex;
    if (prefs.customWbwColorHex) vars['--wbw-color'] = prefs.customWbwColorHex;
  }

  return vars;
}
