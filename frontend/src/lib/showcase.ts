import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type Pct = Record<"Green" | "Yellow" | "Brown" | "Other", number>;

/**
 * Images used by the interface previews on the marketing pages.
 *
 * - "showcase": your real basil photo, prepared with backend/scripts/prepare_showcase.py
 * - "sample":   a rendered sample leaf shipped with the site
 *
 * In both cases the leaf region and segmentation are real outputs of
 * src/color_analysis.py, and the percentages are the values it measured.
 */
export interface PreviewImages {
  source: "showcase" | "sample";
  original: string;
  mask: string;
  region: string;
  segmentation: string;
  percentages: Pct | null;
  classification: { label: "Healthy" | "Unhealthy"; confidence: number } | null;
}

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

export function getPreviewImages(): PreviewImages {
  const pub = path.join(process.cwd(), "public");
  const sc = path.join(pub, "showcase");
  if (["hero.jpg", "hero-region.jpg", "hero-segmentation.png"].every((f) => existsSync(path.join(sc, f)))) {
    const m = readJson<{ percentages: Pct | null; classification: PreviewImages["classification"] }>(
      path.join(sc, "showcase.json"),
    );
    return {
      source: "showcase",
      original: "/showcase/hero.jpg",
      mask: "/showcase/hero-mask.png",
      region: "/showcase/hero-region.jpg",
      segmentation: "/showcase/hero-segmentation.png",
      percentages: m?.percentages ?? null,
      classification: m?.classification ?? null,
    };
  }
  const m = readJson<{ percentages: Pct }>(path.join(pub, "samples", "sample.json"));
  return {
    source: "sample",
    original: "/samples/sample-leaf.jpg",
    mask: "/samples/sample-mask.png",
    region: "/samples/sample-region.jpg",
    segmentation: "/samples/sample-segmentation.png",
    percentages: m?.percentages ?? null,
    classification: null,
  };
}
