import { resolvePath } from '../utils/paths.js';

/**
 * Rewrites data-href and data-src attributes inside a parsed fragment so
 * shared components always point to valid relative URLs from any page depth.
 */
function resolveComponentPaths(rootNode) {
  rootNode.querySelectorAll('[data-href]').forEach((el) => {
    const target = el.getAttribute('data-href') ?? '';
    el.setAttribute('href', resolvePath(target));
    el.removeAttribute('data-href');
  });

  rootNode.querySelectorAll('[data-src]').forEach((el) => {
    const target = el.getAttribute('data-src') ?? '';
    el.setAttribute('src', resolvePath(target));
    el.removeAttribute('data-src');
  });
}

/**
 * Loads an HTML partial from /components/<name>.html and mounts it into a
 * placeholder element matching [data-component="<name>"].
 */
export async function loadComponent(container) {
  const name = container.getAttribute('data-component');
  if (!name || !/^[a-z0-9-]+$/i.test(name)) {
    return;
  }

  const componentUrl = resolvePath(`components/${name}.html`);
  const response = await fetch(componentUrl, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Failed to load component "${name}" (${response.status})`);
  }

  const markup = await response.text();
  const parser = new DOMParser();
  const parsed = parser.parseFromString(markup, 'text/html');
  resolveComponentPaths(parsed.body);

  const fragment = document.createDocumentFragment();
  Array.from(parsed.body.childNodes).forEach((node) => {
    fragment.appendChild(document.importNode(node, true));
  });

  container.replaceWith(fragment);
}

/**
 * Loads all [data-component] placeholders currently present in the document.
 */
export async function loadAllComponents() {
  const containers = Array.from(document.querySelectorAll('[data-component]'));
  await Promise.all(containers.map((container) => loadComponent(container)));
}
