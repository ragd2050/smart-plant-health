
from pathlib import Path
import numpy as np
import tensorflow as tf
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from sklearn.metrics import (
    classification_report,
    accuracy_score,
    confusion_matrix,
    ConfusionMatrixDisplay
)

ROOT = Path(__file__).resolve().parent.parent

# Load trained model
model = tf.keras.models.load_model(
    ROOT / "backend/models/basil_health_model.keras",
    compile=False
)

# Load test dataset
test = tf.keras.utils.image_dataset_from_directory(
    ROOT / "dataset/cleaned/test",
    image_size=(224, 224),
    batch_size=16,
    label_mode="binary",
    class_names=["Healthy", "Unhealthy"],
    shuffle=False
)

# Actual labels
y_true = np.concatenate([
    labels.numpy().flatten()
    for images, labels in test
]).astype(int)

# Model probabilities
probabilities = model.predict(test, verbose=0).flatten()

# Apply selected threshold
THRESHOLD = 0.275
predictions = (probabilities >= THRESHOLD).astype(int)

# Evaluation report
report = (
    f"Threshold: {THRESHOLD}\n"
    f"Test accuracy: {accuracy_score(y_true, predictions)*100:.2f}%\n\n"
    + classification_report(
        y_true,
        predictions,
        target_names=["Healthy", "Unhealthy"],
        zero_division=0
    )
)

print("\n===== TEST RESULTS: THRESHOLD 0.275 =====")
print(report)

# Save results without overwriting baseline
out = ROOT / "results"
out.mkdir(exist_ok=True)

(out / "classification_report_threshold_0275.txt").write_text(
    report, encoding="utf-8"
)

# Confusion matrix
cm = confusion_matrix(
    y_true,
    predictions,
    labels=[0, 1]
)

disp = ConfusionMatrixDisplay(
    confusion_matrix=cm,
    display_labels=["Healthy", "Unhealthy"]
)

disp.plot(cmap="Blues", values_format="d")
plt.title("Basil Health Classification - Threshold 0.275")
plt.tight_layout()

plt.savefig(
    out / "confusion_matrix_threshold_0275.png",
    dpi=150
)

plt.close()

print("\nResults saved successfully!")
