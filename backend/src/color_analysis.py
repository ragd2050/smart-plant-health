
"""
Computer Vision Method 2 — Leaf Color Analysis (traditional CV, OpenCV + HSV)

Pipeline:
    1. Decode uploaded image bytes (JPG / PNG).
    2. Resize image for faster processing.
    3. Apply Gaussian blur and convert BGR to HSV.
    4. Create Green / Yellow / Brown color masks.
    5. Detect candidate leaf regions.
    6. Clean regions using morphological operations.
    7. Detect contours and remove large background holes.
    8. Count color pixels inside detected leaf regions.
    9. Check analysis reliability.
   10. Return visualizations and color percentages.

Color analysis is a visual indicator only.
It does not diagnose plant diseases.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import cv2
import numpy as np


# ============================================================
# 1. HSV COLOR THRESHOLDS
# ============================================================

# OpenCV HSV ranges:
# H: 0-179
# S: 0-255
# V: 0-255

HSV_THRESHOLDS: dict[
    str,
    list[tuple[tuple[int, int, int], tuple[int, int, int]]]
] = {
    "Green": [
        ((36, 40, 30), (86, 255, 255))
    ],

    "Yellow": [
        ((20, 50, 90), (35, 255, 255))
    ],

    "Brown": [
        ((5, 50, 20), (19, 255, 200)),
        ((20, 50, 20), (35, 255, 89)),
    ],
}

COLOR_ORDER = ("Green", "Yellow", "Brown")


# ============================================================
# 2. SEGMENTATION DISPLAY COLORS
# ============================================================

SEGMENT_RGB = {
    "Green": (62, 142, 65),
    "Yellow": (224, 181, 58),
    "Brown": (122, 78, 45),
    "Other": (178, 186, 178),
    "Background": (250, 251, 247),
}


# ============================================================
# 3. REGION DETECTION PARAMETERS
# ============================================================

PROCESS_MAX_SIDE = 768

MIN_CONTOUR_FRAC = 0.005
MIN_REL_TO_LARGEST = 0.08

MAX_CONTOURS = 20

HOLE_REL_PARENT = 0.15
HOLE_ABS_FRAC = 0.01


# ============================================================
# 4. RELIABILITY PARAMETERS
# ============================================================

UNRELIABLE_MIN_LEAF_FRAC = 0.02

WARN_MAX_LEAF_FRAC = 0.92

WARN_OTHER_FRAC = 0.35

UNRELIABLE_OTHER_FRAC = 0.60

WARN_MANY_CONTOURS = 8

WARN_BROWN_BORDER_FRAC = 0.35


# ============================================================
# 5. CUSTOM EXCEPTION
# ============================================================

class InvalidImageError(ValueError):
    """Raised when uploaded bytes cannot be decoded as an image."""


# ============================================================
# 6. ANALYSIS RESULT
# ============================================================

@dataclass
class ColorAnalysisResult:

    status: str

    messages: list[str] = field(default_factory=list)

    percentages: dict[str, float] = field(default_factory=dict)

    pixel_counts: dict[str, int] = field(default_factory=dict)

    leaf_pixels: int = 0

    leaf_area_frac: float = 0.0

    n_regions: int = 0

    processed_size: tuple[int, int] = (0, 0)

    # RGB images for visualization

    original_rgb: np.ndarray | None = None

    leaf_region_rgb: np.ndarray | None = None

    segmentation_rgb: np.ndarray | None = None

    @property
    def reliable(self) -> bool:
        return self.status != "unreliable"


# ============================================================
# 7. IMAGE DECODING
# ============================================================

def decode_image(
    image_bytes: bytes
) -> tuple[np.ndarray, np.ndarray | None]:

    """
    Decode uploaded image bytes.

    Returns:
        BGR image
        Optional alpha-derived foreground mask.
    """

    buf = np.frombuffer(
        image_bytes,
        dtype=np.uint8
    )

    img = cv2.imdecode(
        buf,
        cv2.IMREAD_UNCHANGED
    )

    if img is None:

        raise InvalidImageError(
            "The file could not be decoded as an image."
        )

    if img.dtype != np.uint8:

        img = cv2.convertScaleAbs(
            img,
            alpha=255.0 / max(1, int(img.max()))
        )

    alpha_mask = None

    if img.ndim == 2:

        img = cv2.cvtColor(
            img,
            cv2.COLOR_GRAY2BGR
        )

    elif img.shape[2] == 4:

        alpha = img[:, :, 3]

        if alpha.min() < 255:

            alpha_mask = (
                (alpha >= 128).astype(np.uint8) * 255
            )

        img = cv2.cvtColor(
            img,
            cv2.COLOR_BGRA2BGR
        )

    return img, alpha_mask


# ============================================================
# 8. IMAGE RESIZING
# ============================================================

def resize_for_processing(
    img: np.ndarray,
    mask: np.ndarray | None = None
):

    h, w = img.shape[:2]

    scale = PROCESS_MAX_SIDE / max(h, w)

    if scale >= 1.0:

        return img, mask

    size = (
        max(1, round(w * scale)),
        max(1, round(h * scale))
    )

    img = cv2.resize(
        img,
        size,
        interpolation=cv2.INTER_AREA
    )

    if mask is not None:

        mask = cv2.resize(
            mask,
            size,
            interpolation=cv2.INTER_NEAREST
        )

    return img, mask


# ============================================================
# 9. HSV COLOR SEGMENTATION
# ============================================================

def color_masks(
    hsv: np.ndarray
) -> dict[str, np.ndarray]:

    """
    Generate mutually exclusive masks.

    Priority:
        Green > Yellow > Brown

    Each pixel belongs to only one color class.
    """

    masks: dict[str, np.ndarray] = {}

    taken = np.zeros(
        hsv.shape[:2],
        dtype=bool
    )

    for name in COLOR_ORDER:

        m = np.zeros(
            hsv.shape[:2],
            dtype=np.uint8
        )

        for lower, upper in HSV_THRESHOLDS[name]:

            m |= cv2.inRange(
                hsv,
                np.array(lower, np.uint8),
                np.array(upper, np.uint8)
            )

        mb = (m > 0) & ~taken

        masks[name] = mb

        taken |= mb

    return masks


# ============================================================
# 10. LEAF REGION DETECTION
# ============================================================

def detect_leaf_region(
    candidate: np.ndarray,
) -> tuple[np.ndarray, list[np.ndarray]]:

    """
    Detect leaf regions using contours.

    Returns:
        Leaf mask (uint8 0/255)
        Detected contours
    """

    h, w = candidate.shape[:2]

    img_area = float(h * w)

    k_open = cv2.getStructuringElement(
        cv2.MORPH_ELLIPSE,
        (5, 5)
    )

    k_close = cv2.getStructuringElement(
        cv2.MORPH_ELLIPSE,
        (9, 9)
    )

    clean = cv2.morphologyEx(
        candidate,
        cv2.MORPH_OPEN,
        k_open
    )

    clean = cv2.morphologyEx(
        clean,
        cv2.MORPH_CLOSE,
        k_close,
        iterations=2
    )

    contours, hierarchy = cv2.findContours(
        clean,
        cv2.RETR_CCOMP,
        cv2.CHAIN_APPROX_SIMPLE
    )

    leaf_mask = np.zeros(
        (h, w),
        dtype=np.uint8
    )

    if not contours or hierarchy is None:

        return leaf_mask, []

    hierarchy = hierarchy[0]

    outer_idx = [
        i for i in range(len(contours))
        if hierarchy[i][3] == -1
    ]

    areas = {
        i: cv2.contourArea(contours[i])
        for i in outer_idx
    }

    if not areas:

        return leaf_mask, []

    largest = max(areas.values())

    keep = [
        i
        for i in sorted(
            outer_idx,
            key=lambda i: areas[i],
            reverse=True
        )
        if areas[i] >= MIN_CONTOUR_FRAC * img_area
        and areas[i] >= MIN_REL_TO_LARGEST * largest
    ][:MAX_CONTOURS]

    kept_contours = []

    for i in keep:

        cv2.drawContours(
            leaf_mask,
            contours,
            i,
            255,
            thickness=cv2.FILLED
        )

        kept_contours.append(contours[i])

        # Remove large holes showing the background.

        child = hierarchy[i][2]

        while child != -1:

            hole_area = cv2.contourArea(
                contours[child]
            )

            if (
                hole_area >= HOLE_REL_PARENT * areas[i]
                or hole_area >= HOLE_ABS_FRAC * img_area
            ):

                cv2.drawContours(
                    leaf_mask,
                    contours,
                    child,
                    0,
                    thickness=cv2.FILLED
                )

            child = hierarchy[child][0]

    return leaf_mask, kept_contours


# ============================================================
# 11. VISUALIZATION HELPERS
# ============================================================

def _outline_thickness(shape) -> int:

    return max(
        2,
        round(max(shape[:2]) / 300)
    )


def render_leaf_region(
    bgr: np.ndarray,
    leaf_mask: np.ndarray,
    contours
) -> np.ndarray:

    rgb = cv2.cvtColor(
        bgr,
        cv2.COLOR_BGR2RGB
    )

    faded = (
        0.25 * rgb
        + 0.75 * np.array(SEGMENT_RGB["Background"])
    ).astype(np.uint8)

    inside = leaf_mask > 0

    out = np.where(
        inside[..., None],
        rgb,
        faded
    ).astype(np.uint8)

    cv2.drawContours(
        out,
        contours,
        -1,
        (201, 164, 92),
        _outline_thickness(out.shape)
    )

    return out


def render_segmentation(
    masks: dict[str, np.ndarray],
    leaf_mask: np.ndarray,
    contours
) -> np.ndarray:

    h, w = leaf_mask.shape

    out = np.empty(
        (h, w, 3),
        dtype=np.uint8
    )

    out[:] = SEGMENT_RGB["Background"]

    inside = leaf_mask > 0

    out[inside] = SEGMENT_RGB["Other"]

    for name in COLOR_ORDER:

        out[masks[name] & inside] = SEGMENT_RGB[name]

    cv2.drawContours(
        out,
        contours,
        -1,
        (32, 40, 32),
        max(1, _outline_thickness(out.shape) - 1)
    )

    return out


# ============================================================
# 12. MAIN COLOR ANALYSIS FUNCTION
# ============================================================

def analyze_leaf_colors(
    image_bytes: bytes
) -> ColorAnalysisResult:

    """
    Run the complete HSV color analysis.

    Input:
        Uploaded image bytes.

    Output:
        ColorAnalysisResult containing:

        - Color percentages
        - Pixel counts
        - Leaf region
        - Segmentation image
        - Reliability status
        - Analysis messages
    """

    # --------------------------------------------------------
    # Step 1: Decode image
    # --------------------------------------------------------

    bgr, alpha_mask = decode_image(image_bytes)

    # --------------------------------------------------------
    # Step 2: Resize image
    # --------------------------------------------------------

    bgr, alpha_mask = resize_for_processing(
        bgr,
        alpha_mask
    )

    h, w = bgr.shape[:2]

    img_area = h * w

    # --------------------------------------------------------
    # Step 3: Gaussian blur and HSV conversion
    # --------------------------------------------------------

    blurred = cv2.GaussianBlur(
        bgr,
        (5, 5),
        0
    )

    hsv = cv2.cvtColor(
        blurred,
        cv2.COLOR_BGR2HSV
    )

    # --------------------------------------------------------
    # Step 4: Generate color masks
    # --------------------------------------------------------

    masks = color_masks(hsv)

    # --------------------------------------------------------
    # Step 5: Create candidate leaf mask
    # --------------------------------------------------------

    candidate = (
        masks["Green"]
        | masks["Yellow"]
        | masks["Brown"]
    ).astype(np.uint8) * 255

    if alpha_mask is not None:

        candidate = cv2.bitwise_and(
            candidate,
            alpha_mask
        )

    # --------------------------------------------------------
    # Step 6: Detect leaf regions
    # --------------------------------------------------------

    leaf_mask, contours = detect_leaf_region(
        candidate
    )

    if alpha_mask is not None:

        leaf_mask = cv2.bitwise_and(
            leaf_mask,
            alpha_mask
        )

    # --------------------------------------------------------
    # Step 7: Initialize result
    # --------------------------------------------------------

    result = ColorAnalysisResult(
        status="ok",
        processed_size=(w, h),
        original_rgb=cv2.cvtColor(
            bgr,
            cv2.COLOR_BGR2RGB
        ),
        n_regions=len(contours),
    )

    result.leaf_region_rgb = render_leaf_region(
        bgr,
        leaf_mask,
        contours
    )

    result.segmentation_rgb = render_segmentation(
        masks,
        leaf_mask,
        contours
    )

    # --------------------------------------------------------
    # Step 8: Calculate leaf region
    # --------------------------------------------------------

    inside = leaf_mask > 0

    leaf_px = int(inside.sum())

    result.leaf_pixels = leaf_px

    result.leaf_area_frac = leaf_px / img_area

    # --------------------------------------------------------
    # Step 9: Check if a usable leaf region exists
    # --------------------------------------------------------

    if leaf_px == 0:

        result.status = "unreliable"

        result.messages.append(
            "No leaf region was detected. The image may not contain a basil leaf, "
            "or its colours fall outside the green/yellow/brown ranges."
        )

        return result

    if result.leaf_area_frac < UNRELIABLE_MIN_LEAF_FRAC:

        result.status = "unreliable"

        result.messages.append(
            f"The detected leaf region covers only "
            f"{result.leaf_area_frac:.1%} of the image — "
            "too small for a trustworthy colour breakdown. "
            "Try a closer photo."
        )

        return result

    # --------------------------------------------------------
    # Step 10: Count color pixels inside leaf region
    # --------------------------------------------------------

    counts = {
        name: int(
            (masks[name] & inside).sum()
        )
        for name in COLOR_ORDER
    }

    counts["Other"] = leaf_px - sum(
        counts.values()
    )

    result.pixel_counts = counts

    result.percentages = {
        k: 100.0 * v / leaf_px
        for k, v in counts.items()
    }

    # --------------------------------------------------------
    # Step 11: Reliability checks
    # --------------------------------------------------------

    other_frac = counts["Other"] / leaf_px

    if other_frac >= UNRELIABLE_OTHER_FRAC:

        result.status = "unreliable"

        # Withhold unreliable numerical results
        result.percentages.clear()
        result.pixel_counts.clear()

        result.messages.append(
            f"{other_frac:.0%} of the detected region matches none of the colour ranges, "
            "so the percentages would not be meaningful (unusual lighting, heavy "
            "shadow, or a non-leaf object)."
        )

        return result

    # --------------------------------------------------------
    # Step 12: Generate warnings
    # --------------------------------------------------------

    warnings = []

    if other_frac >= WARN_OTHER_FRAC:

        warnings.append(
            f"{other_frac:.0%} of the leaf region is outside all three colour ranges "
            "(shadows, highlights, white spots or dark lesions)."
        )

    if result.leaf_area_frac >= WARN_MAX_LEAF_FRAC:

        warnings.append(
            "The detected region fills almost the entire image. That is fine for a "
            "close-up of a leaf, but if the background is green or brown it may "
            "have been counted as leaf."
        )

    if result.n_regions >= WARN_MANY_CONTOURS:

        warnings.append(
            f"{result.n_regions} separate regions were detected — the scene may be "
            "complex (many leaves or a cluttered background)."
        )

    # --------------------------------------------------------
    # Step 13: Check brown pixels near image borders
    # --------------------------------------------------------

    brown_total = counts["Brown"]

    if (
        brown_total > 0
        and result.percentages["Brown"] >= 10
    ):

        band = max(
            2,
            round(0.04 * min(h, w))
        )

        border = np.zeros(
            (h, w),
            dtype=bool
        )

        border[:band, :] = True
        border[-band:, :] = True
        border[:, :band] = True
        border[:, -band:] = True

        # Check whether brown pixels are concentrated
        # around the image borders.

        brown_border = int(
            (masks["Brown"] & inside & border).sum()
        )
        if (
    brown_border / brown_total
    >= WARN_BROWN_BORDER_FRAC
):

            warnings.append(
                "Much of the brown area touches the image edges; it may be soil, a "
                "pot or a table rather than leaf tissue."
            )

    # --------------------------------------------------------
    # Step 14: Final result status
    # --------------------------------------------------------

    if warnings:

        result.status = "warning"

        result.messages.extend(warnings)

    return result
