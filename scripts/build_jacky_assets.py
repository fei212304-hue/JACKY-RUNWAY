"""Build JACKY RUNWAY photo-turntable assets from the four uploaded triptychs.

Input : uploads/jacky-runway/look-01.png … look-04.png  (1204 × 904, white bg)
Output: public/jacky/looks/look-XX/{front,side,back,side-alt,poster}.webp
        public/jacky/products/look-XX/piece-01…04.webp  (160 × 200)

Only Pillow + NumPy are required. Each triptych is separated by connected
foreground components, so overlapping trains / fans never leak into a neighbour.
Run with the bundled Python:
    python scripts/build_jacky_assets.py
"""
from __future__ import annotations

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "uploads" / "jacky-runway"
LOOKS = ROOT / "public" / "jacky" / "looks"
PRODUCTS = ROOT / "public" / "jacky" / "products"
REVIEW = ROOT / ".asset-review"

CW, CH = 720, 960
BASELINE = 925
TARGET_H = 850


def components(rgb: np.ndarray):
    """Three foreground connected components: front, back, side (left→right)."""
    mask = rgb.min(axis=2) < 238
    mask[:5] = mask[-5:] = False
    mask[:, :5] = False
    mask[:, -5:] = False
    seen = np.zeros(mask.shape, dtype=bool)
    h, w = mask.shape
    found = []
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        queue = deque([(y, x)])
        seen[y, x] = True
        pixels = []
        while queue:
            cy, cx = queue.popleft()
            pixels.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and mask[ny, nx]:
                        seen[ny, nx] = True
                        queue.append((ny, nx))
        if len(pixels) < 30:
            continue
        ys = np.array([p[0] for p in pixels])
        xs = np.array([p[1] for p in pixels])
        found.append((int(xs.min()), len(pixels), ys, xs))
    found.sort(key=lambda item: item[0])
    found = [item for item in found if item[1] > 100_000]
    if len(found) != 3:
        raise RuntimeError(f"Expected 3 figures, got {len(found)}")
    return found


def rgba_figure(rgb: np.ndarray, ys: np.ndarray, xs: np.ndarray) -> Image.Image:
    h, w = rgb.shape[:2]
    alpha = np.zeros((h, w), dtype=np.uint8)
    alpha[ys, xs] = 255
    rgba = np.dstack([rgb, alpha])
    im = Image.fromarray(rgba, "RGBA")
    bbox = im.getchannel("A").getbbox()
    return im.crop(bbox)


def white_rgba(im: Image.Image) -> Image.Image:
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return bg


def save_webp(im: Image.Image, path: Path, quality: int = 90) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "WEBP", quality=quality, method=6)


DETAIL_BOXES = {
    # Original 1204 × 904 coords, all exact 4:5 crops. piece-01 = full front gown.
    "look-01": [
        None,
        (240, 20, 492, 335),      # peony phoenix fan + handle
        (165, 118, 305, 293),     # cinnabar bead strand on brocade
        (85, 745, 205, 895),      # embroidered slipper beneath red-lined hem
    ],
    "look-02": [
        None,
        (900, 350, 1030, 512),    # amber prayer beads + tassel
        (155, 30, 275, 180),      # onyx sunglasses / face
        (150, 690, 310, 890),     # black leather footwear
    ],
    "look-03": [
        None,
        (80, 480, 200, 630),      # vermilion lantern bag
        (278, 286, 336, 358.5),   # black opera glove / hand at the hip
        (130, 8, 242, 148),       # cinnabar hairpin set
    ],
    "look-04": [
        None,
        (185, 105, 295, 242.5),   # peacock silk cravat
        (262, 150, 342, 250),     # jade cloud brooch on lapel
        (95, 245, 213, 392.5),    # cognac leather satchel
    ],
}


def make_thumbnail_from_rgba(im: Image.Image) -> Image.Image:
    canvas = Image.new("RGB", (160, 200), (255, 255, 255))
    fitted = ImageOps.contain(im, (160, 198), method=Image.Resampling.LANCZOS)
    canvas.paste(fitted, ((160 - fitted.width) // 2, (200 - fitted.height) // 2), fitted)
    return canvas


def main() -> None:
    REVIEW.mkdir(exist_ok=True)
    sheet = Image.new("RGB", (16 * 86 + 16, 4 * 112 + 16), (238, 235, 230))
    for index in range(1, 5):
        look_id = f"look-{index:02}"
        original = Image.open(SRC / f"{look_id}.png").convert("RGB")
        rgb = np.asarray(original)
        comps = components(rgb)
        # Left→right on every sheet is FRONT, BACK, SIDE.
        names = ["front", "back", "side"]
        normalized: dict[str, Image.Image] = {}
        widths: dict[str, int] = {}
        for name, (xmin, count, ys, xs) in zip(names, comps):
            fig = rgba_figure(rgb, ys, xs)
            scale = TARGET_H / fig.height
            new_w = round(fig.width * scale)
            fig = fig.resize((new_w, TARGET_H), Image.Resampling.LANCZOS)
            canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
            canvas.alpha_composite(fig, ((CW - new_w) // 2, BASELINE - TARGET_H))
            normalized[name] = canvas
            widths[name] = new_w
            save_webp(canvas, LOOKS / look_id / f"{name}.webp", 92)
        alt = ImageOps.mirror(normalized["side"])
        save_webp(alt, LOOKS / look_id / "side-alt.webp", 92)
        save_webp(original, LOOKS / look_id / "poster.webp", 87)
        print(look_id, "widths order[front, side, back, side-alt] =", [widths["front"], widths["side"], widths["back"], widths["side"]], "components original widths", [c[0] for c in comps])

        for piece_idx, box in enumerate(DETAIL_BOXES[look_id], start=1):
            target = PRODUCTS / look_id / f"piece-{piece_idx:02}.webp"
            if piece_idx == 1:
                thumb = make_thumbnail_from_rgba(normalized["front"])
            else:
                assert box is not None
                crop = original.crop(tuple(round(v) for v in box))
                if crop.size != (160, 200):
                    crop = crop.resize((160, 200), Image.Resampling.LANCZOS)
                thumb = crop.convert("RGB")
            save_webp(thumb, target, 89)
            preview_path = REVIEW / f"{look_id}-piece-{piece_idx:02}.jpg"
            thumb.save(preview_path, quality=90)
            col = (index - 1) * 4 + (piece_idx - 1)
            x = 8 + col * 86
            y = 8
            sheet.paste(thumb.resize((80, 100), Image.Resampling.LANCZOS), (x, y))
    sheet.save(REVIEW / "product-thumbnails.jpg", quality=90)

    # Poster overview for a quick manual check of the four full sheets.
    posters = Image.new("RGB", (1204, 904), (245, 243, 239))
    for i in range(4):
        poster = Image.open(SRC / f"look-0{i+1}.png").convert("RGB").resize((602, 452), Image.Resampling.LANCZOS)
        posters.paste(poster, ((i % 2) * 602, (i // 2) * 452))
    posters.save(REVIEW / "four-looks.jpg", quality=86)


if __name__ == "__main__":
    main()
