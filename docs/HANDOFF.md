# HANDOFF — v0.4.1 Final Release

## Release State

- **Production URL:** `https://0xhrc.github.io/`
- **Repository:** `https://github.com/0xhrc/0xhrc.github.io` (`main`)
- **Author & Auth Isolation:** `0xHRC <370348892+0xhrc@users.noreply.github.com>` via local Git Credential Manager (`credential.useHttpPath=true`, local `manager` helper override). Global Git config and personal `gh` CLI remain untouched.

## Delivered in v0.4.1

- **HERETIC Rebranding:** Removed active `FALLEN ANGEL` nomenclature across titles, entry overlay, eyebrow, SEO/OG metadata, `README.md`, `AGENTS.md`, `docs/MUSIC-LIBRARY.md`, and `package.json`. Renamed `FallenAngelScene.astro` → `HereticScene.astro` with `transition:persist="heretic-*"` while preserving the exact visual design and untouched local v0.2 backup (`heretic-fallen-angel/`, gitignored).
- **New Profile Avatar & Brand Assets:** Integrated owner-provided `512×512` `public/assets/avatar.png` (circular framing preserved on Home, zero text overlay), generated coherent metadata-free `public/favicon.png` (64×64) and `public/og-image.png` (1200×630).
- **Competitive Settings (`/configs/`) & Viewmodel Preview:**
  - Real CS2 telemetry (`1920×1080`, `16:9`, `280 Hz`, `Fullscreen`, `400 DPI`, `1.75` sensitivity, `700 eDPI`, Zoom `1`), SVG crosshair preview (`CrosshairPreview.astro`), 12 verified graphics settings (omitting unconfirmed NVIDIA Reflex on AMD RX 7600), and hidden unknown Launch Options.
  - Integrated owner-provided `public/assets/configs/viewmodel.webp` (`1672×941`, `16:9`, `object-fit: contain`) inside the Viewmodel card below the console commands with discreet `FOV 68 · X -0.5 · Y 2 · Z -1` readout, `ILLUSTRATIVE PREVIEW` label, and zero-dependency native `<dialog>` enlarged lightbox.
  - Sanitized CFG download remains disabled (`CFG PENDING APPROVAL`) pending explicit owner approval.
- **Gaming Setup (`/setup/`) — 15 Exact Confirmed SKUs:**
  - All 15 items populated with confirmed models, SKUs, specs, and official manufacturer links (including `ASUS PRIME B450M-GAMING II`, `XFX AMD Radeon RX 7600 RX-76PMBABFY`, `HyperX Pulsefire Mat XL HMPM1-XL / 4Z7X5AA`, `Samsung Odyssey G5 LS32CG552ELMZD`, `Redragon Kumara Pro K552RGB-BRS-B`, `SayoDevice O3C White`, `Havit HV-H2002D Black`, `Rise Mode RM-WCB-02-RGB`, `T-Dagger T-TGC305W`).
  - **Asset Permissions Enforcement:** Completed single objective permissions review (`.local/asset-permissions-review.json`). All 15 third-party hardware WebPs (10 `Permission pending` manufacturer DAM renders + 5 `Restricted` retailer/marketplace renders, including the owner's manually retouched `headset.webp` preserved byte-for-byte) are frozen in gitignored `.local/hardware-frozen/` and excluded from Git and `dist/`. Public `/setup/` uses clean HERETIC SVG icons until reuse permission is confirmed or own photos are supplied.
- **Public Profile Refinements:** Added GitHub (`https://github.com/0xhrc`) to social icons, removed all internal dev labels (`SCHEMA READY`, `EDITABLE VIA`, `OFFICIAL / AFFILIATE SLOTS`), preserved Heretic Studio (`COMING SOON`), and added minimizable/restorable subpage docked music player with uninterrupted audio continuity.

## Pending Next Steps

1. **Owner final release approval:** Push `feat: finalize Heretic Identity v0.4.1` to `origin/main`, verify GitHub Actions + live `https://0xhrc.github.io/`, and create annotated/lightweight tag `v0.4.1`.
2. **Hardware photography / permissions:** Replace SVG fallbacks in `public/assets/hardware/` only with own photography or explicitly authorized manufacturer press-kit assets.
3. **Optional CFG download & monetization:** Publish reviewed `0xhrc-cs2.cfg` and Amazon Associates links in a subsequent phase when authorized.
