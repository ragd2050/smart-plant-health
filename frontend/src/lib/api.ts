import { API_URL } from "./site";

export type ColorKey = "Green" | "Yellow" | "Brown" | "Other";
export type StageId = "preparing" | "classifying" | "colors" | "visualizing";
export type StageStatus = "pending" | "active" | "done" | "skipped" | "failed";

export interface ClassificationAvailable {
  available: true;
  label: "Healthy" | "Unhealthy";
  p_unhealthy: number;
  confidence: number;
  threshold: number;
}
export interface ClassificationUnavailable {
  available: false;
  error_code:
  | "model_unavailable"
  | "inference_failed"
  | "preprocessing_failed";
  error: string | null;
}
export type Classification = ClassificationAvailable | ClassificationUnavailable;

export interface ColorAnalysisAvailable {
  available: true;
  status: "ok" | "warning" | "unreliable";
  reliable: boolean;
  messages: string[];
  percentages: Record<ColorKey, number> | null;
  pixel_counts: Record<ColorKey, number> | null;
  leaf_pixels: number;
  leaf_area_fraction: number;
  regions: number;
  processed_size: { width: number; height: number };
  images: { original: string; leaf_region: string; segmentation: string };
}
export interface ColorAnalysisUnavailable {
  available: false;
  error: string;
}
export type ColorAnalysis = ColorAnalysisAvailable | ColorAnalysisUnavailable;

export interface AnalysisResult {
  id: string;
  image: { filename: string; format: string; width: number; height: number; size_bytes: number };
  classification: Classification;
  color_analysis: ColorAnalysis;
  hsv_thresholds: Record<string, [number[], number[]][]>;
  timings_ms: Record<string, number>;
}

export interface HealthResponse {
  status: "ok" | "degraded";
  model: { loaded: boolean; file: string; error: string | null; load_seconds: number | null };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status?: number,
  ) {
    super(message);
  }
}

const OFFLINE_MESSAGE =
  `The analysis server at ${API_URL} is not responding. Start the backend ` +
  "(uvicorn app.main:app --env-file .env in the backend folder) and try again.";

export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/health`, { signal, cache: "no-store" });
  } catch (err) {
  if (err instanceof Error && err.name === "AbortError") {
    throw err;
  }

  throw new ApiError(OFFLINE_MESSAGE, "offline");
}
  if (!res.ok) throw new ApiError(`The server responded with ${res.status}.`, "server_error", res.status);
  return res.json();
}

type StreamEvent =
  | { type: "stage"; stage: StageId; status: StageStatus; reason?: string }
  | { type: "result"; data: AnalysisResult }
  | { type: "error"; code: string; message: string };

/**
 * Upload an image and follow the backend's real progress. `onStage` fires each
 * time the server actually starts or finishes a step.
 */
export async function analyzeImage(
  file: File,
  onStage: (stage: StageId, status: StageStatus, reason?: string) => void,
  signal?: AbortSignal,
): Promise<AnalysisResult> {
  const body = new FormData();
  body.append("file", file, file.name);

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/analyze/stream`, { method: "POST", body, signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError(OFFLINE_MESSAGE, "offline");
  }

  if (!res.ok) {
    let message = `The server responded with ${res.status}.`;
    let code = "server_error";
    try {
      const payload = await res.json();
      message = payload?.error?.message ?? message;
      code = payload?.error?.code ?? code;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(message, code, res.status);
  }
  if (!res.body) throw new ApiError("The server sent an empty response.", "empty_response");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: AnalysisResult | null = null;

  const handle = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line) as StreamEvent;
    if (event.type === "stage") onStage(event.stage, event.status, event.reason);
    else if (event.type === "result") result = event.data;
    else if (event.type === "error") throw new ApiError(event.message, event.code);
  };

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      handle(buffer.slice(0, idx));
      buffer = buffer.slice(idx + 1);
    }
  }
    buffer += decoder.decode();
  handle(buffer);

  if (!result) {
    throw new ApiError(
      "The analysis ended without a result.",
      "no_result"
    );
  }

  return result;
}