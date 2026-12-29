/**
 * DuaPictureStudioScreen — HTML5 Canvas 2D share-card renderer using all 21 authentic
 * frame artworks (img_frame_*.jpg), loaded Amiri + UI fonts, 1:1 & 3:4 aspects,
 * RTL Arabic rendering, content toggles, and PNG download / Web Share API export.
 */
import { state, t, tf, showToast } from '../state/store.js';
import { localizedTitle, localizedTranslation, localizedBenefits, isRtl } from '../core/i18n.js';
import { localizeTransliteration, usesRtlScript } from '../core/transliterationLocalizer.js';
import { localizeSource } from '../core/sourceLocalizer.js';
import { goBack } from '../router.js';
import { escapeHtml } from '../components/modals.js';
import { ICONS } from '../components/icons.js';
import { renderCheckbox } from '../components/checkbox.js';

const imageCache = new Map();

function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, p);
  return p;
}

function wrapLines(ctx, text, maxWidth) {
  if (!text) return [];
  const paragraphs = String(text).split(/\n+/);
  const lines = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawCoverImage(ctx, img, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

export function renderDuaPictureStudioScreen(main, route) {
  main.className = 'app-main screen--collections';
  const item = state.dhikrsById.get(route.dhikrId) || state.dhikrs[0];
  if (!item) {
    main.innerHTML = `<div class="empty-state"><p>${escapeHtml(t('dhikr_not_found', 'Dhikr not found.'))}</p><button class="btn" id="back-btn">${escapeHtml(t('back', 'Back'))}</button></div>`;
    main.querySelector('#back-btn')?.addEventListener('click', () => goBack('#/'));
    return;
  }

  const frames = state.frames || [];
  const lang = state.prefs.selectedLanguage || 'en';
  const isArabicOnly = lang === 'ar';

  const studio = {
    frameIdx: 0,
    aspect: frames[0]?.defaultAspect || '3:4',
    showTitle: true,
    showArabic: true,
    showTranslit: !isArabicOnly && !!item.transliteration,
    showTranslation: !isArabicOnly,
    showRef: true,
    showVirtue: false,
    arabicScale: 1.0,
  };

  main.innerHTML = `
    <header class="top-bar">
      <button type="button" class="icon-btn" data-back aria-label="${escapeHtml(t('back', 'Back'))}">${ICONS.back()}</button>
      <div class="top-bar__title-wrap">
        <h1 class="top-bar__title">${escapeHtml(t('picture_studio_title', 'Create Image'))}</h1>
        <p class="top-bar__subtitle">${escapeHtml(localizedTitle(item, lang))}</p>
      </div>
    </header>

    <div class="stack" style="gap:0.85rem">
      <div class="studio-canvas-wrap">
        <canvas id="studio-canvas" class="studio-canvas" width="1080" height="1440"></canvas>
      </div>

      <div class="studio-actions">
        <button type="button" class="btn btn--primary btn--compact" id="studio-share-btn">${ICONS.share()}<span>${escapeHtml(t('share_image_btn', 'Share'))}</span></button>
        <button type="button" class="btn btn--compact" id="studio-download-btn">${ICONS.download()}<span>${escapeHtml(t('download', 'Download'))}</span></button>
      </div>

      <section class="glass-card stack" style="gap:0.65rem">
        <div class="row row--between">
          <div class="section-label" style="margin:0">${escapeHtml(tf('studio_frames_header', 'Frame ({0} designs)', frames.length))}</div>
          <div class="row" style="gap:0.35rem">
            <button type="button" class="btn btn--sm ${studio.aspect === '3:4' ? 'btn--primary' : ''}" data-aspect="3:4">3:4</button>
            <button type="button" class="btn btn--sm ${studio.aspect === '1:1' ? 'btn--primary' : ''}" data-aspect="1:1">1:1</button>
          </div>
        </div>
        <div class="frame-strip" id="frame-strip">
          ${frames.map((f, idx) => {
            const frameTitle = f.nameKey ? t(f.nameKey, f.defaultName) : f.defaultName;
            return `
            <button type="button" class="frame-thumb ${idx === studio.frameIdx ? 'is-active' : ''}" data-frame="${idx}" title="${escapeHtml(frameTitle)}">
              <img src="${escapeHtml(f.artwork)}" alt="${escapeHtml(frameTitle)}" loading="lazy" />
              <span>${escapeHtml(frameTitle)}</span>
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="glass-card stack" style="gap:0.6rem">
        <div class="section-label">${escapeHtml(t('studio_card_content', 'Card Content'))}</div>
        <div class="row row--wrap" style="gap:0.4rem">
          ${[
            { key: 'showTitle', label: t('field_title', 'Title') },
            { key: 'showArabic', label: t('studio_toggle_arabic', 'Arabic') },
            { key: 'showTranslit', label: t('transliteration_short', 'Transliteration'), disabled: isArabicOnly },
            { key: 'showTranslation', label: t('translation_short', 'Translation'), disabled: isArabicOnly },
            { key: 'showVirtue', label: t('studio_toggle_benefits', 'Benefits') },
            { key: 'showRef', label: t('source_label', 'Source') },
          ].map((c) => `
            <label class="chip" style="cursor:pointer;${c.disabled ? 'opacity:0.45' : ''}">
              ${renderCheckbox({ compact: true, attrs: `data-toggle="${c.key}"`, checked: Boolean(studio[c.key]), disabled: Boolean(c.disabled) })}
              <span>${escapeHtml(c.label)}</span>
            </label>`).join('')}
        </div>
        <label class="field">
          <span class="row row--between">
            <span class="field__label">${escapeHtml(t('studio_arabic_scale', 'Arabic Text Scale'))}</span>
            <strong id="arabic-scale-val" style="font-size:0.8rem;color:var(--accent)">100%</strong>
          </span>
          <input type="range" min="0.65" max="1.45" step="0.05" value="1" id="arabic-scale-slider" style="accent-color:var(--accent);width:100%" />
        </label>
      </section>
    </div>`;

  const canvas = main.querySelector('#studio-canvas');
  const ctx = canvas.getContext('2d');

  async function draw() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const frame = frames[studio.frameIdx] || {
      bgTop: '#0E4738', bgMid: '#F6F2E9', bgBottom: '#174F3F',
      titleColor: '#0E5341', arabicColor: '#132620', bodyColor: '#2C423B', mutedColor: '#4D665E',
      framePrimary: '#C59B4E', topInsetFactor: 0.17, bottomInsetFactor: 0.17, sideInsetFactor: 0.11,
      isDark: false,
    };
    const w = 1080;
    const h = studio.aspect === '1:1' ? 1080 : 1440;
    canvas.width = w;
    canvas.height = h;

    // Background gradient fallback
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, frame.bgTop || '#0F2329');
    grad.addColorStop(0.5, frame.bgMid || '#F6F2E9');
    grad.addColorStop(1, frame.bgBottom || '#174F3F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Draw frame artwork if available
    if (frame.artwork) {
      const img = await loadImage(frame.artwork);
      if (img) drawCoverImage(ctx, img, w, h);
    }

    const padTop = Math.round(h * (frame.topInsetFactor || 0.16));
    const padBottom = Math.round(h * (frame.bottomInsetFactor || 0.16));
    const padSide = Math.round(w * (frame.sideInsetFactor || 0.11));
    const contentW = w - padSide * 2;
    const availH = h - padTop - padBottom;

    // Gather text blocks
    const titleText = studio.showTitle ? localizedTitle(item, lang) : '';
    const arabicText = studio.showArabic ? (item.arabic || '') : '';
    const translitText = studio.showTranslit ? localizeTransliteration(item.transliteration || '', item.arabic || '', lang) : '';
    const transText = studio.showTranslation ? localizedTranslation(item, lang) : '';
    const virtueText = studio.showVirtue ? (localizedBenefits(item, lang) || item.benefits || '') : '';
    const refText = studio.showRef ? localizeSource(item.reference || '', lang) : '';
    const rtlLang = isRtl(lang);
    const translitRtl = usesRtlScript(lang);

    // Fit font sizes automatically to stay cleanly inside frame safe area
    const measureAndBuild = (factor) => {
      const blocks = [];
      let total = 0;

      if (titleText) {
        const size = Math.round(32 * factor);
        ctx.font = `700 ${size}px "Lora", Georgia, serif`;
        const lines = wrapLines(ctx, titleText, contentW);
        const lh = Math.round(size * 1.32);
        blocks.push({ type: 'title', font: ctx.font, color: frame.titleColor, lines, lh, dir: rtlLang ? 'rtl' : 'ltr', gap: 18 * factor });
        total += lines.length * lh + 18 * factor;
      }

      if (arabicText) {
        const size = Math.round(48 * factor * studio.arabicScale);
        ctx.font = `400 ${size}px "Amiri", "Traditional Arabic", Georgia, serif`;
        const lines = wrapLines(ctx, arabicText, contentW);
        const lh = Math.round(size * 1.72);
        blocks.push({ type: 'arabic', font: ctx.font, color: frame.arabicColor, lines, lh, dir: 'rtl', gap: 22 * factor });
        total += lines.length * lh + 22 * factor;
      }

      if (translitText) {
        const size = Math.round(25 * factor);
        ctx.font = translitRtl ? `400 ${size}px "Amiri", Georgia, serif` : `italic 400 ${size}px "Lora", Georgia, serif`;
        const lines = wrapLines(ctx, translitText, contentW);
        const lh = Math.round(size * 1.44);
        blocks.push({ type: 'translit', font: ctx.font, color: frame.titleColor, lines, lh, dir: translitRtl ? 'rtl' : 'ltr', gap: 14 * factor });
        total += lines.length * lh + 14 * factor;
      }

      if (transText) {
        const size = Math.round(26 * factor);
        ctx.font = `400 ${size}px "Lora", Georgia, serif`;
        const lines = wrapLines(ctx, transText, contentW);
        const lh = Math.round(size * 1.44);
        blocks.push({ type: 'trans', font: ctx.font, color: frame.bodyColor, lines, lh, dir: rtlLang ? 'rtl' : 'ltr', gap: 14 * factor });
        total += lines.length * lh + 14 * factor;
      }

      if (virtueText) {
        const size = Math.round(21 * factor);
        ctx.font = `400 ${size}px "Inter", system-ui, sans-serif`;
        const lines = wrapLines(ctx, virtueText, contentW);
        const lh = Math.round(size * 1.4);
        blocks.push({ type: 'virtue', font: ctx.font, color: frame.mutedColor, lines, lh, dir: rtlLang ? 'rtl' : 'ltr', gap: 12 * factor });
        total += lines.length * lh + 12 * factor;
      }

      if (refText) {
        const size = Math.round(20 * factor);
        ctx.font = `600 ${size}px "Inter", system-ui, sans-serif`;
        const lines = wrapLines(ctx, refText, contentW);
        const lh = Math.round(size * 1.35);
        blocks.push({ type: 'ref', font: ctx.font, color: frame.mutedColor, lines, lh, dir: rtlLang ? 'rtl' : 'ltr', gap: 8 * factor });
        total += lines.length * lh;
      }
      return { blocks, total };
    };

    const brandH = 38;
    const maxTextH = availH - brandH;
    let factor = 1.05;
    let layout = measureAndBuild(factor);
    while (layout.total > maxTextH && factor > 0.42) {
      factor -= 0.05;
      layout = measureAndBuild(factor);
    }

    // Center vertically within safe area
    let y = padTop + Math.max(0, (maxTextH - layout.total) / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (const block of layout.blocks) {
      ctx.font = block.font;
      ctx.fillStyle = block.color || '#222';
      if ('direction' in ctx) ctx.direction = block.dir || 'ltr';
      for (const line of block.lines) {
        ctx.fillText(line, w / 2, y);
        y += block.lh;
      }
      y += block.gap;
    }

    // Subtle footer watermark
    if ('direction' in ctx) ctx.direction = 'ltr';
    ctx.font = '600 18px "Inter", system-ui, sans-serif';
    ctx.fillStyle = frame.mutedColor || 'rgba(120,120,120,0.8)';
    ctx.globalAlpha = 0.72;
    ctx.fillText('Daily Dhikr · Sadaqah Apps', w / 2, h - padBottom + Math.min(28, padBottom * 0.25));
    ctx.globalAlpha = 1;
  }

  function exportPngBlob() {
    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
  }

  function triggerDownload(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-dhikr-${item.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    showToast(t('studio_png_downloaded', 'PNG image downloaded.'));
  }

  main.querySelector('[data-back]')?.addEventListener('click', () => goBack('#/'));

  main.querySelectorAll('[data-frame]').forEach((btn) => {
    btn.addEventListener('click', () => {
      studio.frameIdx = Number(btn.dataset.frame);
      main.querySelectorAll('[data-frame]').forEach((b, i) => b.classList.toggle('is-active', i === studio.frameIdx));
      draw();
    });
  });

  main.querySelectorAll('[data-aspect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      studio.aspect = btn.dataset.aspect;
      main.querySelectorAll('[data-aspect]').forEach((b) => b.classList.toggle('btn--primary', b.dataset.aspect === studio.aspect));
      draw();
    });
  });

  main.querySelectorAll('[data-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => {
      studio[cb.dataset.toggle] = cb.checked;
      draw();
    });
  });

  main.querySelector('#arabic-scale-slider')?.addEventListener('input', (e) => {
    studio.arabicScale = Number(e.target.value);
    const lbl = main.querySelector('#arabic-scale-val');
    if (lbl) lbl.textContent = `${Math.round(studio.arabicScale * 100)}%`;
    draw();
  });

  main.querySelector('#studio-download-btn')?.addEventListener('click', async () => {
    const blob = await exportPngBlob();
    if (blob) triggerDownload(blob);
  });

  main.querySelector('#studio-share-btn')?.addEventListener('click', async () => {
    const blob = await exportPngBlob();
    if (!blob) return;
    const file = new File([blob], `daily-dhikr-${item.id}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: localizedTitle(item, lang),
          text: t('studio_share_text', 'Shared via Daily Dhikr — Sadaqah Apps'),
        });
        return;
      } catch {
        // User cancelled or share unsupported; fall back cleanly
      }
    }
    triggerDownload(blob);
  });

  draw();
}
