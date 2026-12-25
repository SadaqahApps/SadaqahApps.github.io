import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  RTL_CODES,
  SUPPORTED_LANGUAGES,
  getLanguageMeta,
} from './languages.js';
import { KEYS } from './keys.js';

const localeCache = new Map();
const textOriginals = new WeakMap();
const attrOriginals = new WeakMap();

let activeLanguage = DEFAULT_LANGUAGE;
let activeDict = {};
let activeMeta = {};

function normalizeKey(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getSavedLanguage() {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && SUPPORTED_LANGUAGES.some((lang) => lang.code === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
  return DEFAULT_LANGUAGE;
}

export function saveLanguage(code) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // Ignore storage access errors.
  }
}

export function getCurrentLanguage() {
  return activeLanguage;
}

export function applyDocumentLanguage(code) {
  const meta = getLanguageMeta(code);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = RTL_CODES.has(meta.code) ? 'rtl' : 'ltr';
}

async function loadLocale(code) {
  if (code === DEFAULT_LANGUAGE) {
    return { texts: {}, meta: {} };
  }
  if (localeCache.has(code)) {
    return localeCache.get(code);
  }

  try {
    const mod = await import(`./locales/${code}.js`);
    let texts = mod.TEXTS || {};
    if (Array.isArray(mod.TRANSLATIONS)) {
      texts = {};
      KEYS.forEach((key, index) => {
        const value = mod.TRANSLATIONS[index];
        if (typeof value === 'string' && value.length > 0) {
          texts[key] = value;
        }
      });
    }
    const pack = {
      texts,
      meta: mod.META || {},
    };
    localeCache.set(code, pack);
    return pack;
  } catch (error) {
    console.error(`Could not load locale "${code}":`, error);
    return { texts: {}, meta: {} };
  }
}

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'SVG',
  'PATH',
  'PRE',
  'CODE',
  'NOSCRIPT',
  'IFRAME',
  'INPUT',
  'TEXTAREA',
]);

function shouldSkipNode(node) {
  let el = node.parentElement;
  while (el) {
    if (SKIP_TAGS.has(el.tagName)) {
      return true;
    }
    if (el.hasAttribute('data-no-i18n') || el.hasAttribute('data-i18n-license-lead')) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function preserveWhitespace(original, translated) {
  const lead = original.match(/^\s*/)?.[0] ?? '';
  const trail = original.match(/\s*$/)?.[0] ?? '';
  return `${lead}${translated}${trail}`;
}

function translateTextNode(node, dict) {
  if (shouldSkipNode(node)) {
    return;
  }
  let original = textOriginals.get(node);
  if (original === undefined) {
    original = node.nodeValue || '';
    textOriginals.set(node, original);
  }

  const key = normalizeKey(original);
  if (!key) {
    return;
  }

  if (activeLanguage === DEFAULT_LANGUAGE) {
    if (node.nodeValue !== original) {
      node.nodeValue = original;
    }
    return;
  }

  const translated = dict[key];
  if (typeof translated === 'string' && translated.length > 0) {
    node.nodeValue = preserveWhitespace(original, translated);
  } else {
    node.nodeValue = original;
  }
}

function translateAttribute(el, attrName, dict) {
  if (!el.hasAttribute(attrName) || el.hasAttribute('data-no-i18n')) {
    return;
  }
  let map = attrOriginals.get(el);
  if (!map) {
    map = {};
    attrOriginals.set(el, map);
  }
  if (!(attrName in map)) {
    map[attrName] = el.getAttribute(attrName) || '';
  }

  const original = map[attrName];
  if (activeLanguage === DEFAULT_LANGUAGE) {
    el.setAttribute(attrName, original);
    return;
  }

  const key = normalizeKey(original);
  const translated = dict[key];
  el.setAttribute(attrName, typeof translated === 'string' && translated ? translated : original);
}

function translateDocumentTitleAndMeta(dict, meta) {
  const titleEl = document.querySelector('title');
  if (titleEl) {
    let map = attrOriginals.get(titleEl);
    if (!map) {
      map = { title: titleEl.textContent || '' };
      attrOriginals.set(titleEl, map);
    }
    if (activeLanguage === DEFAULT_LANGUAGE) {
      document.title = map.title;
    } else {
      const translatedTitle = dict[normalizeKey(map.title)];
      document.title = translatedTitle || map.title;
    }
  }

  const pageId = document.body.dataset.page || '';
  const descEl = document.querySelector('meta[name="description"]');
  if (descEl) {
    let map = attrOriginals.get(descEl);
    if (!map) {
      map = { content: descEl.getAttribute('content') || '' };
      attrOriginals.set(descEl, map);
    }
    if (activeLanguage === DEFAULT_LANGUAGE) {
      descEl.setAttribute('content', map.content);
    } else {
      descEl.setAttribute('content', meta.descriptions?.[pageId] || dict[normalizeKey(map.content)] || map.content);
    }
  }
}

function applyTranslationsToDom() {
  const dict = activeDict;
  const meta = activeMeta;

  translateDocumentTitleAndMeta(dict, meta);

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    translateTextNode(node, dict);
    node = walker.nextNode();
  }

  document.querySelectorAll('[aria-label]').forEach((el) => {
    translateAttribute(el, 'aria-label', dict);
  });

  document.querySelectorAll('img[alt]').forEach((el) => {
    if (el.getAttribute('alt')) {
      translateAttribute(el, 'alt', dict);
    }
  });

  document.querySelectorAll('[title]').forEach((el) => {
    translateAttribute(el, 'title', dict);
  });

  const licenseLead = document.querySelector('[data-i18n-license-lead]');
  if (licenseLead) {
    let orig = attrOriginals.get(licenseLead);
    if (!orig) {
      orig = { html: licenseLead.innerHTML };
      attrOriginals.set(licenseLead, orig);
    }
    if (activeLanguage === DEFAULT_LANGUAGE) {
      licenseLead.innerHTML = orig.html;
    } else {
      const translated = dict[KEYS[370]];
      if (typeof translated === 'string' && translated.length > 0) {
        const parts = translated.split('LICENSE');
        licenseLead.textContent = '';
        if (parts.length > 1) {
          licenseLead.appendChild(document.createTextNode(parts[0]));
          const codeEl = document.createElement('code');
          codeEl.dir = 'ltr';
          codeEl.textContent = 'LICENSE';
          licenseLead.appendChild(codeEl);
          licenseLead.appendChild(document.createTextNode(parts.slice(1).join('LICENSE')));
        } else {
          licenseLead.textContent = translated;
        }
      } else {
        licenseLead.innerHTML = orig.html;
      }
    }
  }

  const licenseNote = document.querySelector('[data-license-english-note]');
  if (licenseNote) {
    licenseNote.hidden = activeLanguage === DEFAULT_LANGUAGE;
  }
}

/**
 * Switches the website to the requested language code, persists it in
 * localStorage, updates document lang/dir, and re-applies translations.
 */
export async function setLanguage(code, options = {}) {
  const { persist = true } = options;
  const meta = getLanguageMeta(code);
  activeLanguage = meta.code;

  if (persist) {
    saveLanguage(activeLanguage);
  }

  applyDocumentLanguage(activeLanguage);

  const pack = await loadLocale(activeLanguage);
  activeDict = pack.texts;
  activeMeta = pack.meta;

  applyTranslationsToDom();

  document.dispatchEvent(
    new CustomEvent('sadaqah:languagechange', {
      detail: { language: meta },
    })
  );
}

/**
 * Initializes translation state from localStorage on page load.
 */
export async function initI18n() {
  const initialCode = getSavedLanguage();
  await setLanguage(initialCode, { persist: false });
}

export function translateString(englishText) {
  if (activeLanguage === DEFAULT_LANGUAGE) {
    return englishText;
  }
  const key = normalizeKey(englishText);
  return activeDict[key] || englishText;
}
