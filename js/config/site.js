/**
 * Central site configuration.
 * Update navigation links and register future applications here so every page
 * stays consistent without a build step.
 */
export const SITE_CONFIG = {
  name: 'Sadaqah Apps',

  /**
   * Paths are relative to the site root directory (no leading slash).
   * Use "" for the homepage, or folder paths ending with "/" for subpages
   * (for example: "pages/about/").
   */
  navItems: [
    { label: 'Home', path: '' },
  ],

  /**
   * Future web applications hosted under /apps/<app-slug>/.
   * Example entry:
   * { name: 'App Name', path: 'apps/app-name/' }
   */
  apps: [],

  footerText: 'Sadaqah Apps — Footer placeholder.',
};
