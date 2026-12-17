# Heretic Identity — 0xHRC (v0.4.0)

Digital Identity Platform for **0xHRC** (`https://0xhrc.github.io`) built with **Astro + TypeScript**, preserving the **Fallen Angel** dark-cinematic baseline while expanding into a modular multi-page static site prepared for GitHub Pages.

## Structure

- `src/pages/` — Routes: `/` (Home), `/setup/` (Gaming Setup), `/configs/` (Competitive Settings).
- `src/config/` — Typed configuration modules:
  - `site.ts` — Brand identity, metadata, and `withBase()` helper.
  - `socials.ts` — Official social links and Heretic Studio (`COMING SOON`).
  - `playlist.ts` — Configurable MP3 playlist.
  - `setup.ts` — Gaming peripherals and PC hardware schema (no invented models or affiliate links).
  - `configs.ts` — Counter-Strike 2 competitive settings schema and auto-calculated eDPI.
- `src/components/` — `FallenAngelScene`, `TopBar`, `EntryOverlay`, `MusicPlayer`, `SocialIcon`, `SetupIcon`.
- `src/scripts/audio-engine.ts` — Persistent audio controller, localStorage preferences, and Web Audio API frequency visualizer.
- `public/` — Sanitized static assets (`assets/avatar.png`, `audio/ambient-demo.mp3`, `favicon.svg`, `og-image.png`, `.nojekyll`, `robots.txt`).
- `.github/workflows/deploy.yml` — Static GitHub Pages build & deploy workflow.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Local dev server (http://localhost:4321)
npm run check        # TypeScript + Astro type checking
npm run build        # Static production build to dist/
npm run preview      # Preview dist/ locally
```

### GitHub Pages Subdirectory Build Test

```bash
# PowerShell
$env:SITE_URL="https://<user>.github.io"
$env:BASE_PATH="/<repo-name>/"
npm run build
```

When `SITE_URL` is provided, `@astrojs/sitemap` automatically generates `sitemap-index.xml` and `sitemap-0.xml`.

## Privacy & Asset Hygiene

- Zero trackers, analytics, or third-party font/script requests.
- `referrer` policy set to `no-referrer`.
- Baseline avatar PNG and demo MP3 were extracted and stripped of ancillary/ID3 encoder metadata.
- No personal data, hostnames, IPs, UUIDs, serials, MAC addresses, credentials, invented hardware specs, or fictional affiliate URLs.
