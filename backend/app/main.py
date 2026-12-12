
"""
Smart Plant Health Inspection — FastAPI backend.

Wraps the existing computer-vision modules:
    src/classification.py  — MobileNetV2 classification
    src/color_analysis.py  — OpenCV HSV leaf color analysis

Endpoints:
    GET  /api/health
    GET  /api/meta
    POST /api/analyze
    POST /api/analyze/stream

Run:
    uvicorn app.main:app --reload --env-file .env
"""

from __future__ import annotations

import json
import logging
import os
import threading
import time
import uuid

from contextlib import asynccontextmanager
from typing import Any, Iterator

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

from fastapi import FastAPI, File, Request, UploadFile  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import JSONResponse, StreamingResponse  # noqa: E402

from src import classification as clf  # noqa: E402
from src import color_analysis as cola  # noqa: E402

from .config import Settings, load_settings  # noqa: E402

from .imaging import (
    ImageInfo,
    UploadRejected,
    rgb_to_data_uri,
    validate_upload,
)  # noqa: E402


# ============================================================
# LOGGING
# ============================================================

log = logging.getLogger("plant-api")

logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)s %(name)s: %(message)s",
)


# ============================================================
# MODEL REGISTRY
# ============================================================

class ModelRegistry:

    """
    Loads the trained model once during application startup.

    The same model instance is reused for all requests.
    """

    def __init__(self, settings: Settings):

        self.settings = settings

        self.model = None
        self.error: str | None = None
        self.load_seconds: float | None = None

        self._lock = threading.Lock()

    def load(self) -> None:

        start = time.perf_counter()

        try:

            # Load the existing fine-tuned model.
            model = clf.load_model(
                self.settings.model_path
            )

            # Warm up the model before accepting requests.
            import tensorflow as tf

            dummy_input = tf.zeros(
                (1, *clf.IMG_SIZE, 3)
            )

            model(
                dummy_input,
                training=False
            )

            # Mark the model ready only after successful warm-up.
            self.model = model

            self.load_seconds = (
                time.perf_counter() - start
            )

            self.error = None

            log.info(
                "Model loaded successfully from %s in %.2fs",
                self.settings.model_path,
                self.load_seconds,
            )

        except clf.ModelNotFoundError:

            self.model = None

            self.error = (
                f"Trained model not found at "
                f"'{self.settings.model_path}'. "
                f"Copy {self.settings.model_path.name} "
                f"into the models folder or update MODEL_PATH."
            )

            log.error(self.error)

        except Exception as exc:

            self.model = None

            self.error = (
                f"The trained model could not be loaded "
                f"({type(exc).__name__}: {exc})."
            )

            log.exception("Model loading failed")

    @property
    def ready(self) -> bool:

        return self.model is not None

    def predict(
        self,
        image_bytes: bytes
    ) -> clf.ClassificationResult:

        if not self.ready:
            raise RuntimeError(
                "The classification model is not available."
            )

        # Protect model inference from concurrent requests.
        with self._lock:

            return clf.predict(
                self.model,
                image_bytes,
                self.settings.threshold
            )


# ============================================================
# APPLICATION LIFESPAN
# ============================================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    settings = load_settings()

    registry = ModelRegistry(settings)

    # Load and warm up the model once.
    registry.load()

    app.state.settings = settings
    app.state.registry = registry

    log.info("Smart Plant API started.")

    yield

    log.info("Smart Plant API shutting down.")


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="Smart Plant Health Inspection API",
    version="2.0.0",
    lifespan=lifespan,
)


# ============================================================
# CORS CONFIGURATION
# ============================================================

_cors = load_settings().cors_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(_cors),
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# ============================================================
# ERROR RESPONSE
# ============================================================

def _error(
    status: int,
    code: str,
    message: str
) -> JSONResponse:

    return JSONResponse(
        status_code=status,
        content={
            "error": {
                "code": code,
                "message": message,
            }
        },
    )


# ============================================================
# INFORMATION ENDPOINTS
# ============================================================

@app.get("/api/health")
def health(request: Request) -> dict[str, Any]:

    registry: ModelRegistry = request.app.state.registry

    return {
        "status": "ok" if registry.ready else "degraded",

        "model": {
            "loaded": registry.ready,

            "file": registry.settings.model_path.name,

            "error": registry.error,

            "load_seconds": (
                round(registry.load_seconds, 2)
                if registry.load_seconds is not None
                else None
            ),
        },
    }


@app.get("/api/meta")
def meta(request: Request) -> dict[str, Any]:

    settings: Settings = request.app.state.settings

    return {

        "classes": list(clf.CLASS_NAMES),

        "threshold": settings.threshold,

        "input_size": list(clf.IMG_SIZE),

        "hsv_thresholds": cola.HSV_THRESHOLDS,

        "limits": {

            "max_upload_mb": settings.max_upload_mb,

            "min_side_px": settings.min_side_px,

            "max_pixels": settings.max_pixels,

            "formats": [
                "jpg",
                "jpeg",
                "png",
            ],
        },
    }


# ============================================================
# PROCESSING STAGE EVENTS
# ============================================================

def _stage(
    stage: str,
    status: str,
    **extra
) -> dict[str, Any]:

    return {
        "type": "stage",
        "stage": stage,
        "status": status,
        **extra,
    }


# ============================================================
# MAIN ANALYSIS PIPELINE
# ============================================================

def run_pipeline(
    reg: ModelRegistry,
    data: bytes,
    info: ImageInfo
) -> Iterator[dict[str, Any]]:

    """
    Execute the complete plant image analysis pipeline.

    Processing stages:

        1. Preparing image
        2. Health classification
        3. Leaf color analysis
        4. Preparing visualization
        5. Returning final results

    No predictions or analysis values are simulated.
    """

    timings: dict[str, float] = {}

    # --------------------------------------------------------
    # 1. IMAGE PREPARATION
    # --------------------------------------------------------

    yield _stage(
        "preparing",
        "active"
    )

    t = time.perf_counter()

    preparation_error: str | None = None

    try:

        # Validate TensorFlow image preprocessing.
        # The classifier uses the original preprocessing pipeline.
        clf.preprocess_image_bytes(data)

    except Exception as exc:

        log.exception("Image preprocessing failed")

        preparation_error = (
            f"Image preprocessing failed "
            f"({type(exc).__name__})."
        )

        yield _stage(
            "preparing",
            "failed"
        )

    else:

        yield _stage(
            "preparing",
            "done"
        )

    timings["preparing_ms"] = (
        time.perf_counter() - t
    ) * 1000


    # --------------------------------------------------------
    # 2. DEEP LEARNING CLASSIFICATION
    # --------------------------------------------------------

    classification: dict[str, Any]

    if not reg.ready:

        classification = {

            "available": False,

            "error_code": "model_unavailable",

            "error": reg.error,
        }

        yield _stage(
            "classifying",
            "skipped",
            reason=reg.error
        )

    elif preparation_error is not None:

        classification = {

            "available": False,

            "error_code": "preprocessing_failed",

            "error": preparation_error,
        }

        yield _stage(
            "classifying",
            "skipped",
            reason=preparation_error
        )

    else:

        yield _stage(
            "classifying",
            "active"
        )

        t = time.perf_counter()

        try:

            # Run the actual trained MobileNetV2 model.
            result = reg.predict(data)

            classification = {

                "available": True,

                "label": result.label,

                "p_unhealthy": round(
                    result.p_unhealthy,
                    6
                ),

                "confidence": round(
                    result.confidence,
                    6
                ),

                "threshold": result.threshold,
            }

            yield _stage(
                "classifying",
                "done"
            )

        except Exception as exc:

            log.exception(
                "Classification inference failed"
            )

            classification = {

                "available": False,

                "error_code": "inference_failed",

                "error": (
                    f"The model could not process "
                    f"this image ({type(exc).__name__})."
                ),
            }

            yield _stage(
                "classifying",
                "failed"
            )

        timings["classification_ms"] = (
            time.perf_counter() - t
        ) * 1000


    # --------------------------------------------------------
    # 3. OPENCV LEAF COLOR ANALYSIS
    # --------------------------------------------------------

    yield _stage(
        "colors",
        "active"
    )

    t = time.perf_counter()

    col = None

    col_error: str | None = None

    try:

        # Run the original OpenCV HSV pipeline.
        col = cola.analyze_leaf_colors(data)

        yield _stage(
            "colors",
            "done"
        )

    except Exception as exc:

        log.exception(
            "Leaf color analysis failed"
        )

        col_error = (
            f"Color analysis could not process "
            f"this image ({type(exc).__name__})."
        )

        yield _stage(
            "colors",
            "failed"
        )

    timings["color_analysis_ms"] = (
        time.perf_counter() - t
    ) * 1000


    # --------------------------------------------------------
    # 4. VISUALIZATION PREPARATION
    # --------------------------------------------------------

    yield _stage(
        "visualizing",
        "active"
    )

    t = time.perf_counter()

    if col is not None:

        try:

            color_analysis = {

                "available": True,

                "status": col.status,

                "reliable": col.reliable,

                "messages": col.messages,

                "percentages": (
                    {
                        key: round(value, 3)
                        for key, value in col.percentages.items()
                    }
                    if col.reliable
                    else None
                ),

                "pixel_counts": (
                    col.pixel_counts
                    if col.reliable
                    else None
                ),

                "leaf_pixels": col.leaf_pixels,

                "leaf_area_fraction": round(
                    col.leaf_area_frac,
                    5
                ),

                "regions": col.n_regions,

                "processed_size": {

                    "width": col.processed_size[0],

                    "height": col.processed_size[1],
                },

                "images": {

                    "original": rgb_to_data_uri(
                        col.original_rgb,
                        "jpeg"
                    ),

                    "leaf_region": rgb_to_data_uri(
                        col.leaf_region_rgb,
                        "jpeg"
                    ),

                    "segmentation": rgb_to_data_uri(
                        col.segmentation_rgb,
                        "png"
                    ),
                },
            }

        except Exception as exc:

            log.exception(
                "Visualization preparation failed"
            )

            color_analysis = {

                "available": False,

                "error": (
                    f"Visualization could not be prepared "
                    f"({type(exc).__name__})."
                ),
            }

    else:

        color_analysis = {

            "available": False,

            "error": col_error,
        }

    timings["visualization_ms"] = (
        time.perf_counter() - t
    ) * 1000

    yield _stage(
        "visualizing",
        "done"
    )


    # --------------------------------------------------------
    # 5. FINAL RESULT
    # --------------------------------------------------------

    yield {

        "type": "result",

        "data": {

            "id": uuid.uuid4().hex[:12],

            "image": {

                "filename": info.filename,

                "format": info.format,

                "width": info.width,

                "height": info.height,

                "size_bytes": info.size_bytes,
            },

            "classification": classification,

            "color_analysis": color_analysis,

            "hsv_thresholds": cola.HSV_THRESHOLDS,

            "timings_ms": {

                key: round(value, 1)

                for key, value in timings.items()
            },
        },
    }


# ============================================================
# IMAGE UPLOAD VALIDATION
# ============================================================

async def _read_and_validate(
    request: Request,
    file: UploadFile
) -> tuple[bytes, ImageInfo]:

    settings: Settings = request.app.state.settings

    max_bytes = int(
        settings.max_upload_mb * 1024 * 1024
    )

    # Read only the allowed size plus one byte.
    data = await file.read(
        max_bytes + 1
    )

    info = validate_upload(

        file.filename,

        file.content_type,

        data,

        max_bytes=max_bytes,

        min_side=settings.min_side_px,

        max_pixels=settings.max_pixels,
    )

    return data, info


# ============================================================
# STANDARD ANALYSIS ENDPOINT
# ============================================================

@app.post("/api/analyze")
async def analyze(
    request: Request,
    file: UploadFile = File(...)
):

    try:

        data, info = await _read_and_validate(
            request,
            file
        )

    except UploadRejected as rej:

        return _error(
            rej.status_code,
            rej.code,
            rej.message
        )

    from starlette.concurrency import run_in_threadpool

    def _run():

        result = None

        for event in run_pipeline(
            request.app.state.registry,
            data,
            info
        ):

            if event["type"] == "result":

                result = event["data"]

        if result is None:

            raise RuntimeError(
                "Analysis pipeline did not produce a result."
            )

        return result

    try:

        return await run_in_threadpool(
            _run
        )

    except Exception as exc:

        log.exception(
            "Analysis request failed"
        )

        return _error(
            500,
            "analysis_failed",
            (
                "The image could not be analyzed "
                f"({type(exc).__name__})."
            )
        )


# ============================================================
# STREAMING ANALYSIS ENDPOINT
# ============================================================

@app.post("/api/analyze/stream")
async def analyze_stream(
    request: Request,
    file: UploadFile = File(...)
):

    try:

        data, info = await _read_and_validate(
            request,
            file
        )

    except UploadRejected as rej:

        return _error(
            rej.status_code,
            rej.code,
            rej.message
        )

    def events() -> Iterator[bytes]:

        try:

            for event in run_pipeline(

                request.app.state.registry,

                data,

                info
            ):

                yield (
                    json.dumps(
                        event,
                        ensure_ascii=False
                    ) + "\n"
                ).encode("utf-8")

        except Exception as exc:

            log.exception(
                "Streaming analysis failed"
            )

            error_event = {

                "type": "error",

                "code": "analysis_failed",

                "message": (
                    "The image could not be analyzed "
                    f"({type(exc).__name__})."
                ),
            }

            yield (
                json.dumps(
                    error_event,
                    ensure_ascii=False
                ) + "\n"
            ).encode("utf-8")

    # Synchronous generator processing is handled
    # in a worker thread by Starlette.
    return StreamingResponse(

        events(),

        media_type="application/x-ndjson",

        headers={

            "Cache-Control": "no-store",

            "X-Accel-Buffering": "no",
        },
    )
