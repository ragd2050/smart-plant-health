"""
Create the website's showcase imagery from one of YOUR basil photos, using the
real colour-analysis pipeline (src/color_analysis.py).

    cd backend
    python scripts/prepare_showcase.py path/to/basil_photo.jpg

Writes to ../frontend/public/showcase/:
    hero.jpg               the photo, cropped to 4:5 (1200 x 1500)
    hero-mask.png          raw HSV candidate mask (green | yellow | brown)
    hero-region.jpg        detected leaf region
    hero-segmentation.png  HSV colour segmentation (revealed by the hero lens)
    showcase.json          the measured percentages for this photo

If the trained model is present, its real prediction for the photo is stored too.
The website falls back to an illustration when these files do not exist.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))

from src import color_analysis as cola  # noqa: E402

OUT = BACKEND.parent / "frontend" / "public" / "showcase"
W, H = 1200, 1500


def crop_to_aspect(img: np.ndarray, w: int, h: int) -> np.ndarray:
    ih, iw = img.shape[:2]
    target = w / h
    if iw / ih > target:
        nw = int(ih * target)
        x = (iw - nw) // 2
        img = img[:, x:x + nw]
    else:
        nh = int(iw / target)
        y = (ih - nh) // 2
        img = img[y:y + nh]
    return cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("photo", type=Path, help="A JPG/PNG photo of basil (ideally a healthy, well-lit plant)")
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args()

    raw = args.photo.read_bytes()
    bgr, _ = cola.decode_image(raw)
    hero = crop_to_aspect(bgr, W, H)
    args.out.mkdir(parents=True, exist_ok=True)
    ok, jpg = cv2.imencode(".jpg", hero, [cv2.IMWRITE_JPEG_QUALITY, 88])
    (args.out / "hero.jpg").write_bytes(jpg.tobytes())

    # Real pipeline on the exact cropped image shown on the site
    result = cola.analyze_leaf_colors(jpg.tobytes())

    def up(rgb: np.ndarray, interp=cv2.INTER_NEAREST) -> np.ndarray:
        return cv2.cvtColor(cv2.resize(rgb, (W, H), interpolation=interp), cv2.COLOR_RGB2BGR)

    cv2.imwrite(str(args.out / "hero-segmentation.png"), up(result.segmentation_rgb))
    cv2.imwrite(str(args.out / "hero-region.jpg"), up(result.leaf_region_rgb, cv2.INTER_LINEAR),
                [cv2.IMWRITE_JPEG_QUALITY, 88])

    small, _ = cola.resize_for_processing(hero)
    hsv = cv2.cvtColor(cv2.GaussianBlur(small, (5, 5), 0), cv2.COLOR_BGR2HSV)
    masks = cola.color_masks(hsv)
    cand = ((masks["Green"] | masks["Yellow"] | masks["Brown"]).astype(np.uint8) * 255)
    cv2.imwrite(str(args.out / "hero-mask.png"), cv2.resize(cand, (W, H), interpolation=cv2.INTER_NEAREST))

    info = {
        "source": args.photo.name,
        "status": result.status,
        "percentages": {k: round(v, 1) for k, v in result.percentages.items()} if result.reliable else None,
        "leaf_area_fraction": round(result.leaf_area_frac, 3),
        "regions": result.n_regions,
        "classification": None,
    }
    try:
        from app.config import load_settings
        from src import classification as clf
        model = clf.load_model(load_settings().model_path)  # honours MODEL_PATH
        r = clf.predict(model, jpg.tobytes())
        info["classification"] = {"label": r.label, "confidence": round(r.confidence, 4)}
    except Exception as exc:  # model missing is fine for the showcase
        print(f"(classification skipped: {exc})")

    (args.out / "showcase.json").write_text(json.dumps(info, indent=2))
    print(f"Wrote showcase images to {args.out}")
    print(json.dumps(info, indent=2))
    if not result.reliable:
        print("Warning: colour analysis was unreliable for this photo; pick a clearer one.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
