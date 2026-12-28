/**
 * Interactive sideways fast-scroll dots map (SidewaysScrollDotsMap):
 * Tap any dot to jump or pointer-drag across the strip to scrub live.
 */
import { t, tf } from '../state/store.js';

export function mountDotsMap(container, { count, activeIndex, doneFlags, onSelect }) {
  if (!container || count < 1) {
    if (container) container.innerHTML = '';
    return;
  }
  container.className = 'dots-map';
  container.setAttribute('role', 'tablist');
  container.setAttribute('aria-label', t('jump_to_dhikr', 'Jump to dhikr'));
  container.innerHTML = Array.from({ length: count }, (_, i) => {
    const cls = ['dots-map__dot'];
    if (doneFlags[i]) cls.push('is-done');
    if (i === activeIndex) cls.push('is-active');
    return `<button type="button" class="${cls.join(' ')}" data-dot-idx="${i}" role="tab" aria-selected="${i === activeIndex}" aria-label="${tf('dhikr_of_total_aria', 'Dhikr {0} of {1}', i + 1, count)}"></button>`;
  }).join('');

  let lastPicked = activeIndex;
  const handlePoint = (clientX) => {
    const dots = [...container.querySelectorAll('[data-dot-idx]')];
    let best = 0;
    let bestDist = Infinity;
    for (const d of dots) {
      const rect = d.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(clientX - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = Number(d.dataset.dotIdx);
      }
    }
    if (best !== lastPicked) {
      lastPicked = best;
      onSelect(best);
    }
  };

  let dragging = false;
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dot-idx]');
    if (btn) {
      const idx = Number(btn.dataset.dotIdx);
      lastPicked = idx;
      onSelect(idx);
    }
  });
  container.addEventListener('pointerdown', (e) => {
    dragging = true;
    container.setPointerCapture?.(e.pointerId);
    handlePoint(e.clientX);
  });
  container.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    handlePoint(e.clientX);
  });
  const stop = () => { dragging = false; };
  container.addEventListener('pointerup', stop);
  container.addEventListener('pointercancel', stop);
}
