
from pathlib import Path
import tensorflow as tf
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

# ==========================================
# 1. PROJECT CONFIGURATION
# ==========================================

ROOT = Path(__file__).resolve().parent.parent

DATA = ROOT / "dataset" / "cleaned"

SOURCE_MODEL = (
    ROOT / "backend" / "models"
    / "basil_health_model.keras"
)

OUTPUT_MODEL = (
    ROOT / "backend" / "models"
    / "basil_health_model_finetuned.keras"
)

RESULTS = ROOT / "results"
RESULTS.mkdir(parents=True, exist_ok=True)

tf.keras.utils.set_random_seed(42)

SIZE = (224, 224)
BATCH_SIZE = 16
EPOCHS = 10

# ==========================================
# 2. LOAD DATASETS
# ==========================================

train_ds = tf.keras.utils.image_dataset_from_directory(
    DATA / "train",
    image_size=SIZE,
    batch_size=BATCH_SIZE,
    label_mode="binary",
    class_names=["Healthy", "Unhealthy"],
    shuffle=True,
    seed=42
)

val_ds = tf.keras.utils.image_dataset_from_directory(
    DATA / "validation",
    image_size=SIZE,
    batch_size=BATCH_SIZE,
    label_mode="binary",
    class_names=["Healthy", "Unhealthy"],
    shuffle=False
)

# ==========================================
# 3. LOAD EXISTING MODEL
# ==========================================

print("\n===== LOADING BASELINE MODEL =====")

model = tf.keras.models.load_model(
    SOURCE_MODEL,
    compile=False
)

print("Baseline model loaded successfully.")

# ==========================================
# 4. UNFREEZE LAST 30 LAYERS
# ==========================================

base = model.get_layer("mobilenetv2_1.00_224")

base.trainable = True

# Freeze all layers first
for layer in base.layers:
    layer.trainable = False

# Unfreeze last 30 layers except BatchNormalization
for layer in base.layers[-30:]:
    if not isinstance(
        layer,
        tf.keras.layers.BatchNormalization
    ):
        layer.trainable = True

print("\n===== FINE-TUNING CONFIGURATION =====")

trainable_layers = [
    layer.name
    for layer in base.layers
    if layer.trainable
]

print("Trainable layers:", len(trainable_layers))
print("Trainable layer names:")

for name in trainable_layers:
    print("-", name)

print(
    "Trainable parameters:",
    sum(
        int(tf.keras.backend.count_params(w))
        for w in model.trainable_weights
    )
)

# ==========================================
# 5. COMPILE MODEL
# ==========================================

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.00001
    ),
    loss="binary_crossentropy",
    metrics=[
        "accuracy",
        tf.keras.metrics.Precision(name="precision"),
        tf.keras.metrics.Recall(name="recall")
    ]
)

# ==========================================
# 6. CALLBACKS
# ==========================================

callbacks = [
    tf.keras.callbacks.ModelCheckpoint(
        OUTPUT_MODEL,
        monitor="val_loss",
        save_best_only=True,
        mode="min",
        verbose=1
    ),

    tf.keras.callbacks.EarlyStopping(
        monitor="val_loss",
        patience=4,
        restore_best_weights=True,
        verbose=1
    ),

    tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss",
        factor=0.2,
        patience=2,
        min_lr=0.0000001,
        verbose=1
    )
]

# ==========================================
# 7. FINE-TUNE TRAINING
# ==========================================

print("\n===== STARTING FINE-TUNING =====")

history = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=EPOCHS,
    class_weight={
        0: 1.5,
        1: 0.75
    },
    callbacks=callbacks
)

# ==========================================
# 8. SAVE FINAL MODEL
# ==========================================

model.save(OUTPUT_MODEL)

print("\nFine-tuning completed.")
print("New model:", OUTPUT_MODEL)

# ==========================================
# 9. SAVE TRAINING GRAPHS
# ==========================================

fig, axes = plt.subplots(1, 2, figsize=(12, 5))

for ax, key in zip(
    axes,
    ["accuracy", "loss"]
):
    ax.plot(
        history.history[key],
        label="Training"
    )

    ax.plot(
        history.history["val_" + key],
        label="Validation"
    )

    ax.set_title(key.title())
    ax.set_xlabel("Epoch")
    ax.legend()

fig.tight_layout()

fig.savefig(
    RESULTS / "finetuning_results.png",
    dpi=150
)

plt.close(fig)

print(
    "Training graphs saved:",
    RESULTS / "finetuning_results.png"
)
