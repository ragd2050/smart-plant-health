
"""Environment-based configuration for the API.

All values can be set in the shell or in backend/.env.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parent.parent


def _float(name: str, default: float) -> float:
    raw = os.getenv(name)

    if raw is None or raw.strip() == "":
        return default

    try:
        return float(raw)
    except ValueError as exc:
        raise RuntimeError(
            f"Environment variable {name} must be a number, "
            f"got {raw!r}"
        ) from exc


def _int(name: str, default: int) -> int:
    raw = os.getenv(name)

    if raw is None or raw.strip() == "":
        return default

    try:
        return int(raw)
    except ValueError as exc:
        raise RuntimeError(
            f"Environment variable {name} must be an integer, "
            f"got {raw!r}"
        ) from exc


@dataclass(frozen=True)
class Settings:
    model_path: Path
    threshold: float
    max_upload_mb: float
    min_side_px: int
    max_pixels: int
    cors_origins: tuple[str, ...]


def load_settings() -> Settings:

    # Model configuration
    model_path = Path(
        os.getenv(
            "MODEL_PATH",
            "models/basil_health_model_finetuned.keras"
        )
    ).expanduser()

    if not model_path.is_absolute():
        model_path = BACKEND_DIR / model_path

    # Classification threshold
    threshold = _float(
        "CLASSIFICATION_THRESHOLD",
        0.5
    )

    if not 0.0 < threshold < 1.0:
        raise RuntimeError(
            "CLASSIFICATION_THRESHOLD must be between 0 and 1."
        )

    # Upload configuration
    max_upload_mb = _float(
        "MAX_UPLOAD_MB",
        10.0
    )

    min_side_px = _int(
        "MIN_SIDE_PX",
        64
    )

    max_pixels = _int(
        "MAX_PIXELS",
        50_000_000
    )

    if max_upload_mb <= 0:
        raise RuntimeError(
            "MAX_UPLOAD_MB must be greater than 0."
        )

    if min_side_px <= 0:
        raise RuntimeError(
            "MIN_SIDE_PX must be greater than 0."
        )

    if max_pixels <= 0:
        raise RuntimeError(
            "MAX_PIXELS must be greater than 0."
        )

    # CORS configuration
    origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000"
    )

    cors_origins = tuple(
        origin.strip()
        for origin in origins.split(",")
        if origin.strip()
    )

    return Settings(
        model_path=model_path,
        threshold=threshold,
        max_upload_mb=max_upload_mb,
        min_side_px=min_side_px,
        max_pixels=max_pixels,
        cors_origins=cors_origins,
    )
