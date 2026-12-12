
import type { Classification, ColorAnalysis } from "./api";

export interface SummaryPoint {
  kind: "classifier" | "color" | "relation";
  text: string;
}

export type Relation = "differ" | "consistent" | "partial";

// These are comparison heuristics, not validated health thresholds.
const YELLOW_BROWN_REVIEW_THRESHOLD = 20;
const GREEN_REVIEW_THRESHOLD = 85;

/**
 * Plain-language reading of the two independent results.
 *
 * Does not diagnose diseases, treat color as proof of health,
 * or invent values when analysis is unavailable.
 */
export function summarize(
  cls: Classification,
  col: ColorAnalysis
): { points: SummaryPoint[]; relation: Relation } {
  const points: SummaryPoint[] = [];

  if (cls.available) {
    points.push({
      kind: "classifier",
      text: `The deep-learning classifier predicts ${cls.label}, with ${(cls.confidence * 100).toFixed(1)}% model confidence.`,
    });
  } else {
    points.push({
      kind: "classifier",
      text: "The deep-learning classifier did not run for this image.",
    });
  }

  const colorPercentages =
    col.available && col.reliable ? col.percentages : null;

  if (colorPercentages) {
    const p = colorPercentages;

    points.push({
      kind: "color",
      text: `Within the detected leaf region, ${p.Green.toFixed(1)}% of pixels are green, ${p.Yellow.toFixed(1)}% yellow and ${p.Brown.toFixed(1)}% brown.`,
    });
  } else {
    points.push({
      kind: "color",
      text: "The color analysis could not produce a reliable breakdown for this image.",
    });
  }

  if (!cls.available || !colorPercentages) {
    return { points, relation: "partial" };
  }

  const p = colorPercentages;
  const nonGreen = p.Yellow + p.Brown;

  // Case 1: Classifier predicts Healthy,
  // but a considerable portion of the leaf is yellow or brown.

  if (
    cls.label === "Healthy" &&
    nonGreen >= YELLOW_BROWN_REVIEW_THRESHOLD
  ) {
    points.push({
      kind: "relation",
      text: `The results may warrant a closer look: the classifier predicts Healthy, while ${nonGreen.toFixed(1)}% of the leaf is yellow or brown. This percentage is a visual indicator, not a validated health cutoff. Lighting, leaf age and natural variation can affect color. In the 45-image test set, the fine-tuned classifier's only error was an Unhealthy image predicted as Healthy.`,
    });

    return { points, relation: "differ" };
  }

  // Case 2: Classifier predicts Unhealthy,
  // but most of the detected leaf pixels are green.

  if (
    cls.label === "Unhealthy" &&
    p.Green >= GREEN_REVIEW_THRESHOLD
  ) {
    points.push({
      kind: "relation",
      text: "The results may warrant a closer look: the classifier predicts Unhealthy while the leaf is mostly green. Green color alone does not rule out unhealthy conditions. The model may respond to texture, shape or small spots that color thresholds do not capture, or the classifier may be wrong.",
    });

    return { points, relation: "differ" };
  }

  // Case 3: No disagreement detected by the comparison rules.

  points.push({
    kind: "relation",
    text: "The simple comparison rules did not flag a clear disagreement between the two methods. This is not confirmation of plant health: neither method diagnoses a specific disease or condition.",
  });

  return { points, relation: "consistent" };
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;

  if (n < 1024 * 1024) {
    return `${(n / 1024).toFixed(0)} KB`;
  }

  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
