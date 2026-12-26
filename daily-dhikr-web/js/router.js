/**
 * Hash-based SPA router for GitHub Pages subpath hosting (/daily-dhikr-web/).
 * Handles deep links and Back/Forward cleanly with zero server-side rewriting.
 */
const listeners = new Set();

export function parseHash(rawHash = window.location.hash) {
  const hash = (rawHash || '#/').replace(/^#/, '');
  const [pathPart, queryPart = ''] = hash.split('?');
  const cleanPath = '/' + pathPart.replace(/^\/+|\/+$/g, '');
  const params = new URLSearchParams(queryPart);
  const segs = cleanPath === '/' ? [] : cleanPath.slice(1).split('/').map(decodeURIComponent);

  if (segs.length === 0) return { name: 'home', params };
  if (segs[0] === 'reader') {
    return {
      name: 'reader',
      category: segs[1] || 'morning',
      dhikrId: params.get('dhikr') || null,
      folderId: params.get('folder') ? Number(params.get('folder')) : null,
      bookmarksOnly: params.get('bookmarks') === '1',
      hisnulCategoryId: params.get('hisnul') || null,
      prayer: params.get('prayer') || null,
      params,
    };
  }
  if (segs[0] === 'more') return { name: 'more', params };
  if (segs[0] === 'search') return { name: 'search', query: params.get('q') || '', params };
  if (segs[0] === 'history') return { name: 'history', params };
  if (segs[0] === 'achievements') return { name: 'achievements', params };
  if (segs[0] === 'salah-achievements') return { name: 'salah-achievements', params };
  if (segs[0] === 'bookmarks') return { name: 'bookmarks', params };
  if (segs[0] === 'collections') return { name: 'collections', params };
  if (segs[0] === 'folder' && segs[1]) return { name: 'folder', folderId: Number(segs[1]), params };
  if (segs[0] === 'manage') return { name: 'manage', category: segs[1] || 'morning', prayer: params.get('prayer') || null, params };
  if (segs[0] === 'settings') {
    if (segs[1] === 'language') return { name: 'language', params };
    if (segs[1] === 'theme') return { name: 'theme', params };
    if (segs[1] === 'custom-theme') return { name: 'custom-theme', params };
    return { name: 'settings', params };
  }
  if (segs[0] === 'studio' && segs[1]) return { name: 'studio', dhikrId: segs[1], params };
  if (segs[0] === 'about') return { name: 'about', params };
  if (segs[0] === 'legal') return { name: 'legal', params };
  if (segs[0] === 'license') return { name: 'license', params };
  return { name: 'home', params };
}

let historyDepth = 0;
let isGoingBack = false;

export function navigate(hashPath, { replace = false } = {}) {
  const target = hashPath.startsWith('#') ? hashPath : `#${hashPath.startsWith('/') ? '' : '/'}${hashPath}`;
  if (replace) {
    window.history.replaceState(null, '', target);
    emit();
  } else if (window.location.hash !== target) {
    historyDepth++;
    window.location.hash = target;
  } else {
    emit();
  }
}

export function goBack(fallback = '#/') {
  if (historyDepth > 0) {
    isGoingBack = true;
    historyDepth--;
    window.history.back();
  } else {
    navigate(fallback);
  }
}

export function onRouteChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  const route = parseHash();
  listeners.forEach((fn) => fn(route));
}

let initialized = false;
export function initRouter() {
  if (initialized) return;
  initialized = true;
  window.addEventListener('hashchange', () => {
    if (isGoingBack) {
      isGoingBack = false;
    }
    emit();
  });
}
