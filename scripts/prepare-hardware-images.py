#!/usr/bin/env python3
"""
Heretic Identity — Hardware Asset Processing Pipeline

Processes hardware product photography into uniform 1200x800 transparent WebP
assets stripped of metadata, preserving original proportions, logos, and colors.

Features:
  - Single-item (--id) and batch (--all) processing
  - Native alpha preservation (skips BG removal when already transparent)
  - Optional Rembg integration with deterministic studio border flood-fill fallback
  - Tight transparent crop + proportional centering + uniform padding on 1200x800 canvas
  - Metadata-free optimized WebP output
  - Local Review Gallery HTML + Contact Sheet PNG + JSON processing report
  - Explicit approval gate (--publish-approved copies ONLY approved items to public/assets/hardware/)
"""

from __future__ import annotations

import argparse
import html
import json
import os
import shutil
import sys
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

CANVAS_W = 1200
CANVAS_H = 800
DEFAULT_PADDING = 0.10
DEFAULT_QUALITY = 88
SUPPORTED_EXTS = (".png", ".webp", ".jpg", ".jpeg")


def has_native_transparency(img: Image.Image) -> bool:
    """Return True if the image already has meaningful transparent borders."""
    if img.mode not in ("RGBA", "LA", "PA") and "transparency" not in img.info:
        return False
    rgba = img.convert("RGBA")
    alpha = np.array(rgba.getchannel("A"), dtype=np.uint8)
    border = np.concatenate([alpha[0, :], alpha[-1, :], alpha[:, 0], alpha[:, -1]])
    transparent_border_ratio = float(np.mean(border < 240))
    return transparent_border_ratio > 0.15


def remove_background_rembg(img: Image.Image) -> Image.Image:
    from rembg import remove  # type: ignore

    return remove(img.convert("RGBA")).convert("RGBA")


def remove_background_studio(
    img: Image.Image,
    tolerance: float = 28.0,
    remove_enclosed: bool = False,
    enclosed_min_area: int = 2500,
) -> Image.Image:
    """
    Border-seeded studio backdrop segmentation.
    Only removes background connected to the outer border, protecting interior
    highlights, logos, and dark chassis vents from accidental erasure.
    When remove_enclosed=True (e.g. headset headband arches), also removes large
    enclosed studio-backdrop holes matching the corner background color.
    """
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.float32)

    # Estimate uniform backdrop color from the 4 corner patches
    patch = max(4, min(16, min(h, w) // 20))
    corners = np.concatenate([
        rgb[:patch, :patch].reshape(-1, 3),
        rgb[:patch, -patch:].reshape(-1, 3),
        rgb[-patch:, :patch].reshape(-1, 3),
        rgb[-patch:, -patch:].reshape(-1, 3),
    ], axis=0)
    bg_color = np.median(corners, axis=0)

    # Check if corners are reasonably uniform (studio backdrop)
    corner_spread = float(np.median(np.linalg.norm(corners - bg_color, axis=1)))
    eff_tol = max(tolerance, corner_spread * 2.2 + 12.0)

    dist = np.linalg.norm(rgb - bg_color, axis=2)
    is_bg_candidate = dist <= eff_tol

    visited = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    # Seed all border pixels matching the studio backdrop
    for x in range(w):
        if is_bg_candidate[0, x]:
            visited[0, x] = True
            queue.append((0, x))
        if is_bg_candidate[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            queue.append((h - 1, x))
    for y in range(h):
        if is_bg_candidate[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            queue.append((y, 0))
        if is_bg_candidate[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            queue.append((y, w - 1))

    # 4-connected BFS flood fill from outer border
    while queue:
        cy, cx = queue.popleft()
        if cy > 0 and not visited[cy - 1, cx] and is_bg_candidate[cy - 1, cx]:
            visited[cy - 1, cx] = True
            queue.append((cy - 1, cx))
        if cy + 1 < h and not visited[cy + 1, cx] and is_bg_candidate[cy + 1, cx]:
            visited[cy + 1, cx] = True
            queue.append((cy + 1, cx))
        if cx > 0 and not visited[cy, cx - 1] and is_bg_candidate[cy, cx - 1]:
            visited[cy, cx - 1] = True
            queue.append((cy, cx - 1))
        if cx + 1 < w and not visited[cy, cx + 1] and is_bg_candidate[cy, cx + 1]:
            visited[cy, cx + 1] = True
            queue.append((cy, cx + 1))

    # Optional: remove large enclosed studio-backdrop holes (e.g. inside headset headband arch)
    if remove_enclosed:
        rem_mask = is_bg_candidate & ~visited
        checked = np.zeros((h, w), dtype=bool)
        ys_rem, xs_rem = np.where(rem_mask)
        for sy, sx in zip(ys_rem.tolist(), xs_rem.tolist()):
            if checked[sy, sx]:
                continue
            comp: list[tuple[int, int]] = []
            q2: deque[tuple[int, int]] = deque([(sy, sx)])
            checked[sy, sx] = True
            while q2:
                cy, cx = q2.popleft()
                comp.append((cy, cx))
                if cy > 0 and rem_mask[cy - 1, cx] and not checked[cy - 1, cx]:
                    checked[cy - 1, cx] = True
                    q2.append((cy - 1, cx))
                if cy + 1 < h and rem_mask[cy + 1, cx] and not checked[cy + 1, cx]:
                    checked[cy + 1, cx] = True
                    q2.append((cy + 1, cx))
                if cx > 0 and rem_mask[cy, cx - 1] and not checked[cy, cx - 1]:
                    checked[cy, cx - 1] = True
                    q2.append((cy, cx - 1))
                if cx + 1 < w and rem_mask[cy, cx + 1] and not checked[cy, cx + 1]:
                    checked[cy, cx + 1] = True
                    q2.append((cy, cx + 1))
            if len(comp) >= enclosed_min_area:
                for cy, cx in comp:
                    visited[cy, cx] = True

    # Build alpha channel with smooth anti-aliased edge transition
    alpha = np.full((h, w), 255, dtype=np.uint8)
    alpha[visited] = 0

    # Soften 1-pixel fringe adjacent to removed background to prevent white halos
    fringe = np.zeros((h, w), dtype=bool)
    fringe[1:, :] |= visited[:-1, :]
    fringe[:-1, :] |= visited[1:, :]
    fringe[:, 1:] |= visited[:, :-1]
    fringe[:, :-1] |= visited[:, 1:]
    fringe &= ~visited

    soft_band = eff_tol * 1.9
    fringe_factor = np.clip((dist - eff_tol * 0.65) / max(1.0, (soft_band - eff_tol * 0.65)), 0.0, 1.0)
    alpha[fringe] = np.minimum(alpha[fringe], (fringe_factor[fringe] * 255.0).astype(np.uint8))

    out = arr.copy()
    out[:, :, 3] = alpha
    result = Image.fromarray(out, mode="RGBA")
    # Mild 0.5px blur on alpha only for crisp edge anti-aliasing
    a_smooth = result.getchannel("A").filter(ImageFilter.GaussianBlur(radius=0.5))
    result.putalpha(a_smooth)
    return result


def crop_transparent(img: Image.Image, alpha_threshold: int = 12) -> Image.Image:
    rgba = img.convert("RGBA")
    alpha = np.array(rgba.getchannel("A"), dtype=np.uint8)
    mask = alpha > alpha_threshold
    if not np.any(mask):
        return rgba
    ys, xs = np.where(mask)
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    return rgba.crop((x0, y0, x1, y1))


def center_on_canvas(
    img: Image.Image,
    canvas_w: int = CANVAS_W,
    canvas_h: int = CANVAS_H,
    padding: float = DEFAULT_PADDING,
) -> Image.Image:
    inner_w = int(round(canvas_w * (1.0 - 2.0 * padding)))
    inner_h = int(round(canvas_h * (1.0 - 2.0 * padding)))
    src_w, src_h = img.size
    if src_w == 0 or src_h == 0:
        return Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))

    scale = min(inner_w / src_w, inner_h / src_h)
    new_w = max(1, int(round(src_w * scale)))
    new_h = max(1, int(round(src_h * scale)))
    resized = img.resize((new_w, new_h), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    offset_x = (canvas_w - new_w) // 2
    offset_y = (canvas_h - new_h) // 2
    canvas.paste(resized, (offset_x, offset_y), resized)
    return canvas


def process_image(
    src_path: Path,
    dst_path: Path,
    bg_engine: str = "auto",
    padding: float = DEFAULT_PADDING,
    quality: int = DEFAULT_QUALITY,
    tolerance: float = 28.0,
    remove_enclosed: bool = False,
) -> dict[str, Any]:
    with Image.open(src_path) as raw:
        raw.load()
        orig_w, orig_h = raw.size
        orig_mode = raw.mode
        orig_bytes = src_path.stat().st_size

        if has_native_transparency(raw):
            worked = raw.convert("RGBA")
            bg_method = "preserved-native-alpha"
        elif bg_engine == "none":
            worked = raw.convert("RGBA")
            bg_method = "none"
        else:
            use_rembg = False
            if bg_engine in ("auto", "rembg"):
                try:
                    import rembg  # noqa: F401
                    use_rembg = True
                except ImportError:
                    if bg_engine == "rembg":
                        raise RuntimeError("rembg requested but not installed in current Python environment")
            if use_rembg:
                worked = remove_background_rembg(raw)
                bg_method = "rembg"
            else:
                worked = remove_background_studio(raw, tolerance=tolerance, remove_enclosed=remove_enclosed)
                bg_method = "studio-border-floodfill+enclosed" if remove_enclosed else "studio-border-floodfill"

    cropped = crop_transparent(worked)
    crop_w, crop_h = cropped.size
    final_img = center_on_canvas(cropped, CANVAS_W, CANVAS_H, padding)

    # Save metadata-free RGBA WebP (explicitly passing no exif/icc_profile/xmp)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    final_img.save(
        dst_path,
        format="WEBP",
        quality=quality,
        method=6,
        lossless=False,
    )
    out_bytes = dst_path.stat().st_size

    return {
        "sourceFile": str(src_path.name),
        "outputFile": str(dst_path.name),
        "originalDimensions": f"{orig_w}x{orig_h}",
        "originalMode": orig_mode,
        "originalBytes": orig_bytes,
        "croppedDimensions": f"{crop_w}x{crop_h}",
        "outputDimensions": f"{CANVAS_W}x{CANVAS_H}",
        "outputBytes": out_bytes,
        "compressionRatio": round(out_bytes / max(1, orig_bytes), 3),
        "bgMethod": bg_method,
        "metadataStripped": True,
    }


def build_contact_sheet(
    processed_entries: list[dict[str, Any]],
    processed_dir: Path,
    out_path: Path,
) -> None:
    if not processed_entries:
        return

    cols = 4
    rows = (len(processed_entries) + cols - 1) // cols
    cell_w, cell_h = 360, 270
    pad = 16
    header_h = 54
    sheet_w = cols * cell_w + (cols + 1) * pad
    sheet_h = header_h + rows * cell_h + (rows + 1) * pad

    sheet = Image.new("RGBA", (sheet_w, sheet_h), (4, 9, 16, 255))
    draw = ImageDraw.Draw(sheet)
    draw.text((pad, 18), "0xHRC — HARDWARE ASSET PIPELINE REVIEW CONTACT SHEET (1200x800 WebP)", fill=(165, 221, 255, 255))

    for idx, item in enumerate(processed_entries):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * (cell_w + pad)
        y0 = header_h + pad + r * (cell_h + pad)
        x1 = x0 + cell_w
        y1 = y0 + cell_h

        # Dark glassmorphic card frame with subtle radial glow center
        draw.rounded_rectangle([x0, y0, x1, y1], radius=12, fill=(10, 21, 34, 255), outline=(157, 207, 242, 90), width=1)
        draw.rounded_rectangle([x0 + 10, y0 + 10, x1 - 10, y0 + 206], radius=8, fill=(7, 17, 29, 255), outline=(157, 207, 242, 40), width=1)

        webp_path = processed_dir / f"{item['id']}.webp"
        if webp_path.exists():
            with Image.open(webp_path) as prod:
                thumb = prod.convert("RGBA").resize((288, 192), Image.Resampling.LANCZOS)
                sheet.paste(thumb, (x0 + (cell_w - 288) // 2, y0 + 12), thumb)

        kb = item["processing"]["outputBytes"] / 1024.0
        method = item["processing"]["bgMethod"]
        draw.text((x0 + 14, y0 + 216), f"{item['model'][:42]}", fill=(244, 249, 255, 255))
        draw.text((x0 + 14, y0 + 236), f"{kb:.1f} KB | {method} | {item['approvalStatus']}", fill=(141, 155, 172, 255))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(out_path, format="PNG", optimize=True)


def build_review_gallery(
    manifest_items: list[dict[str, Any]],
    report_by_id: dict[str, dict[str, Any]],
    out_html: Path,
) -> None:
    cards_html: list[str] = []
    for item in manifest_items:
        hid = item["id"]
        proc = report_by_id.get(hid)
        model = html.escape(item.get("model") or hid)
        category = html.escape(item.get("category") or "")
        lic = html.escape(item.get("license") or "Unspecified")
        status = html.escape(item.get("approvalStatus") or "unknown")
        src_url = item.get("sourceUrl")
        img_url = item.get("imageUrl")

        orig_rel = f"hardware-originals/{Path(item['localOriginal']).name}" if item.get("localOriginal") else None
        proc_rel = f"hardware-processed/{hid}.webp" if proc else None

        size_info = (
            f"{proc['outputBytes'] / 1024:.1f} KB ({proc['outputDimensions']}, {proc['bgMethod']})"
            if proc
            else "No asset processed"
        )
        orig_info = (
            f"{item['originalBytes'] / 1024:.1f} KB ({item['originalDimensions']})"
            if item.get("originalBytes")
            else "Not acquired"
        )

        orig_slot = (
            f'<img src="{html.escape(orig_rel)}" alt="Original {model}" />'
            if orig_rel
            else '<div class="empty">No original downloaded</div>'
        )
        proc_slot = (
            f'<img src="{html.escape(proc_rel)}" alt="Processed {model}" />'
            if proc_rel
            else '<div class="empty">Pending acquisition</div>'
        )
        card_slot = (
            f'<div class="mock-media"><img src="{html.escape(proc_rel)}" alt="{model}" /></div>'
            if proc_rel
            else '<div class="mock-media"><span class="empty">SVG Fallback</span></div>'
        )

        links = []
        if src_url:
            links.append(f'<a href="{html.escape(src_url)}" target="_blank" rel="noopener noreferrer">Official Page ↗</a>')
        if img_url:
            links.append(f'<a href="{html.escape(img_url)}" target="_blank" rel="noopener noreferrer">Source Image ↗</a>')

        badge_cls = "ready" if proc else "missing"
        cards_html.append(f"""
        <section class="row">
          <div class="row-head">
            <div>
              <span class="cat">{category} · <code>{html.escape(hid)}</code></span>
              <h2>{model}</h2>
            </div>
            <span class="badge {badge_cls}">{status}</span>
          </div>
          <div class="cols">
            <figure>
              <figcaption>ORIGINAL — {orig_info}</figcaption>
              <div class="stage orig">{orig_slot}</div>
            </figure>
            <figure>
              <figcaption>PROCESSED WEBP — {size_info}</figcaption>
              <div class="stage checker">{proc_slot}</div>
            </figure>
            <figure>
              <figcaption>HERETIC CARD PREVIEW</figcaption>
              <div class="mock-card">
                {card_slot}
                <div class="mock-meta">
                  <span>{category.upper()}</span>
                  <strong>{model}</strong>
                </div>
              </div>
            </figure>
          </div>
          <div class="meta-foot">
            <span><strong>License / Note:</strong> {lic}</span>
            <span class="links">{' · '.join(links) if links else '—'}</span>
          </div>
        </section>
        """)

    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>0xHRC — Hardware Asset Review Gallery (Local Only)</title>
<style>
  :root {{ color-scheme: dark; --ice: #a5ddff; --line: #9dcff238; }}
  * {{ box-sizing: border-box; }}
  body {{ margin: 0; padding: 28px; background: radial-gradient(ellipse at 50% 0%, #10314c, #04080f 65%); color: #eef5fc; font: 14px/1.5 system-ui, sans-serif; }}
  header {{ max-width: 1280px; margin: 0 auto 24px; padding: 20px 24px; border-radius: 14px; background: #08121ed9; border: 1px solid var(--line); }}
  h1 {{ margin: 0 0 6px; font-size: 24px; }}
  header p {{ margin: 0; color: #9ab0c4; font-size: 13px; }}
  main {{ max-width: 1280px; margin: 0 auto; display: grid; gap: 18px; }}
  .row {{ padding: 18px; border-radius: 14px; background: linear-gradient(150deg, #0d1825cc, #04080fe8); border: 1px solid var(--line); }}
  .row-head {{ display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }}
  .cat {{ font: 10px ui-monospace, monospace; letter-spacing: 1.8px; color: var(--ice); text-transform: uppercase; }}
  h2 {{ margin: 4px 0 0; font-size: 17px; }}
  .badge {{ font: 10px ui-monospace, monospace; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); }}
  .badge.ready {{ color: #cdeeff; background: #14334d99; border-color: #79d1ff66; }}
  .badge.missing {{ color: #d8b98a; background: #2e221088; border-color: #d8b98a55; }}
  .cols {{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }}
  figure {{ margin: 0; }}
  figcaption {{ font: 10px ui-monospace, monospace; letter-spacing: 1.2px; color: #8da5ba; margin-bottom: 6px; }}
  .stage {{ height: 210px; border-radius: 10px; border: 1px solid #9dcff226; display: grid; place-items: center; padding: 12px; overflow: hidden; }}
  .stage.orig {{ background: #101720; }}
  .stage.checker {{ background-image: linear-gradient(45deg, #1b2430 25%, transparent 25%), linear-gradient(-45deg, #1b2430 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b2430 75%), linear-gradient(-45deg, transparent 75%, #1b2430 75%); background-size: 16px 16px; background-position: 0 0, 0 8px, 8px -8px, -8px 0; background-color: #111822; }}
  .stage img {{ max-width: 100%; max-height: 100%; object-fit: contain; }}
  .mock-card {{ height: 210px; padding: 12px; border-radius: 10px; background: linear-gradient(150deg, #0d1825cc, #04080fe8); border: 1px solid #9dcff230; display: flex; flex-direction: column; gap: 10px; }}
  .mock-media {{ flex: 1; min-height: 0; border-radius: 8px; border: 1px solid #9dcff228; background: radial-gradient(ellipse at 50% 45%, #2374b542, #0b1b2dcc 55%, #050a12ee 100%); display: grid; place-items: center; padding: 10px; overflow: hidden; }}
  .mock-media img {{ width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 10px 18px rgba(0,0,0,0.72)) drop-shadow(0 0 14px rgba(81,171,255,0.22)); transition: transform .25s ease; }}
  .mock-card:hover .mock-media img {{ transform: scale(1.04); }}
  .mock-meta span {{ display: block; font: 9px ui-monospace, monospace; letter-spacing: 1.6px; color: var(--ice); }}
  .mock-meta strong {{ font-size: 13px; }}
  .empty {{ font: 11px ui-monospace, monospace; color: #6e879d; }}
  .meta-foot {{ margin-top: 12px; padding-top: 10px; border-top: 1px solid #9dcff21a; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; font-size: 12px; color: #9cb2c6; }}
  .links a {{ color: var(--ice); text-decoration: none; font: 11px ui-monospace, monospace; }}
  @media (max-width: 920px) {{ .cols {{ grid-template-columns: 1fr; }} }}
</style>
</head>
<body>
<header>
  <h1>0xHRC — Hardware Asset Review Gallery (Local Staging Only)</h1>
  <p>Inspect original vs. processed 1200×800 transparent WebP assets before approving publication to <code>public/assets/hardware/</code>.</p>
</header>
<main>
{''.join(cards_html)}
</main>
</body>
</html>
"""
    out_html.parent.mkdir(parents=True, exist_ok=True)
    out_html.write_text(page, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Prepare 1200x800 transparent WebP hardware assets.")
    parser.add_argument("--all", action="store_true", help="Process all available originals from .local/hardware-manifest.json")
    parser.add_argument("--id", dest="item_id", help="Process a single hardware ID")
    parser.add_argument("--input", dest="input_file", help="Optional explicit input image path (with --id)")
    parser.add_argument("--bg-engine", choices=["auto", "rembg", "studio", "none"], default="auto")
    parser.add_argument("--padding", type=float, default=DEFAULT_PADDING, help="Uniform canvas padding ratio (default 0.10)")
    parser.add_argument("--quality", type=int, default=DEFAULT_QUALITY, help="WebP quality 1-100 (default 88)")
    parser.add_argument("--tolerance", type=float, default=28.0, help="Studio backdrop color distance tolerance (default 28.0)")
    parser.add_argument("--remove-enclosed", action="store_true", help="Also clear large enclosed studio backdrop holes (e.g. headset headband arch)")
    parser.add_argument("--force-overwrite-manual", action="store_true", help="Explicitly allow overwriting manually edited/protected assets")
    parser.add_argument("--publish-approved", action="store_true", help="Copy ONLY items with approvalStatus=='approved' to public/assets/hardware/")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    local_dir = repo_root / ".local"
    orig_dir = local_dir / "hardware-originals"
    proc_dir = local_dir / "hardware-processed"
    public_hw_dir = repo_root / "public" / "assets" / "hardware"
    manifest_path = local_dir / "hardware-manifest.json"
    report_path = local_dir / "hardware-processing-report.json"
    gallery_path = local_dir / "hardware-review-gallery.html"
    contact_path = local_dir / "hardware-contact-sheet.png"

    if not args.all and not args.item_id and not args.publish_approved:
        parser.print_help()
        return 1

    manifest_data: dict[str, Any] = {"schemaVersion": "1.0", "items": []}
    if manifest_path.exists():
        manifest_data = json.loads(manifest_path.read_text(encoding="utf-8"))
    items: list[dict[str, Any]] = manifest_data.get("items", [])

    report_by_id: dict[str, dict[str, Any]] = {}
    if report_path.exists():
        prev = json.loads(report_path.read_text(encoding="utf-8"))
        for r in prev.get("processed", []):
            report_by_id[r["id"]] = r["processing"]

    targets: list[tuple[str, Path, dict[str, Any]]] = []
    if args.item_id:
        match = next((i for i in items if i["id"] == args.item_id), {"id": args.item_id, "model": args.item_id, "approvalStatus": "pending_owner_review"})
        if args.input_file:
            src = Path(args.input_file)
        else:
            src = None
            for ext in SUPPORTED_EXTS:
                cand = orig_dir / f"{args.item_id}{ext}"
                if cand.exists():
                    src = cand
                    break
            if src is None:
                print(f"[ERROR] No original image found for id '{args.item_id}' in {orig_dir}", file=sys.stderr)
                return 1
        targets.append((args.item_id, src, match))
    elif args.all:
        for item in items:
            if item.get("localOriginal"):
                src = repo_root / item["localOriginal"]
                if src.exists():
                    targets.append((item["id"], src, item))

    processed_summary: list[dict[str, Any]] = []
    for hid, src, meta in targets:
        if (meta.get("manuallyEdited") or meta.get("protectFromBatch")) and not args.force_overwrite_manual:
            print(f"[SKIP-PROTECTED] {hid:18s} manually edited asset locked (pass --force-overwrite-manual to override)")
            continue
        dst = proc_dir / f"{hid}.webp"
        stats = process_image(
            src,
            dst,
            bg_engine=args.bg_engine,
            padding=args.padding,
            quality=args.quality,
            tolerance=args.tolerance,
            remove_enclosed=args.remove_enclosed,
        )
        report_by_id[hid] = stats
        print(
            f"[PROCESSED] {hid:18s} {stats['originalDimensions']} -> {stats['outputDimensions']} "
            f"| {stats['originalBytes']/1024:.1f}KB -> {stats['outputBytes']/1024:.1f}KB | {stats['bgMethod']}"
        )

    for item in items:
        if item["id"] in report_by_id:
            processed_summary.append({
                "id": item["id"],
                "model": item.get("model"),
                "approvalStatus": item.get("approvalStatus"),
                "processing": report_by_id[item["id"]],
            })

    report_payload = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "canvas": f"{CANVAS_W}x{CANVAS_H}",
        "padding": args.padding,
        "quality": args.quality,
        "processedCount": len(processed_summary),
        "totalCatalogCount": len(items),
        "processed": processed_summary,
    }
    local_dir.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report_payload, indent=2), encoding="utf-8")

    build_contact_sheet(processed_summary, proc_dir, contact_path)
    build_review_gallery(items, report_by_id, gallery_path)
    print(f"Report:  {report_path}")
    print(f"Gallery: {gallery_path}")
    print(f"Sheet:   {contact_path}")

    if args.publish_approved:
        public_hw_dir.mkdir(parents=True, exist_ok=True)
        published = 0
        for item in items:
            if item.get("approvalStatus") == "approved":
                if (item.get("manuallyEdited") or item.get("protectFromBatch")) and not args.force_overwrite_manual:
                    print(f"[SKIP-PROTECTED] public/assets/hardware/{item['id']}.webp preserved (manually edited)")
                    continue
                src_webp = proc_dir / f"{item['id']}.webp"
                if src_webp.exists():
                    shutil.copy2(src_webp, public_hw_dir / f"{item['id']}.webp")
                    published += 1
                    print(f"[PUBLISHED] public/assets/hardware/{item['id']}.webp")
        print(f"Published {published} explicitly approved asset(s).")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
