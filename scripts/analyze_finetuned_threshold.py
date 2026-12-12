
from pathlib import Path
import numpy as np
import tensorflow as tf

from sklearn.metrics import (
    precision_score,
    recall_score,
    f1_score,
    fbeta_score,
    confusion_matrix
)

ROOT = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    ROOT / "backend/models/"
    "basil_health_model_finetuned.keras"
)

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

val_ds = tf.keras.utils.image_dataset_from_directory(
    ROOT / "dataset/cleaned/validation",
    image_size=(224, 224),
    batch_size=16,
    label_mode="binary",
    class_names=["Healthy", "Unhealthy"],
    shuffle=False
)

y_true = np.concatenate([
    labels.numpy().flatten()
    for images, labels in val_ds
]).astype(int)

probabilities = model.predict(
    val_ds,
    verbose=0
).flatten()

print("\n===== FINETUNED MODEL THRESHOLD ANALYSIS =====")
print("Validation images:", len(y_true))

print("\nThreshold | Precision | Recall | F1 | F2")

results = []

for threshold in np.arange(0.15, 0.651, 0.025):

    predictions = (
        probabilities >= threshold
    ).astype(int)

    precision = precision_score(
        y_true, predictions, zero_division=0
    )

    recall = recall_score(
        y_true, predictions, zero_division=0
    )

    f1 = f1_score(
        y_true, predictions, zero_division=0
    )

    f2 = fbeta_score(
        y_true,
        predictions,
        beta=2,
        zero_division=0
    )

    results.append((
        threshold,
        precision,
        recall,
        f1,
        f2
    ))

    print(
        f"{threshold:.3f} | "
        f"{precision:.3f} | "
        f"{recall:.3f} | "
        f"{f1:.3f} | "
        f"{f2:.3f}"
    )

best = max(results, key=lambda x: (x[4], x[1]))

print("\n===== BEST THRESHOLD =====")
print("Threshold:", best[0])
print("Precision:", best[1])
print("Recall:", best[2])
print("F1:", best[3])
print("F2:", best[4])

best_predictions = (
    probabilities >= best[0]
).astype(int)

print("\nConfusion Matrix:")
print(
    confusion_matrix(
        y_true,
        best_predictions,
        labels=[0, 1]
    )
)
