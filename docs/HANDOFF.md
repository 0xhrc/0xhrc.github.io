# HANDOFF — v0.4.1 Final Release (15/15 Hardware Assets Restored — Awaiting Final Push)

## Release State

- **Production URL:** `https://0xhrc.github.io/` (v0.4.0 deployed at `c8be8c4`)
- **Local Branch:** `main` (checkpoint `a6d1077` + 15 restored hardware WebPs & `setup.ts` uncommitted awaiting final commit/push confirmation)
- **Author & Auth Isolation:** `0xHRC <370348892+0xhrc@users.noreply.github.com>` via local Git Credential Manager (`credential.useHttpPath=true`, local `manager` helper override). Global Git config and personal `gh` CLI remain untouched.

## Included in v0.4.1

- **HERETIC Identity:** Rebranded from `Fallen Angel` → `HERETIC` / `HERETIC IDENTITY` (`HereticScene.astro`, titles, SEO/OG, docs, `package.json` `0.4.1`), preserving the visual system and gitignored local v0.2 backup.
- **Avatar, Favicon & OG:** Owner-provided `512×512` `public/assets/avatar.png` (circular on Home, zero text overlay), coherent `public/favicon.png` (64×64) and `public/og-image.png` (1200×630).
- **Gaming Setup (`/setup/`) — 15/15 Real Hardware Assets Restored:**
  - All 15 approved `1200×800` transparent WebP images restored byte-for-byte from `.local/hardware-frozen/` to `public/assets/hardware/` and linked in `src/config/setup.ts` (`0` SVG fallbacks in catalog).
  - Owner's manual edit `public/assets/hardware/headset.webp` preserved byte-for-byte (`SHA-256: 60be2b4da133b52b37db402ab5e80805fe4bd7909b9a32a9402f6336f1a20513`, locked against batch overwrites in `.local/hardware-manifest.json`).
  - Exact confirmed SKUs & official manufacturer links preserved (`ASUS PRIME B450M-GAMING II`, `XFX AMD Radeon RX 7600 RX-76PMBABFY`, `HyperX Pulsefire Mat XL HMPM1-XL / 4Z7X5AA`, `Samsung Odyssey G5 LS32CG552ELMZD`, `Redragon Kumara Pro K552RGB-BRS-B`, `SayoDevice O3C White`, `Havit HV-H2002D Black`, `Rise Mode RM-WCB-02-RGB`, `T-Dagger T-TGC305W`, etc.).
  - **Provenance & Permissions Note:** `.local/hardware-manifest.json` and `.local/asset-permissions-review.json` preserve full origin and third-party rights classifications (`10` manufacturer DAM renders `Permission pending`, `5` distributor/marketplace renders `Restricted`) without claiming ownership or inventing licenses.
- **Competitive Settings (`/configs/`):** CS2 telemetry (`1920×1080`, `16:9`, `280 Hz`, `Fullscreen`, `400 DPI`, `1.75`, `700 eDPI`, Zoom `1`), SVG crosshair preview, responsive 16:9 `public/assets/configs/viewmodel.webp` (`ILLUSTRATIVE PREVIEW` + `<dialog>` lightbox), 12 verified graphics settings, CFG download disabled (`CFG PENDING APPROVAL`).
- **Home & Persistent Player:** 7 social links (including GitHub `https://github.com/0xhrc`), Heretic Studio (`COMING SOON`), and persistent Web Audio player with subpage minimize/restore.

## Pending Action

1. **Owner confirmation** of `http://localhost:4321/setup/` and final diff to commit the restored hardware assets, push `main` to `origin`, verify GitHub Actions + `https://0xhrc.github.io/`, and create tag `v0.4.1`.
