from pathlib import Path
import tensorflow as tf
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "dataset" / "cleaned"
MODELS = ROOT / "backend" / "models"
RESULTS = ROOT / "results"
MODELS.mkdir(parents=True, exist_ok=True)
RESULTS.mkdir(parents=True, exist_ok=True)
tf.keras.utils.set_random_seed(42)
SIZE = (224, 224)
NAMES = ["Healthy", "Unhealthy"]
train_ds = tf.keras.utils.image_dataset_from_directory(
    DATA / "train", image_size=SIZE, batch_size=16,
    label_mode="binary", class_names=NAMES, shuffle=True, seed=42)
val_ds = tf.keras.utils.image_dataset_from_directory(
    DATA / "validation", image_size=SIZE, batch_size=16,
    label_mode="binary", class_names=NAMES, shuffle=False)
augmentation = tf.keras.Sequential([
    tf.keras.layers.RandomFlip("horizontal"),
    tf.keras.layers.RandomRotation(0.1),
    tf.keras.layers.RandomZoom(0.1),
])
base = tf.keras.applications.MobileNetV2(input_shape=(224, 224, 3),
                                           include_top=False, weights="imagenet")
base.trainable = False
inputs = tf.keras.Input(shape=(224,224,3))
x = augmentation(inputs)
x = tf.keras.applications.mobilenet_v2.preprocess_input(x)
x = base(x, training=False)
x = tf.keras.layers.GlobalAveragePooling2D()(x)
x = tf.keras.layers.Dropout(0.3)(x)
outputs = tf.keras.layers.Dense(1, activation="sigmoid")(x)
model = tf.keras.Model(inputs,outputs)
model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=0.0001),
              loss="binary_crossentropy", metrics=["accuracy",
              tf.keras.metrics.Precision(name="precision"),
              tf.keras.metrics.Recall(name="recall")])
weights = {0: 207/(2*69), 1: 207/(2*138)}
history = model.fit(train_ds, validation_data=val_ds, epochs=15,
    class_weight=weights, callbacks=[
      tf.keras.callbacks.ModelCheckpoint(MODELS / "basil_health_model.keras", monitor="val_loss",save_best_only=True),
      tf.keras.callbacks.EarlyStopping(monitor="val_loss",patience=5,restore_best_weights=True)
    ])
fig, ax = plt.subplots(1,2,figsize=(12,5))
for a,key in zip(ax,["accuracy","loss"]):
    a.plot(history.history[key],label="Train")
    a.plot(history.history["val_"+key],label="Validation")
    a.set_title(key.title());a.legend()
fig.tight_layout();fig.savefig(RESULTS / "training_results.png",dpi=150);plt.close(fig)
print("Saved model:",MODELS / "basil_health_model.keras")
