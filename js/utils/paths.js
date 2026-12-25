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

export function resolvePath(relativePath = '') {
  const root = getRootPath();
  const cleanTarget = String(relativePath).replace(/^\/+/, '');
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
  const resolvedUrl = new URL(resolvePath(relativePath), window.location.href);
  return normalizePathname(resolvedUrl.pathname) === normalizePathname(window.location.pathname);
}
