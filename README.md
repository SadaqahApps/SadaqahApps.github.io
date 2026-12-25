# Sadaqah Apps

Modular static website foundation built with plain HTML, CSS, and JavaScript (native ES modules). Designed to run directly on GitHub Pages with no backend, database, paid hosting, or build step.

## Project Structure

```text
.
├── .nojekyll                      # Disables Jekyll so underscore folders (_template) are served
├── 404.html                       # GitHub Pages not-found fallback
├── index.html                     # Homepage placeholder (data-root=".")
├── assets/
│   ├── fonts/                     # Self-hosted font files
│   ├── icons/                     # Icons and favicons
│   └── images/                    # Shared images and media
├── components/
│   ├── header.html                # Reusable site header + primary navigation mount
│   └── footer.html                # Reusable site footer
├── css/
│   ├── main.css                   # Entry stylesheet (imports the modules below)
│   ├── base.css                   # Structural reset and accessibility helpers
│   ├── layout.css                 # Shared layout containers
│   └── components.css             # Shared component styles
├── js/
│   ├── main.js                    # Site bootstrapper (loads components and navigation)
│   ├── config/
│   │   └── site.js                # Central site config (site name, nav links, apps list)
│   ├── utils/
│   │   └── paths.js               # Relative path resolver for multi-depth GitHub Pages URLs
│   └── components/
│       ├── loader.js              # Safe HTML partial loader for /components/
│       └── navigation.js          # Shared primary and app-level navigation renderer
├── pages/
│   └── _template/
│       └── index.html             # Copy to add a new standalone page
└── apps/
    └── _template/                 # Copy to add a new hosted application
        ├── index.html             # Application homepage (data-root="../..")
        ├── css/app.css            # App-specific styles
        ├── js/app.js              # App-specific JavaScript module
        └── pages/_template/
            └── index.html         # Copy to add dedicated pages inside the app
```

## How Relative Paths Work

Every HTML page sets `data-root` on `<body>` to point back to the repository root:

- `index.html` → `data-root="."`
- `pages/<page-slug>/index.html` → `data-root="../.."`
- `apps/<app-slug>/index.html` → `data-root="../.."`
- `apps/<app-slug>/pages/<section>/index.html` → `data-root="../../../.."`

Shared components use `data-href` / `data-src` attributes relative to the site root. `js/components/loader.js` resolves them dynamically based on `data-root`, so the site works identically on:

- `https://<username>.github.io/`
- `https://<username>.github.io/<repo-name>/`
- Local static servers

Because every page uses a folder with its own `index.html`, direct URLs like `/pages/about/` and `/apps/example/` load cleanly and continue working after a browser refresh.

## Adding a New Page

1. Copy `pages/_template/` to `pages/<page-slug>/`.
2. Update the `<title>`, meta description, `data-page`, and `<main>` content in `pages/<page-slug>/index.html`.
3. Add a navigation entry to `SITE_CONFIG.navItems` in `js/config/site.js`:
   ```js
   { label: 'About', path: 'pages/about/' }
   ```
4. Commit and push—no build command required.

## Adding a New Application

1. Copy `apps/_template/` to `apps/<app-slug>/`.
2. Build app-specific styles in `apps/<app-slug>/css/app.css` and logic in `apps/<app-slug>/js/app.js`.
3. To add extra pages inside the app, copy `apps/<app-slug>/pages/_template/` to `apps/<app-slug>/pages/<section>/` and list them in `APP_NAV_ITEMS` inside `apps/<app-slug>/js/app.js`.
4. Register the app in `SITE_CONFIG.apps` (and optionally `SITE_CONFIG.navItems`) in `js/config/site.js`.

## Hosting on GitHub Pages

1. Push the repository contents to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, pick your default branch (e.g. `main`), and choose `/ (root)`.
4. Save. GitHub Pages serves the site directly with zero build workflow.
