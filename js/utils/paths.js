/**
 * Relative path helpers for GitHub Pages compatibility.
 * Every HTML page declares data-root on <body> (e.g. ".", "../..", "../../..").
 */

export function getRootPath() {
  const declared = document.body?.dataset?.root;
  if (!declared || declared === '.') {
    return '.';
  }
  return declared.replace(/\/+$/, '');
}

export function isHomePage() {
  return document.body?.dataset?.page === 'home';
}

export function resolvePath(relativePath = '') {
  const value = String(relativePath);
  if (/^https?:\/\//i.test(value) || value.startsWith('mailto:')) {
    return value;
  }

  if (value.startsWith('#')) {
    if (isHomePage()) {
      return value;
    }
    return `${getRootPath()}/${value}`;
  }

  if (value.startsWith('/') && !value.startsWith('//')) {
    return value;
  }

  const root = getRootPath();
  const cleanTarget = value.replace(/^\/+/, '');
  if (!cleanTarget) {
    return `${root}/`;
  }
  return `${root}/${cleanTarget}`;
}

export function normalizePathname(pathname) {
  let normalized = pathname.replace(/\/index\.html$/i, '/');
  if (!normalized.endsWith('/')) {
    normalized += '/';
  }
  return normalized;
}

export function isCurrentPath(relativePath = '') {
  if (String(relativePath).startsWith('#')) {
    return false;
  }
  const resolvedUrl = new URL(resolvePath(relativePath), window.location.href);
  if (resolvedUrl.origin !== window.location.origin) {
    return false;
  }
  return normalizePathname(resolvedUrl.pathname) === normalizePathname(window.location.pathname);
}
