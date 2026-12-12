/**
 * Facts about the project, taken from the training/evaluation scripts and the
 * reported evaluation. These are the only hard-coded numbers on the site, and
 * every one is labelled where it is shown.
 */

export const DATASET = {
  name: "Basil Disease and Variety Recognition Dataset",
  unique: 297,
  healthy: 99,
  unhealthy: 198,
  // train counts come from the class weights in train_model.py (207 = 69 + 138),
  // test counts from the confusion matrix (45 = 15 + 30); validation is the remainder.
  splits: [
    { split: "Training", healthy: 69, unhealthy: 138 },
    { split: "Validation", healthy: 15, unhealthy: 30 },
    { split: "Test", healthy: 15, unhealthy: 30 },
  ],
};

export const CONFUSION = {
  // rows = actual, columns = predicted
  healthy: { healthy: 15, unhealthy: 0 },
  unhealthy: { healthy: 9, unhealthy: 21 },
};

export const EVALUATION = {
  testImages: 45,
  accuracy: 0.8,
  healthyRecall: 1.0,
  unhealthyRecall: 0.7,
  healthyPrecision: 15 / 24,
  unhealthyPrecision: 1.0,
};

export const MODEL = {
  architecture: "MobileNetV2",
  input: "224 × 224 × 3",
  threshold: 0.5,
  layers: [
    { name: "Input image", shape: "224 × 224 × 3", note: "RGB pixels resized with bilinear interpolation, values 0–255." },
    { name: "Preprocessing", shape: "224 × 224 × 3", note: "mobilenet_v2.preprocess_input scales pixels to −1…1. It is part of the saved model." },
    { name: "MobileNetV2 base", shape: "7 × 7 × 1280", note: "Convolutional feature extractor pre-trained on ImageNet and kept frozen." },
    { name: "Global average pooling", shape: "1280", note: "Averages each feature map into one value." },
    { name: "Dropout 0.3", shape: "1280", note: "Randomly drops 30% of features during training to reduce overfitting." },
    { name: "Dense, sigmoid", shape: "1", note: "Outputs the probability that the image shows an unhealthy plant." },
  ],
};

/** Default HSV ranges in src/color_analysis.py (OpenCV hue 0–179). */
export const HSV_RANGES = [
  { name: "Brown", h: [5, 19], s: [50, 255], v: [20, 200], color: "var(--color-seg-brown)" },
  { name: "Brown", h: [20, 35], s: [50, 255], v: [20, 89], color: "var(--color-seg-brown)", note: "dark" },
  { name: "Yellow", h: [20, 35], s: [50, 255], v: [90, 255], color: "var(--color-seg-yellow)" },
  { name: "Green", h: [36, 86], s: [40, 255], v: [30, 255], color: "var(--color-seg-green)" },
] as const;

export const SEGMENT_COLORS = {
  Green: "#3E8E41",
  Yellow: "#E0B53A",
  Brown: "#7A4E2D",
  Other: "#B2BAB2",
} as const;
