"""
Verify that both computer-vision components work correctly on YOUR project.

    python verify_setup.py

Checks:
  1. The trained model loads and has the expected input/output shape.
  2. PREPROCESSING PARITY: the app's preprocessing produces the same tensor as
     tf.keras.utils.image_dataset_from_directory (used in train_model.py) and
     the same prediction.
  3. Re-evaluates the model on dataset/cleaned/test through the app's own
     inference path and prints accuracy + confusion matrix, so you can compare
     them with results/classification_report.txt.
  4. Runs the OpenCV colour analysis on a few test images.

Nothing is modified or retrained.
"""

from __future__ import annotations

import os
import sys

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

from pathlib import Path

import numpy as np
import tensorflow as tf

from src import classification as clf
from src import color_analysis as cola

ROOT = Path(__file__).resolve().parent
# Looks in backend/dataset, then the project root; override with TEST_DIR=/path/to/test
_candidates = [ROOT / "dataset" / "cleaned" / "test", ROOT.parent / "dataset" / "cleaned" / "test"]
TEST_DIR = Path(os.environ["TEST_DIR"]) if os.getenv("TEST_DIR") else next(
    (c for c in _candidates if c.is_dir()), _candidates[0])
EXTS = {".jpg", ".jpeg", ".png"}


def ok(msg):   print(f"  [OK]   {msg}")
def fail(msg): print(f"  [FAIL] {msg}")
def info(msg): print(f"  [..]   {msg}")


def main() -> int:
    problems = 0

    print("\n1) Loading model")
    try:
        from app.config import load_settings
        model = clf.load_model(load_settings().model_path)  # honours MODEL_PATH
    except Exception as exc:
        fail(exc)
        return 1
    ok(f"Loaded model: input {model.input_shape}, output {model.output_shape}")

    files = []
    for idx, cls in enumerate(clf.CLASS_NAMES):
        folder = TEST_DIR / cls
        if folder.is_dir():
            files += [(p, idx) for p in sorted(folder.iterdir()) if p.suffix.lower() in EXTS]
    if not files:
        info(f"No test images found under {TEST_DIR}; skipping checks 2-4.")
        return problems

    print("\n2) Preprocessing parity with image_dataset_from_directory")
    ds = tf.keras.utils.image_dataset_from_directory(
        TEST_DIR, image_size=clf.IMG_SIZE, batch_size=1, label_mode="binary",
        class_names=list(clf.CLASS_NAMES), shuffle=False, verbose=False)
    ds_files = ds.file_paths
    max_px, max_p = 0.0, 0.0
    for (img_ds, _), path in zip(ds.take(5), ds_files[:5]):
        mine = clf.preprocess_image_bytes(Path(path).read_bytes())
        max_px = max(max_px, float(tf.reduce_max(tf.abs(mine - img_ds))))
        p_ds = float(model(img_ds, training=False)[0, 0])
        p_mine = float(model(mine, training=False)[0, 0])
        max_p = max(max_p, abs(p_ds - p_mine))
    if max_px < 1e-3 and max_p < 1e-5:
        ok(f"Identical input tensors (max pixel diff {max_px:.2e}) and predictions (max diff {max_p:.2e})")
    else:
        fail(f"Mismatch: max pixel diff {max_px:.4f}, max prediction diff {max_p:.6f}")
        problems += 1

    print(f"\n3) Re-evaluating {len(files)} test images through the app's inference path")
    cm = np.zeros((2, 2), dtype=int)
    for path, y in files:
        r = clf.predict(model, path.read_bytes())
        cm[y, clf.CLASS_NAMES.index(r.label)] += 1
    acc = np.trace(cm) / cm.sum()
    print(f"         Pred Healthy  Pred Unhealthy")
    print(f"Healthy    {cm[0,0]:>6}        {cm[0,1]:>6}")
    print(f"Unhealthy  {cm[1,0]:>6}        {cm[1,1]:>6}")
    ok(f"Accuracy {acc:.1%}  |  Healthy recall {cm[0,0]/max(1,cm[0].sum()):.1%}  |  "
       f"Unhealthy recall {cm[1,1]/max(1,cm[1].sum()):.1%}")
    info("Compare with results/classification_report.txt (expected 80% / 100% / 70%).")

    print("\n4) Colour analysis on sample test images")
    for path, _ in files[:: max(1, len(files) // 6)][:6]:
        r = cola.analyze_leaf_colors(path.read_bytes())
        if r.reliable:
            pct = ", ".join(f"{k} {v:.1f}%" for k, v in r.percentages.items())
            ok(f"{path.parent.name}/{path.name}: {r.status} | leaf {r.leaf_area_frac:.0%} of image | {pct}")
        else:
            info(f"{path.parent.name}/{path.name}: unreliable — {r.messages[0]}")

    print("\nDone." if problems == 0 else f"\n{problems} problem(s) found.")
    return problems


if __name__ == "__main__":
    sys.exit(main())
