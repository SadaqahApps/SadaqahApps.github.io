import { SITE_CONFIG } from './config/site.js';
import { loadAllComponents } from './components/loader.js';
import { initPrimaryNavigation } from './components/navigation.js';
import { initFooter } from './components/footer.js';
import { initApplicationsSection } from './components/apps.js';
import { initDhikrPreview } from './components/dhikr-preview.js';
import { initLanguageSelector } from './components/language-selector.js';
import { initI18n } from './i18n/engine.js';

function hydrateSiteMeta() {
  document.querySelectorAll('[data-site-name]').forEach((el) => {
    el.textContent = SITE_CONFIG.name;
  });
}

async function bootstrap() {
  try {
    await loadAllComponents();
    hydrateSiteMeta();
    initPrimaryNavigation();
    initFooter();
    initApplicationsSection();
    initDhikrPreview();
    initLanguageSelector();
    await initI18n();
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
