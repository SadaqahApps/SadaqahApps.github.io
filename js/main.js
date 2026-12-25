import { SITE_CONFIG } from './config/site.js';
import { loadAllComponents } from './components/loader.js';
import { initPrimaryNavigation } from './components/navigation.js';

function hydrateSiteMeta() {
  document.querySelectorAll('[data-site-name]').forEach((el) => {
    el.textContent = SITE_CONFIG.name;
  });

  document.querySelectorAll('[data-footer-text]').forEach((el) => {
    el.textContent = SITE_CONFIG.footerText;
  });
}

async function bootstrap() {
  try {
    await loadAllComponents();
    hydrateSiteMeta();
    initPrimaryNavigation();
    document.dispatchEvent(new CustomEvent('sadaqah:ready', { detail: { config: SITE_CONFIG } }));
  } catch (error) {
    console.error('Site initialization error:', error);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
