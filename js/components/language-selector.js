import { SUPPORTED_LANGUAGES, getLanguageMeta } from '../i18n/languages.js';
import { getCurrentLanguage, setLanguage } from '../i18n/engine.js';

function createCheckIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'lang-selector__check');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M3.2 8.4L6.4 11.6L12.8 4.8');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.8');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);

  return svg;
}

function updateActiveState(selector, activeCode) {
  const meta = getLanguageMeta(activeCode);
  const codeLabel = selector.querySelector('[data-lang-code]');
  if (codeLabel) {
    codeLabel.textContent = meta.code.toUpperCase();
  }

  const toggle = selector.querySelector('[data-lang-toggle]');
  if (toggle) {
    toggle.setAttribute('title', `${meta.nativeName} — ${meta.name}`);
  }

  selector.querySelectorAll('.lang-selector__option').forEach((btn) => {
    const isSelected = btn.getAttribute('data-lang-option') === activeCode;
    btn.setAttribute('aria-checked', String(isSelected));
  });
}

/**
 * Hydrates the shared header language selector dropdown with all 15 supported
 * languages (native display name + subdued English name underneath, zero flags).
 */
export function initLanguageSelector() {
  const selector = document.querySelector('[data-lang-selector]');
  if (!selector) {
    return;
  }

  const toggle = selector.querySelector('[data-lang-toggle]');
  const menu = selector.querySelector('[data-lang-menu]');
  if (!toggle || !menu) {
    return;
  }

  const fragment = document.createDocumentFragment();
  SUPPORTED_LANGUAGES.forEach((lang) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'none');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lang-selector__option';
    btn.setAttribute('role', 'menuitemradio');
    btn.setAttribute('data-lang-option', lang.code);
    btn.setAttribute('data-dir', lang.dir);
    btn.setAttribute('aria-checked', String(lang.code === getCurrentLanguage()));

    const labels = document.createElement('span');
    labels.className = 'lang-selector__labels';

    const nativeSpan = document.createElement('span');
    nativeSpan.className = 'lang-selector__native';
    nativeSpan.setAttribute('lang', lang.code);
    nativeSpan.setAttribute('dir', lang.dir);
    nativeSpan.textContent = lang.nativeName;
    labels.appendChild(nativeSpan);

    if (lang.nativeName !== lang.name) {
      const englishSpan = document.createElement('span');
      englishSpan.className = 'lang-selector__english';
      englishSpan.setAttribute('lang', 'en');
      englishSpan.setAttribute('dir', 'ltr');
      englishSpan.textContent = lang.name;
      labels.appendChild(englishSpan);
    }

    btn.appendChild(labels);
    btn.appendChild(createCheckIcon());

    btn.addEventListener('click', async () => {
      closeMenu();
      await setLanguage(lang.code);
      toggle.focus();
    });

    li.appendChild(btn);
    fragment.appendChild(li);
  });

  menu.replaceChildren(fragment);
  updateActiveState(selector, getCurrentLanguage());

  const openMenu = () => {
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
  };

  const closeMenu = () => {
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    if (menu.hidden) {
      openMenu();
      const selected = menu.querySelector('[aria-checked="true"]') || menu.querySelector('button');
      selected?.focus();
    } else {
      closeMenu();
    }
  });

  menu.addEventListener('keydown', (event) => {
    const options = Array.from(menu.querySelectorAll('.lang-selector__option'));
    const index = options.indexOf(document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      options[(index + 1) % options.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      options[(index - 1 + options.length) % options.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      options[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      options[options.length - 1]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      toggle.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!menu.hidden && !selector.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      closeMenu();
      toggle.focus();
    }
  });

  document.addEventListener('sadaqah:languagechange', (event) => {
    const code = event.detail?.language?.code || getCurrentLanguage();
    updateActiveState(selector, code);
  });
}
