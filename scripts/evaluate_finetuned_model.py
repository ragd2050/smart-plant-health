
from pathlib import Path
import numpy as np
import tensorflow as tf

from sklearn.metrics import (
    classification_report,
    accuracy_score,
    confusion_matrix,
    ConfusionMatrixDisplay
)

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    ROOT / "backend/models/"
    "basil_health_model_finetuned.keras"
)

TEST_PATH = ROOT / "dataset/cleaned/test"
RESULTS = ROOT / "results"

RESULTS.mkdir(parents=True, exist_ok=True)

THRESHOLD = 0.50

print("\n===== LOADING FINETUNED MODEL =====")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Model loaded successfully.")

test_ds = tf.keras.utils.image_dataset_from_directory(
    TEST_PATH,
    image_size=(224, 224),
    batch_size=16,
    label_mode="binary",
    class_names=["Healthy", "Unhealthy"],
    shuffle=False
)

y_true = np.concatenate([
    labels.numpy().flatten()
    for images, labels in test_ds
]).astype(int)

probabilities = model.predict(
    test_ds,
    verbose=0
).flatten()

y_pred = (
    probabilities >= THRESHOLD
).astype(int)

accuracy = accuracy_score(y_true, y_pred)

report = classification_report(
    y_true,
    y_pred,
    target_names=["Healthy", "Unhealthy"],
    zero_division=0
)

print("\n===== FINETUNED TEST RESULTS =====")
print("Threshold:", THRESHOLD)
print(f"Test Accuracy: {accuracy * 100:.2f}%")
print("\n", report)

cm = confusion_matrix(
    y_true,
    y_pred,
    labels=[0, 1]
)

print("Confusion Matrix:")
print(cm)

report_text = (
    f"Fine-Tuned Model Test Results\n"
    f"Threshold: {THRESHOLD}\n"
    f"Test Accuracy: {accuracy * 100:.2f}%\n\n"
    f"{report}\n"
    f"Confusion Matrix:\n{cm}\n"
)

(
    RESULTS / "finetuned_classification_report.txt"
).write_text(report_text, encoding="utf-8")

disp = ConfusionMatrixDisplay(
    confusion_matrix=cm,
    display_labels=["Healthy", "Unhealthy"]
)

disp.plot(values_format="d", cmap="Blues")

plt.title("Fine-Tuned Basil Health Classification")
plt.tight_layout()

plt.savefig(
    RESULTS / "finetuned_confusion_matrix.png",
    dpi=150
)

plt.close()

print("\nResults saved successfully!")
