/**
 * Central site configuration.
 * Update navigation links, applications, contact email, and footer routes here
 * so every page stays consistent without a build process.
 */
export const SITE_CONFIG = {
  name: 'Sadaqah Apps',
  url: 'https://sadaqahapps.github.io',

  /**
   * Primary header navigation links.
   * Use SITE_CONFIG.url or "" for the homepage, "#section-id" for homepage
   * anchors, or folder paths ending with "/" for standalone subpages (e.g.
   * "pages/about/").
   */
  navItems: [
    { label: 'Home', path: 'https://sadaqahapps.github.io' },
    { label: 'Apps', path: '#our-applications' },
    { label: 'About', path: '#our-purpose' },
    { label: 'Contact', path: '#footer-contact' },
  ],

  headerCta: {
    label: 'Download Apps',
    path: '#our-applications',
  },

  /**
   * Applications rendered in the "Our Applications" section on the homepage.
   * Add a new object here to display another application automatically.
   * Supported icon keys: "dhikr-medallion", "rehal", "lantern-star".
   * Leave downloadUrl as null until a verified official release URL is ready.
   */
  apps: [
    {
      id: 'daily-dhikr',
      title: 'Daily Dhikr',
      description: 'Daily adhkar, remembrance and authentic supplications.',
      badge: 'Android • Web',
      status: 'available',
      icon: 'dhikr-medallion',
      actionLabel: 'Download App',
      actionType: 'link',
      downloadUrl: null,
      detailMessage:
        'The official Daily Dhikr download link has not been configured yet. Set downloadUrl in js/config/site.js once the verified destination is ready.',
    },
    {
      id: 'hadith-library',
      title: 'Hadith Library',
      description: 'Explore, search and organize authentic collections of hadith.',
      badge: 'Coming Soon',
      status: 'coming-soon',
      icon: 'rehal',
      actionLabel: 'Check Back for Updates',
      actionType: 'static',
      downloadUrl: null,
      detailMessage: '',
    },
    {
      id: 'future-apps',
      title: 'Future Apps',
      description: 'New digital tools for the Muslim community in development.',
      badge: 'In Development',
      status: 'in-development',
      icon: 'lantern-star',
      actionLabel: 'Learn More',
      actionType: 'link',
      href: '#our-purpose',
      downloadUrl: null,
      detailMessage: '',
    },
  ],

  /**
   * Footer configuration.
   * Leave contact.email empty until an active mailbox is ready.
   * Set exists: true on a support link only after creating its page folder.
   */
  footer: {
    statement: 'Free applications. Beneficial knowledge. By the permission of Allah.',
    exploreLinks: [
      { label: 'Home', path: 'https://sadaqahapps.github.io' },
      { label: 'Apps', path: '#our-applications' },
      { label: 'About', path: '#our-purpose' },
      { label: 'Contact', path: '#footer-contact' },
    ],
    supportLinks: [
      { label: 'Privacy Policy', path: 'pages/privacy/', exists: false },
      { label: 'Terms', path: 'pages/terms/', exists: false },
      { label: 'Open Source', path: 'pages/open-source/', exists: false },
    ],
    contact: {
      email: '',
      unconfiguredLabel: 'Email address not yet configured',
      configHint: 'Configure footer.contact.email in js/config/site.js',
    },
    copyright: '© Sadaqah Apps. Independent Islamic software for the global Ummah.',
  },
};
