
"""
Computer Vision Method 1 — Plant Health Classification (Deep Learning)

Runs inference using the Fine-Tuned MobileNetV2 model:
models/basil_health_model_finetuned.keras

The model was produced through transfer learning and fine-tuning.
This module only performs inference and does not retrain the model.

Preprocessing parity with train_model.py and finetune_model.py
---------------------------------------------------------------
Training loaded images with:

    tf.keras.utils.image_dataset_from_directory(
        image_size=(224, 224)
    )

The saved model ALREADY contains the preprocessing pipeline:

    Data Augmentation
        -> Inactive during inference (training=False)

    MobileNetV2 preprocess_input
        -> Scales pixel values from [0, 255] to [-1, 1]

Therefore, inference must receive raw RGB pixel values
in the range [0, 255].

Do NOT divide by 255 or apply preprocess_input again.

Input shape:
    (1, 224, 224, 3)

Model output:
    Sigmoid probability for the Unhealthy class.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import tensorflow as tf


# ==========================================
# 1. MODEL CONFIGURATION
# ==========================================

IMG_SIZE = (224, 224)

CLASS_NAMES = ("Healthy", "Unhealthy")

# Selected operating threshold
DEFAULT_THRESHOLD = 0.5

# Project paths
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Fine-tuned model path
DEFAULT_MODEL_PATH = (
    PROJECT_ROOT
    / "models"
    / "basil_health_model_finetuned.keras"
)


# ==========================================
# 2. CUSTOM EXCEPTIONS
# ==========================================

class ModelNotFoundError(FileNotFoundError):
    """Raised when the fine-tuned model file is missing."""


class InvalidImageError(ValueError):
    """Raised when uploaded image bytes cannot be decoded."""


# ==========================================
# 3. CLASSIFICATION RESULT
# ==========================================

@dataclass(frozen=True)
class ClassificationResult:
    label: str
    p_unhealthy: float
    confidence: float
    threshold: float

    @property
    def p_healthy(self) -> float:
        return 1.0 - self.p_unhealthy


# ==========================================
# 4. LOAD FINE-TUNED MODEL
# ==========================================

def load_model(
    model_path: str | Path = DEFAULT_MODEL_PATH
) -> tf.keras.Model:

    """
    Load the existing fine-tuned Keras model.

    No training or model modification occurs here.
    """

    model_path = Path(model_path)

    if not model_path.is_file():
        raise ModelNotFoundError(
            f"Fine-tuned model not found at '{model_path}'. "
            "Copy basil_health_model_finetuned.keras "
            "into the models/ folder."
        )

    model = tf.keras.models.load_model(
        model_path,
        compile=False
    )

    expected = (
        None,
        IMG_SIZE[0],
        IMG_SIZE[1],
        3
    )

    if tuple(model.input_shape) != expected:
        raise ValueError(
            f"Unexpected model input shape {model.input_shape}; "
            f"expected {expected}."
        )

    return model


# ==========================================
# 5. IMAGE PREPROCESSING
# ==========================================

def preprocess_image_bytes(
    image_bytes: bytes
) -> tf.Tensor:

    """
    Decode and resize uploaded image.

    Returns:
        Float32 tensor of shape:
        (1, 224, 224, 3)

    Pixel values remain in [0, 255].
    """

    try:

        img = tf.io.decode_image(
            image_bytes,
            channels=3,
            expand_animations=False
        )

    except (
        tf.errors.InvalidArgumentError,
        tf.errors.UnknownError
    ) as exc:

        raise InvalidImageError(
            "The file could not be decoded as an image."
        ) from exc

    # Resize exactly like the training pipeline
    img = tf.image.resize(
        img,
        IMG_SIZE,
        method="bilinear"
    )

    img.set_shape(
        (
            IMG_SIZE[0],
            IMG_SIZE[1],
            3
        )
    )

    return tf.expand_dims(
        img,
        axis=0
    )


# ==========================================
# 6. PLANT HEALTH PREDICTION
# ==========================================

def predict(
    model: tf.keras.Model,
    image_bytes: bytes,
    threshold: float = DEFAULT_THRESHOLD
) -> ClassificationResult:

    """
    Predict basil plant health from an uploaded image.

    Returns:
        ClassificationResult containing:

        - label
        - p_unhealthy
        - confidence
        - threshold
    """

    if not 0.0 < threshold < 1.0:
        raise ValueError(
            "Threshold must be between 0 and 1."
        )

    # Prepare uploaded image
    batch = preprocess_image_bytes(image_bytes)

    # Run inference
    # training=False disables data augmentation
    output = model(
        batch,
        training=False
    )

    # Convert model output to a NumPy array
    raw_output = np.asarray(
        output,
        dtype=np.float32
    )

    # Validate single sigmoid output
    if raw_output.size != 1:
        raise ValueError(
            f"Expected one sigmoid output, "
            f"got shape {raw_output.shape}."
        )

    p_unhealthy = float(
        raw_output.item()
    )

    # Validate probability range and numeric value
    if (
        not np.isfinite(p_unhealthy)
        or not 0.0 <= p_unhealthy <= 1.0
    ):
        raise ValueError(
            f"Invalid model probability: {p_unhealthy}"
        )

    # Apply classification threshold
    if p_unhealthy >= threshold:

        label = CLASS_NAMES[1]
        confidence = p_unhealthy

    else:

        label = CLASS_NAMES[0]
        confidence = 1.0 - p_unhealthy

    return ClassificationResult(
        label=label,
        p_unhealthy=p_unhealthy,
        confidence=confidence,
        threshold=threshold
    )
