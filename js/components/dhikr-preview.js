/**
 * Interactive preview controller for the Daily Dhikr phone mockup in the hero.
 * Pure client-side demonstration of the 0 / 33 tasbih counter (no storage, no API).
 */
const TARGET_COUNT = 33;

export function initDhikrPreview() {
  const countEl = document.querySelector('[data-dhikr-count]');
  const tapBtn = document.querySelector('[data-dhikr-tap]');
  const resetBtn = document.querySelector('[data-dhikr-reset]');
  const progressBar = document.querySelector('[data-dhikr-progress]');

  if (!countEl || !tapBtn) {
    return;
  }

  let count = 0;

  const updateUI = () => {
    countEl.textContent = `${count} / ${TARGET_COUNT}`;
    if (progressBar) {
      const pct = Math.min(100, (count / TARGET_COUNT) * 100);
      progressBar.style.transform = `scaleX(${pct / 100})`;
    }
    if (count >= TARGET_COUNT) {
      tapBtn.textContent = 'Completed (Reset)';
      tapBtn.setAttribute('data-complete', 'true');
    } else {
      tapBtn.textContent = 'Count SubhanAllah';
      tapBtn.removeAttribute('data-complete');
    }
  };

  tapBtn.addEventListener('click', () => {
    if (count >= TARGET_COUNT) {
      count = 0;
    } else {
      count += 1;
    }
    updateUI();
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      count = 0;
      updateUI();
    });
  }

  updateUI();
}
