# HANDOFF — Phase 0.4.0 & GitHub Integration

## Current State

- **Platform:** Astro + TypeScript static site (`output: 'static'`), configured for `https://0xhrc.github.io` (`BASE_PATH=/`) with automatic `@astrojs/sitemap` generation and GitHub Actions Pages workflow (`.github/workflows/deploy.yml`).
- **Visual identity:** Fallen Angel dark-cinematic design preserved from v0.2 (black wings SVG, luminous halo, glassmorphic card, particles, `prefers-reduced-motion`).
- **Routes:** `/` (Home), `/setup/` (Gaming Setup), `/configs/` (Competitive Settings) with Astro `<ClientRouter />` transitions and persistent Web Audio music player (`transition:persist="heretic-audio-engine"`).

## Delivered in v0.4.0

- **Read-only local collectors:**
  - `scripts/collect-hardware.ps1` — passive Windows CIM/WMI + Win32 display mode collector (allowlist-only; excludes serials, UUIDs, MAC/IP, hostname, username, device instance IDs, product keys, and personal paths). Writes sanitized review output to gitignored `.local/hardware-sanitized.json`.
  - `scripts/collect-cs2-config.ps1` — passive read-only Steam/CS2 parser (allowlist-only; excludes Steam IDs, account names, credentials, tokens, private server IPs, and personal paths). Writes sanitized review drafts to gitignored `.local/cs2-config-sanitized.json` and `.local/cs2-public-draft.cfg`.
- **Gaming Setup UI (`src/config/setup.ts`, `src/pages/setup/index.astro`):** Extended for product images (`image`, `imageAlt`), specs (`specs`), official manufacturer links (`officialUrl`, `officialLabel`), optional affiliate links (`affiliateUrl`, `affiliateLabel`), and personal equipment notes (`notes`). Unapproved hardware remains unpopulated (`null` / `[]`).
- **Music Library (`src/config/playlist.ts`, `src/components/MusicPlayer.astro`, `docs/MUSIC-LIBRARY.md`):** Added optional track `cover` and `license` fields and documented adding authorized, metadata-stripped MP3 tracks in `public/audio/`.
- **Public Repo & GitHub Readiness:**
  - Local Git repository initialized in this project root on branch `main`.
  - Local author identity configured exclusively on this repo: `0xHRC <370348892+0xhrc@users.noreply.github.com>` (global Git config untouched).
  - Local HTTP credential isolation enabled (`credential.useHttpPath=true`, `credential.username=0xhrc`) to prevent accidental personal-account authentication.
  - Remote `origin` configured to `https://github.com/0xhrc/0xhrc.github.io.git` (verified owned by `0xhrc`, user ID `370348892`).
  - `.gitignore` excludes `node_modules/`, `dist/`, `.astro/`, `.local/`, collector outputs, diagnostics, credentials/keys, private assets, and local backups (`heretic-fallen-angel/`, `backups/`).
  - OPSEC pass completed: zero personal paths, zero secrets/tokens, zero Steam IDs/IPs/MACs, zero metadata in `public/assets/avatar.png`, `public/og-image.png`, and `public/audio/ambient-demo.mp3`.

## Pending User Approvals & Next Steps

1. **Approve local site preview and public file list** before executing the first `git push -u origin main`.
2. **Confirm multimedia asset publication authorization** for `public/assets/avatar.png` and `public/audio/ambient-demo.mp3` (baseline demo assets currently included in `public/`).
3. **Authenticate Git as `0xhrc`** (isolated from any personal `gh` / Windows Credential Manager session) before pushing to `https://github.com/0xhrc/0xhrc.github.io.git`, then enable GitHub Pages (`Settings → Pages → Source: GitHub Actions`).
4. **Approve real profile data publication:** Review `.local/hardware-sanitized.json`, `.local/cs2-config-sanitized.json`, and `.local/cs2-public-draft.cfg` to populate `src/config/setup.ts` and `src/config/configs.ts` (plus manual Mouse/Keyboard/Headset/Mousepad/Cooling models and Mouse DPI).
5. **Final audio library & Heretic Studio launch:** Replace/expand `public/audio/ambient-demo.mp3` with final authorized MP3 tracks, and switch `HERETIC_STUDIO.status` in `src/config/socials.ts` once `https://0xhrc.alfastore.fun` is live.
