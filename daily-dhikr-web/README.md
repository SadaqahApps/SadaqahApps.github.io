# Daily Dhikr — Web Application

Standalone browser-based version of **Daily Dhikr** by Sadaqah Apps, hosted at:

- **URL:** `https://sadaqahapps.github.io/daily-dhikr-web/`
- **Directory:** `/daily-dhikr-web/`
- **Stack:** Plain HTML, CSS, and vanilla JavaScript ES modules (no React, Vite, build step, backend, or paid services).
- **Licence:** Islamic Commons License (`LICENSE_ISL_C_1_2.txt`, ISL-C 1.2).

## Authoritative Data Source

All religious text, translations, word-by-word meanings, Hisnul Muslim categories, frame presets, theme palettes, icons, fonts, and achievement badges were extracted verbatim from the read-only Android repository:

- `https://github.com/SadaqahApps/Daily_Dhikr` (`main` commit `f45ce3e7095a9d2d3ef32d9dc536b4a25e5958b5`)

Android Kotlin sources are **not** stored or published inside the website repository.

### Included Content
- **269 built-in adhkar** (Morning 22, Evening 21, Bedtime 10, After-Salah 14, Hisnul Muslim 202) — all with inline word-by-word arrays
- **22 Hisnul Muslim categories** (216 references including the 14 `salah_duas` alias)
- **15 languages** with instant RTL/LTR switching (`en`, `fr`, `es`, `pl`, `de`, `ru`, `ha`, `bs`, `so`, `bn`, `fa`, `ur`, `ps`, `tr`, `ar`)
- **247 OpenDua v2 audio mappings** → **200 unique OpenDua entries**
- **80 achievement badges** (34 Daily Dhikr + 46 After-Salah)
- **21 Dua Picture Studio frames** (`img_frame_*.jpg`) rendered via HTML5 Canvas 2D
- **12 day + 12 night themes** (+ bedtime default tint) and Custom Theme & Font Studio

## OpenDua Audio & Verified CORS

Audio recitations are streamed directly from **OpenDua** and recited by **Muhammad Jumah**, licensed under **CC BY 4.0** (`https://opendua.org/licence/audio`). No MP3 files are re-hosted in this repository.

Live CORS headers verified against `Origin: https://sadaqahapps.github.io`:
- `https://api.opendua.org/v2/entries/entry-000075` → HTTP `200`, `access-control-allow-origin: *`
- `https://audio.opendua.org/hisn/v0.0.3/OD-075.mp3` → HTTP `200`, `access-control-allow-origin: *`, `accept-ranges: bytes`

## Local Storage, Privacy & Web-Only Backup

- Zero accounts, zero analytics, zero tracking.
- Preferences are stored in `localStorage` (`dd_settings_v1`).
- Bookmarks, custom folders, custom adhkar, daily progress, streak history, and custom background images are stored in IndexedDB (`daily_dhikr_web_db`).
- **Web-only JSON Export/Import backup** is available in **Settings → Web Backup & Restore (JSON)**. This format (`daily-dhikr-web-backup`) is clearly distinct from the Daily Dhikr Android app's backup file.

## Browser Limitations

- **Closed-browser reminders:** Standard web browsers cannot guarantee scheduled alarms while the browser or tab is closed. An optional in-tab reminder banner is included while open.
- **Native home-screen widgets:** Available only in the Daily Dhikr Android app.
- **Audio downloads:** Recordings are cached using the browser's Cache API (subject to browser storage quotas).

## Subpath Hosting & Service Worker

- All asset, data, translation, and module paths are relative (`./...`).
- Hash-based routing (`#/reader/morning`, `#/settings/language`, etc.) works cleanly on GitHub Pages without server rewrite rules.
- `sw.js` is registered with `{ scope: './' }` and explicitly skips any request outside `/daily-dhikr-web/` (except `api.opendua.org` and `audio.opendua.org` caches), so it never interferes with the main Sadaqah Apps website.
