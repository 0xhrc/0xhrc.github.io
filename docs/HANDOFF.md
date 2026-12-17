# HANDOFF — v0.4.1 (Gaming Setup & Competitive Profile — Ready for Review)

## Public Deployment Baseline

- **Live URL:** `https://0xhrc.github.io/` (v0.4.0 deployed at `c8be8c4`)
- **Repository:** `https://github.com/0xhrc/0xhrc.github.io` (`main`)
- **Local Identity:** `0xHRC <370348892+0xhrc@users.noreply.github.com>` (isolated local GCM config; global Git config and personal `gh` CLI untouched).

## Delivered in Local Commit v0.4.1 (Awaiting Review Before Push)

### 1. Gaming Setup (`/setup/`) — Owner-Approved Hardware (`src/config/setup.ts`)
- **Gaming Peripherals (7 cards):**
  - Primary Monitor: MSI `MAG 276CXF` (`1920×1080`, `280 Hz`, `27" Rapid VA`)
  - Secondary Monitor: Samsung `Odyssey G5` (`2560×1440`, `165 Hz`)
  - Mouse: Logitech `G502 HERO` (`400 DPI`, `HERO 25K Sensor`)
  - Primary Keyboard: Redragon `Kumara Pro`
  - Secondary Keypad: SayoDevice `O3C`
  - Headset: Havit `H2002D`
  - Mousepad: HyperX `Pulsefire Mat XL` (`HMPM1-XL`, `4Z7X5AA`, `900×420×3 mm`, verified official HyperX specs)
- **PC Specifications (8 cards; PSU omitted as unreported):**
  - CPU: AMD `Ryzen 7 5700G` (`8 Cores / 16 Threads`)
  - GPU: AMD `Radeon RX 7600` (`8 GB GDDR6 VRAM`)
  - Motherboard: ASUS `PRIME B450M-GAMING` (exact variant noted as pending confirmation)
  - RAM: Corsair `Vengeance LPX 32 GB` (`2×16 GB`, `DDR4 3200 MHz`, `CMK32GX4M2E3200C16`)
  - Primary SSD: Kingston `NV3 NVMe 1 TB`
  - Secondary SSD: Kingston `A400 SATA 240 GB`
  - Cooling: Rise Mode `Gamer Black RGB 240 mm`
  - Case: T-Dagger `Cube White Mid Tower` (`T-TGC305W`)
- **UI refinements:** Added `keypad` and `case` icons, verified official manufacturer product links, removed all dev/placeholder strings (`EDITABLE VIA`, `OFFICIAL / AFFILIATE SLOTS`, `IMAGE SLOT`), kept optional affiliate fields prepared in schema (`affiliateUrl: null`, hidden in UI).

### 2. Competitive Settings (`/configs/`) — Local Preview Ready (`src/config/configs.ts`)
- **Core telemetry:** `1920×1080`, `16:9`, `280 Hz`, `Fullscreen`, `400 DPI`, `1.75` sensitivity, `700 eDPI` (auto-calculated), Zoom Sensitivity `1`.
- **Crosshair & Viewmodel:** Imported from sanitized local config (`CrosshairPreview.astro` renders live SVG preview from collected parameters with `DARK / DUST / BRIGHT` backdrops; `cl_crosshairgap` and share code not invented and explicitly disclosed).
- **Graphics Settings:** 12 verified settings displayed; `NVIDIA Reflex Low Latency` omitted/null pending confirmation on AMD RX 7600; unknown Launch Options hidden.
- **CFG Download:** Prepared in schema (`0xhrc-cs2.cfg`), kept unavailable (`CFG PENDING APPROVAL`) until owner approval.

### 3. Public Profile Refinements
- Added **GitHub** (`https://github.com/0xhrc`) to Home social icons (7-column desktop / 4-column mobile grid) while preserving Heretic Studio (`COMING SOON`).
- Removed `STATUS: SCHEMA READY` and internal dev labels across all pages.
- Added **Minimize / Restore** toggle to the subpage docked music player (persisted via `localStorage` key `0xhrc_player_minimized_v1`) with continuous uninterrupted audio playback across `/`, `/setup/`, and `/configs/`.

## Pending Actions (Awaiting Owner Approval)

1. **Review local preview (`http://localhost:4321/`)** and approve pushing v0.4.1 to `origin/main` (`https://0xhrc.github.io/`).
2. **Optional CFG publication:** Approve copying sanitized `.local/cs2-public-draft.cfg` to `public/configs/0xhrc-cs2.cfg` and setting `cfgDownload.reviewed = true`.
3. **Optional hardware details:** Confirm exact ASUS `PRIME B450M-GAMING` variant, optional authorized product photos, and future Amazon Associates links when ready.
4. **GitHub Pages Source setting (one-time):** Confirm `Settings → Pages → Source` is set to `GitHub Actions` to disable the legacy Jekyll build job.
