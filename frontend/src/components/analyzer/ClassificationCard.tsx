"use client";

import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2, CircleAlert } from "lucide-react";
import type { Classification } from "@/lib/api";

export function ClassificationCard({ data, compact = false }: { data: Classification; compact?: boolean }) {
  const reduce = useReducedMotion();

  if (!data.available) {
    const notConfigured = data.error_code === "model_unavailable";
    return (
      <div className="flex gap-3 rounded-[12px] border border-warn/25 bg-warn-bg p-4">
        <AlertTriangle className="mt-0.5 shrink-0 text-warn" size={20} aria-hidden />
        <div className="text-[0.9rem] leading-relaxed text-warn-ink">
          <p className="font-bold">{notConfigured ? "The classification model is not configured" : "Classification failed"}</p>
          <p className="mt-1 [overflow-wrap:anywhere]">{data.error}</p>
          {notConfigured && <p className="mt-2">No prediction is shown. The color analysis still ran on your image.</p>}
        </div>
      </div>
    );
  }

  const healthy = data.label === "Healthy";
  const p = data.p_unhealthy;
  const pct = (data.confidence * 100).toFixed(1);
  const Icon = healthy ? CheckCircle2 : CircleAlert;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-12 w-12 items-center justify-center rounded-full ${healthy ? "bg-mint text-healthy" : "bg-warn-bg text-warn"}`}
          >
            <Icon size={26} strokeWidth={2} aria-hidden />
          </span>
          <div>
            <p className="text-[0.8rem] font-semibold text-muted">Predicted status</p>
            <p className={`${compact ? "text-[1.5rem]" : "text-[1.75rem]"} leading-tight font-bold ${healthy ? "text-healthy" : "text-warn"}`}>
              {data.label}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[0.8rem] font-semibold text-muted">Confidence</p>
          <p className={`num ${compact ? "text-[1.5rem]" : "text-[1.75rem]"} leading-tight font-bold text-ink`}>{pct}%</p>
        </div>
      </div>

      <div className="mt-6" role="img" aria-label={`Probability of unhealthy ${p.toFixed(3)}; threshold ${data.threshold}`}>
        <div className="relative h-2.5 rounded-full bg-gradient-to-r from-healthy-bg via-white to-warn-bg ring-1 ring-line">
          <span className="absolute -top-1.5 h-[22px] w-0.5 rounded bg-ink/40" style={{ left: `${data.threshold * 100}%` }} aria-hidden />
          <motion.span
            className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow ${healthy ? "bg-healthy" : "bg-warn"}`}
            initial={reduce ? false : { left: `${data.threshold * 100}%` }}
            animate={{ left: `${p * 100}%` }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[0.75rem] font-semibold text-subtle">
          <span>Healthy</span>
          <span className="num">Threshold {data.threshold.toFixed(2)}</span>
          <span>Unhealthy</span>
        </div>
      </div>

      {!compact && (
        <div className="mt-6 space-y-2.5 border-t border-line pt-5 text-[0.9rem] leading-relaxed text-muted">
          <p>
            <span className="font-semibold text-ink">Model output:</span>{" "}
            <span className="num">P(Unhealthy) = {p.toFixed(4)}</span>
          </p>
          <p>
            {healthy
              ? "The image falls on the Healthy side of the decision threshold."
              : "The image falls on the Unhealthy side of the decision threshold. The model does not identify a specific disease or cause."}
          </p>
          {Math.abs(p - data.threshold) < 0.15 && (
            <p className="font-semibold text-warn-ink">This result is close to the threshold, so certainty is low.</p>
          )}
          <p className="text-[0.84rem]">
  Confidence is the model&apos;s probability score, not a validated certainty.
  On the 45-image test set, the fine-tuned model achieved 97.78% accuracy.
  Only 1 Unhealthy image was incorrectly classified as Healthy.
</p>
        </div>
      )}
    </div>
  );
}
