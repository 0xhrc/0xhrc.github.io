# AGENTS.md — Heretic Identity

Operational guidance for agents continuing work on `Heretic-Identity`.

## Core Constraints

- **Visual baseline is locked:** Preserve the HERETIC dark-cinematic identity (black, electric blue `#51abff`/`#a5ddff`, silver, white, black wings SVG, luminous halo, glassmorphic central card, subtle particles, minimal typography).
- **Do not modify `heretic-fallen-angel/`:** That gitignored local directory is the archived v0.2 static baseline.
- **No fabricated data:** Never invent hardware models, affiliate links, CS2 settings, crosshair codes, or personal identifiers. Keep unknown fields as `null` or `[]` in `src/config/`.
- **Privacy strictness:** No third-party trackers, analytics, external font CDNs, credentials, or asset metadata (strip EXIF/tEXt/ID3 from any new images or MP3 files).
- **GitHub Pages compatibility:** Always route internal links and `public/` assets through `withBase()` from `src/config/site.ts`. Never hardcode root-only `/assets/...` paths or custom domains without explicit authorization.

## Architecture Notes

- **Persistent audio across navigation:** `<ClientRouter />` (Astro View Transitions) preserves `#heretic-audio-engine` (`transition:persist="heretic-audio-engine"`), `HereticScene`, and `EntryOverlay`. UI instances (`[data-heretic-player]`) re-bind to `window.__hereticAudio` on `astro:page-load`.
- **Adding full MP3 tracks:** Place authorized, metadata-stripped `.mp3` files in `public/audio/` and register them in `src/config/playlist.ts`.
- **Updating Gaming Setup:** Edit `src/config/setup.ts`. Setting `model`, `specs`, `image`, or `affiliateUrl` automatically switches a card from `PENDING` to `VERIFIED`.
- **Updating Competitive Settings:** Edit `src/config/configs.ts`. `eDPI` computes automatically when both `dpi` and `sensitivity` are numeric. `cfgDownload` activates only when `reviewed: true` and `filePath` is set.

## Verification Checklist

1. `npm run check` passes with 0 errors.
2. `npm run build` succeeds both at `/` and with `BASE_PATH=/<repo>/ SITE_URL=https://example.github.io`.
3. Browser check on desktop & mobile: no console errors, entry modal works, audio plays & persists across `/` -> `/setup/` -> `/configs/`, social links and Heretic Studio (`COMING SOON`) match official URLs.
