"use client";

import { Check, LoaderCircle, Minus, X } from "lucide-react";
import type { StageId, StageStatus } from "@/lib/api";

export const STAGES: { id: StageId; label: string; detail: string }[] = [
  { id: "preparing", label: "Preparing image", detail: "Decoding and resizing to 224 × 224" },
  { id: "classifying", label: "Running AI classification", detail: "MobileNetV2 inference" },
  { id: "colors", label: "Analyzing leaf colors", detail: "HSV thresholds, contours, pixel counts" },
  { id: "visualizing", label: "Preparing visualization", detail: "Encoding result images" },
];

export type StageState = Record<StageId, { status: StageStatus; reason?: string }>;

export const initialStages = (): StageState => ({
  preparing: { status: "pending" },
  classifying: { status: "pending" },
  colors: { status: "pending" },
  visualizing: { status: "pending" },
});

/** Each row changes only when the server reports that step starting or finishing. */
export function ProcessingStages({ stages }: { stages: StageState }) {
  return (
    <ol className="space-y-2" aria-label="Analysis progress">
      {STAGES.map((s) => {
        const st = stages[s.id];
        return (
          <li
            key={s.id}
            aria-current={st.status === "active" ? "step" : undefined}
            className={`flex items-center gap-3 rounded-[12px] border px-3.5 py-3 transition-colors ${
              st.status === "active" ? "border-brand bg-mint" : "border-line bg-white"
            }`}
          >
            <StatusIcon status={st.status} />
            <div className="min-w-0">
              <p className={`text-[0.9rem] font-semibold ${st.status === "pending" ? "text-subtle" : "text-ink"}`}>
                {s.label}
                <span className="sr-only">: {st.status}</span>
              </p>
              <p className="text-[0.78rem] text-muted">
  {st.status === "skipped"
    ? `Skipped: ${st.reason || "This step was not required."}`
    : st.status === "failed"
      ? `Failed: ${st.reason || "This step could not be completed."}`
      : s.detail}
</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function StatusIcon({ status }: { status: StageStatus }) {
  const ring = "flex h-7 w-7 shrink-0 items-center justify-center rounded-full";
  switch (status) {
    case "active":
      return (
        <span className={`${ring} bg-mint text-green-ink`}>
          <LoaderCircle size={16} className="animate-spin" aria-hidden />
        </span>
      );
    case "done":
      return (
        <span className={`${ring} bg-brand text-white`}>
          <Check size={15} strokeWidth={3} aria-hidden />
        </span>
      );
    case "skipped":
      return (
        <span className={`${ring} bg-warn-bg text-warn`}>
          <Minus size={15} strokeWidth={3} aria-hidden />
        </span>
      );
    case "failed":
      return (
        <span className={`${ring} bg-warn text-white`}>
          <X size={15} strokeWidth={3} aria-hidden />
        </span>
      );
    default:
      return <span className={`${ring} border-2 border-line`} aria-hidden />;
  }
}
