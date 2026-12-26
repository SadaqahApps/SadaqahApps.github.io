/**
 * Reusable SVG CircularProgressRing component.
 */
export function renderProgressRing({ current = 0, target = 1, size = 56, stroke = 5, label = '', sub = '', color = 'var(--accent)' }) {
  const safeTarget = Math.max(1, target);
  const ratio = Math.max(0, Math.min(1, current / safeTarget));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - ratio);
  const isDone = ratio >= 1;
  return `
    <div class="progress-ring" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="${isDone ? 'var(--accent)' : 'none'}" stroke="${isDone ? 'var(--accent)' : 'var(--divider)'}" stroke-width="${stroke}" />
        ${!isDone ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />` : ''}
      </svg>
      <div class="progress-ring__label" style="${isDone ? 'color:var(--accent-contrast)' : ''}">
        <span style="font-size:${Math.max(11, Math.round(size * 0.25))}px;${isDone ? 'font-weight:700' : ''}">${label}</span>
        ${sub ? `<span style="font-size:${Math.max(9, Math.round(size * 0.16))}px;opacity:${isDone ? '0.88' : '0.75'}">${sub}</span>` : ''}
      </div>
    </div>`;
}
