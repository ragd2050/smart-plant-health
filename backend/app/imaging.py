
"""Upload validation and safe image encoding for API responses."""

from __future__ import annotations

import base64
import io
import threading
import warnings

from dataclasses import dataclass

import cv2
import numpy as np

from PIL import Image, UnidentifiedImageError


# ============================================================
# CONFIGURATION
# ============================================================

ALLOWED_EXTENSIONS = {
    "jpg",
    "jpeg",
    "png",
}

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/pjpeg",
    "application/octet-stream",
    "",
}

# MPO = multi-picture JPEG used by some phone cameras.
ALLOWED_PIL_FORMATS = {
    "JPEG": "JPEG",
    "MPO": "JPEG",
    "PNG": "PNG",
}

# Pillow uses a global pixel limit.
# This lock prevents concurrent requests from changing it
# while another request is validating an image.
_PIL_VALIDATION_LOCK = threading.Lock()


# ============================================================
# CUSTOM UPLOAD ERROR
# ============================================================

class UploadRejected(Exception):

    """Raised when an uploaded image must be rejected."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
    ):

        super().__init__(message)

        self.status_code = status_code
        self.code = code
        self.message = message


# ============================================================
# IMAGE INFORMATION
# ============================================================

@dataclass(frozen=True)
class ImageInfo:

    filename: str
    format: str
    width: int
    height: int
    size_bytes: int


# ============================================================
# UPLOAD VALIDATION
# ============================================================

def validate_upload(
    filename: str | None,
    content_type: str | None,
    data: bytes,
    *,
    max_bytes: int,
    min_side: int,
    max_pixels: int,
) -> ImageInfo:

    """
    Validate an uploaded JPG, JPEG or PNG image.

    Checks:
        1. File extension.
        2. MIME content type.
        3. Empty file.
        4. Maximum file size.
        5. Actual image format.
        6. Image decoding.
        7. Minimum image dimensions.
        8. Maximum pixel count.

    Returns:
        ImageInfo containing validated image metadata.

    Raises:
        UploadRejected with an appropriate HTTP status code.
    """

    # --------------------------------------------------------
    # 1. VALIDATE CONFIGURATION
    # --------------------------------------------------------

    if max_bytes <= 0 or min_side <= 0 or max_pixels <= 0:

        raise ValueError(
            "Image validation limits must be positive."
        )

    # --------------------------------------------------------
    # 2. NORMALIZE FILE NAME
    # --------------------------------------------------------

    name = (
        (filename or "upload")
        .rsplit("/", 1)[-1]
        .rsplit("\\", 1)[-1][:200]
    )

    ext = (
        name.rsplit(".", 1)[-1].lower()
        if "." in name
        else ""
    )

    if ext not in ALLOWED_EXTENSIONS:

        raise UploadRejected(
            415,
            "unsupported_type",
            "Upload a JPG, JPEG or PNG image.",
        )

    # --------------------------------------------------------
    # 3. VALIDATE MIME TYPE
    # --------------------------------------------------------

    mime = (
        (content_type or "")
        .split(";", 1)[0]
        .strip()
        .lower()
    )

    if mime not in ALLOWED_CONTENT_TYPES:

        raise UploadRejected(
            415,
            "unsupported_type",
            "Upload a JPG, JPEG or PNG image.",
        )

    # --------------------------------------------------------
    # 4. VALIDATE FILE CONTENT
    # --------------------------------------------------------

    if not data:

        raise UploadRejected(
            400,
            "empty_file",
            "The uploaded file is empty.",
        )

    # --------------------------------------------------------
    # 5. VALIDATE FILE SIZE
    # --------------------------------------------------------

    if len(data) > max_bytes:

        raise UploadRejected(
            413,
            "file_too_large",
            (
                f"The image is larger than "
                f"{max_bytes / (1024 * 1024):.0f} MB. "
                "Choose a smaller file."
            ),
        )

    # --------------------------------------------------------
    # 6. VALIDATE ACTUAL IMAGE FORMAT AND DECODE
    # --------------------------------------------------------

    pil_format = ""

    width = 0
    height = 0

    with _PIL_VALIDATION_LOCK:

        previous_limit = Image.MAX_IMAGE_PIXELS

        try:

            # Apply the configured pixel limit.
            Image.MAX_IMAGE_PIXELS = max_pixels

            # Treat Pillow's decompression warning as an error.
            with warnings.catch_warnings():

                warnings.simplefilter(
                    "error",
                    Image.DecompressionBombWarning,
                )

                with Image.open(io.BytesIO(data)) as im:

                    pil_format = im.format or ""

                    width, height = im.size

                    # ------------------------------------------------
                    # 7. CHECK IMAGE FORMAT
                    # ------------------------------------------------

                    if pil_format not in ALLOWED_PIL_FORMATS:

                        raise UploadRejected(
                            415,
                            "unsupported_type",
                            (
                                f"The file contains "
                                f"{pil_format or 'unknown'} data, "
                                "not JPG or PNG."
                            ),
                        )

                    # ------------------------------------------------
                    # 8. CHECK IMAGE DIMENSIONS
                    # ------------------------------------------------

                    if min(width, height) < min_side:

                        raise UploadRejected(
                            400,
                            "image_too_small",
                            (
                                f"The image is {width}×{height} px. "
                                f"Use an image at least "
                                f"{min_side} px on each side."
                            ),
                        )

                    if width * height > max_pixels:

                        raise UploadRejected(
                            413,
                            "image_too_large",
                            (
                                "The image has too many pixels. "
                                "Resize it and try again."
                            ),
                        )

                    # ------------------------------------------------
                    # 9. VERIFY ACTUAL IMAGE DECODING
                    # ------------------------------------------------

                    # Load the image to ensure that its pixel data
                    # can actually be decoded.
                    im.load()

        except (
            Image.DecompressionBombError,
            Image.DecompressionBombWarning,
        ) as exc:

            raise UploadRejected(
                413,
                "image_too_large",
                (
                    "The image has too many pixels. "
                    "Resize it and try again."
                ),
            ) from exc

        except (
            UnidentifiedImageError,
            OSError,
            SyntaxError,
            ValueError,
        ) as exc:

            raise UploadRejected(
                400,
                "invalid_image",
                (
                    "This file is not a readable image. "
                    "It may be corrupted."
                ),
            ) from exc

        finally:

            # Restore Pillow's original global setting.
            Image.MAX_IMAGE_PIXELS = previous_limit

    # --------------------------------------------------------
    # 10. RETURN VALIDATED IMAGE INFORMATION
    # --------------------------------------------------------

    return ImageInfo(

        filename=name,

        format=ALLOWED_PIL_FORMATS[pil_format],

        width=width,

        height=height,

        size_bytes=len(data),
    )


# ============================================================
# RGB IMAGE ENCODING
# ============================================================

def rgb_to_data_uri(
    rgb: np.ndarray,
    fmt: str = "jpeg",
    quality: int = 90,
) -> str:

    """
    Encode an RGB uint8 image as a Base64 data URI.

    Supported formats:
        JPEG
        PNG

    Args:
        rgb: RGB image as a NumPy uint8 array.
        fmt: Output format (jpeg or png).
        quality: JPEG quality from 0 to 100.

    Returns:
        Base64 encoded image data URI.
    """

    # --------------------------------------------------------
    # 1. VALIDATE INPUT ARRAY
    # --------------------------------------------------------

    if not isinstance(rgb, np.ndarray):

        raise TypeError(
            "Image input must be a NumPy array."
        )

    if (
        rgb.ndim != 3
        or rgb.shape[2] != 3
        or rgb.dtype != np.uint8
    ):

        raise ValueError(
            "Expected an RGB uint8 image with shape (height, width, 3)."
        )

    if rgb.shape[0] == 0 or rgb.shape[1] == 0:

        raise ValueError(
            "Cannot encode an empty image."
        )

    # --------------------------------------------------------
    # 2. VALIDATE OUTPUT FORMAT
    # --------------------------------------------------------

    fmt = fmt.strip().lower()

    if fmt not in {"jpeg", "jpg", "png"}:

        raise ValueError(
            "Supported output formats are JPEG and PNG."
        )

    # --------------------------------------------------------
    # 3. VALIDATE JPEG QUALITY
    # --------------------------------------------------------

    if (
        not isinstance(quality, int)
        or not 0 <= quality <= 100
    ):

        raise ValueError(
            "JPEG quality must be between 0 and 100."
        )

    # --------------------------------------------------------
    # 4. CONVERT RGB TO BGR
    # --------------------------------------------------------

    try:

        bgr = cv2.cvtColor(
            rgb,
            cv2.COLOR_RGB2BGR,
        )

        # ----------------------------------------------------
        # 5. ENCODE IMAGE
        # ----------------------------------------------------

        if fmt == "png":

            ok, buf = cv2.imencode(

                ".png",

                bgr,

                [
                    cv2.IMWRITE_PNG_COMPRESSION,
                    6,
                ],
            )

            mime = "image/png"

        else:

            ok, buf = cv2.imencode(

                ".jpg",

                bgr,

                [
                    cv2.IMWRITE_JPEG_QUALITY,
                    quality,
                ],
            )

            mime = "image/jpeg"

    except cv2.error as exc:

        raise RuntimeError(
            "OpenCV could not encode the output image."
        ) from exc

    # --------------------------------------------------------
    # 6. CHECK ENCODING RESULT
    # --------------------------------------------------------

    if not ok or buf is None:

        raise RuntimeError(
            "Could not encode an output image."
        )

    # --------------------------------------------------------
    # 7. CREATE BASE64 DATA URI
    # --------------------------------------------------------

    encoded = base64.b64encode(
        buf.tobytes()
    ).decode("ascii")

    return (
        f"data:{mime};base64,{encoded}"
    )
