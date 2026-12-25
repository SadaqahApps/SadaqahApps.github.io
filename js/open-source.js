/**
 * Accessible expand/collapse controls for the ISL-C 1.2 licence accordion.
 * Uses only progressive enhancement over native HTML <details> elements.
 */
const expandBtn = document.querySelector('[data-license-expand]');
const collapseBtn = document.querySelector('[data-license-collapse]');
const items = Array.from(document.querySelectorAll('[data-license-item]'));

if (items.length > 0) {
  if (expandBtn) {
    expandBtn.addEventListener('click', () => {
      items.forEach((item) => {
        item.open = true;
      });
    });
  }

  if (collapseBtn) {
    collapseBtn.addEventListener('click', () => {
      items.forEach((item) => {
        item.open = false;
      });
    });
  }
}
