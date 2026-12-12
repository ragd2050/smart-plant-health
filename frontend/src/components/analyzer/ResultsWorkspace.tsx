"use client";

import { AlertTriangle, ChevronDown, Info } from "lucide-react";
import type { ReactNode } from "react";
import type { AnalysisResult, ColorKey } from "@/lib/api";
import { SEGMENT_COLORS } from "@/lib/project-data";
import { formatBytes, summarize } from "@/lib/summary";
import { ClassificationCard } from "./ClassificationCard";
import { ColorBreakdown } from "./ColorBreakdown";
import { ImageViewer } from "./ImageViewer";

/**
 * All results on one surface: a summary bar with the key numbers, then the
 * images beside the detailed metrics, then the combined reading and the
 * technical details. Sections are separated by dividers, not separate cards.
 */
export function ResultsWorkspace({ result, toolbar }: { result: AnalysisResult; toolbar?: ReactNode }) {
  const { classification: cls, color_analysis: col } = result;
  const summary = summarize(cls, col);
  const pct = col.available && col.reliable ? col.percentages : null;

  return (
    <article className="panel overflow-hidden" aria-label="Analysis results">
      {toolbar && <div className="border-b border-line bg-paper px-4 py-3.5 sm:px-6">{toolbar}</div>}

      {/* summary bar */}
      <dl className="grid grid-cols-2 border-b border-line md:grid-cols-[1fr_1fr_2fr]">
        <div className="p-4 sm:px-6 sm:py-5">
          <dt className="text-[0.78rem] font-bold text-muted">Health status</dt>
          <dd
            className={`mt-1 text-[1.4rem] leading-tight font-extrabold ${
              !cls.available ? "text-subtle" : cls.label === "Healthy" ? "text-healthy" : "text-warn"
            }`}
          >
            {cls.available ? cls.label : "Not available"}
          </dd>
        </div>
        <div className="border-l border-line p-4 sm:px-6 sm:py-5">
          <dt className="text-[0.78rem] font-bold text-muted">Confidence</dt>
          <dd className="num mt-1 text-[1.4rem] leading-tight font-extrabold text-ink">
            {cls.available ? `${(cls.confidence * 100).toFixed(1)}%` : "Not available"}
          </dd>
        </div>
        <div className="col-span-2 border-t border-line p-4 sm:px-6 sm:py-5 md:col-span-1 md:border-t-0 md:border-l">
          <dt className="text-[0.78rem] font-bold text-muted">Leaf color</dt>
          <dd className="mt-2">
            {pct ? (
              <>
                <div className="flex h-2.5 overflow-hidden rounded-full bg-paper" aria-hidden>
                  {(["Green", "Yellow", "Brown", "Other"] as ColorKey[]).map((k) => (
                    <span key={k} style={{ width: `${pct[k]}%`, background: SEGMENT_COLORS[k] }} />
                  ))}
                </div>
                <p className="num mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.86rem] text-muted">
                  {(["Green", "Yellow", "Brown"] as ColorKey[]).map((k) => (
                    <span key={k} className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: SEGMENT_COLORS[k] }} aria-hidden />
                      {k} <b className="text-ink">{pct[k].toFixed(1)}%</b>
                    </span>
                  ))}
                </p>
              </>
            ) : (
              <span className="text-[0.95rem] font-semibold text-subtle">
                {col.available ? "Percentages withheld" : "Not available"}
              </span>
            )}
          </dd>
        </div>
      </dl>

      {/* images and metrics */}
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section className="min-w-0 p-4 sm:p-6 lg:border-r lg:border-line" aria-labelledby="res-images">
          <h2 id="res-images" className="mb-4 text-[0.95rem] font-bold text-ink">
            Image analysis
          </h2>
          {col.available ? (
            <ImageViewer images={col.images} alt={result.image.filename} />
          ) : (
            <p className="text-muted">No processed images are available for this file.</p>
          )}
        </section>

        <div className="min-w-0 divide-y divide-line border-t border-line lg:border-t-0">
          <section className="p-4 sm:p-6" aria-labelledby="res-cls">
            <h2 id="res-cls" className="text-[0.95rem] font-bold text-ink">
              Health classification
            </h2>
            <p className="mb-4 text-[0.8rem] text-muted">Deep learning, MobileNetV2</p>
            <ClassificationCard data={cls} />
          </section>

          <section className="p-4 sm:p-6" aria-labelledby="res-col">
            <h2 id="res-col" className="text-[0.95rem] font-bold text-ink">
              Leaf color analysis
            </h2>
            <p className="mb-4 text-[0.8rem] text-muted">OpenCV, HSV color space</p>
            {col.available && col.reliable && col.percentages ? (
              <>
                <ColorBreakdown percentages={col.percentages} counts={col.pixel_counts} />
                <p className="num mt-4 text-[0.82rem] text-muted">
                  Measured over {col.leaf_pixels.toLocaleString()} leaf pixels ({(col.leaf_area_fraction * 100).toFixed(0)}% of
                  the image, {col.regions} {col.regions === 1 ? "region" : "regions"}).
                </p>
                {col.messages.map((m) => (
                  <Notice key={m} tone="warn" title="Check this result" className="mt-3">
                    {m}
                  </Notice>
                ))}
              </>
            ) : col.available ? (
              <Notice tone="warn" title="Percentages withheld">
                {col.messages.join(" ")} Showing numbers here would be misleading.
              </Notice>
            ) : (
              <Notice tone="warn" title="Color analysis failed">
                {col.error}
              </Notice>
            )}
            <Notice tone="info" className="mt-4">
              Color is a visual indicator, not a diagnosis. Lighting, white balance and leaf age all affect it.
            </Notice>
          </section>
        </div>
      </div>

      {/* reading both methods together */}
      <section className="border-t border-line bg-paper p-4 sm:p-6" aria-labelledby="res-summary">
        <h2 id="res-summary" className="text-[0.95rem] font-bold text-ink">
          Summary
        </h2>
        <ul className="mt-3 divide-y divide-line">
          {summary.points.map((p) => (
            <li key={p.kind} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_1fr] sm:gap-4">
              <span className="text-[0.82rem] font-bold text-muted">
                {p.kind === "classifier" ? "Classifier" : p.kind === "color" ? "Color analysis" : "Together"}
              </span>
              <span
                className={`text-[0.92rem] leading-relaxed ${
                  p.kind === "relation" && summary.relation === "differ" ? "font-semibold text-warn-ink" : "text-body"
                }`}
              >
                {p.text}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[0.82rem] leading-relaxed text-muted">
          The two methods are independent and may disagree. Neither identifies a specific disease or gives care advice.
        </p>
      </section>

      <details className="group border-t border-line">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-4 hover:bg-paper sm:px-6">
          <span className="text-[0.95rem] font-bold text-ink">Technical details</span>
          <ChevronDown className="text-muted transition-transform group-open:rotate-180" size={18} aria-hidden />
        </summary>
        <div className="grid gap-8 border-t border-line px-4 py-6 sm:px-6 md:grid-cols-3">
          <DetailList
            title="Input"
            rows={[
              ["File", result.image.filename],
              ["Format", result.image.format],
              ["Dimensions", `${result.image.width} × ${result.image.height} px`],
              ["Size", formatBytes(result.image.size_bytes)],
              ["Model input", "224 × 224 × 3, bilinear"],
            ]}
          />
          <DetailList
            title="Outputs"
            rows={[
              ["P(Unhealthy)", cls.available ? cls.p_unhealthy.toFixed(6) : "Not available"],
              ["Threshold", cls.available ? cls.threshold.toFixed(2) : "Not available"],
              ["Color status", col.available ? col.status : "Failed"],
              ["Processed size", col.available ? `${col.processed_size.width} × ${col.processed_size.height} px` : "Not available"],
              ["Leaf regions", col.available ? String(col.regions) : "Not available"],
            ]}
          />
          <DetailList
            title="Server timing"
            rows={Object.entries(result.timings_ms).map(([k, v]) => [
              k.replace(/_ms$/, "").replace(/_/g, " "),
              `${v.toFixed(0)} ms`,
            ])}
          />
          <div className="md:col-span-3">
            <h3 className="text-[0.85rem] font-bold text-ink">HSV ranges used (OpenCV H 0–179, S and V 0–255)</h3>
            <div className="num mt-3 grid gap-3 text-[0.84rem] sm:grid-cols-3">
              {Object.entries(result.hsv_thresholds).map(([name, ranges]) => (
                <div key={name} className="rounded-[8px] border border-line px-4 py-3">
                  <span className="font-bold text-ink">{name}</span>
                  {ranges.map(([lo, hi], i) => (
                    <span key={i} className="block text-muted">
                      ({lo.join(", ")}) to ({hi.join(", ")})
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </details>
    </article>
  );
}

function DetailList({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div>
      <h3 className="text-[0.85rem] font-bold text-ink">{title}</h3>
      <dl className="mt-2 text-[0.86rem]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-line py-2 last:border-0">
            <dt className="text-muted first-letter:uppercase">{k}</dt>
            <dd className="num truncate text-right font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Notice({
  tone,
  title,
  children,
  className = "",
}: {
  tone: "warn" | "info";
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const warn = tone === "warn";
  return (
    <div
      className={`flex gap-2.5 rounded-[8px] px-3.5 py-3 text-[0.84rem] leading-relaxed ${
        warn ? "border border-warn/25 bg-warn-bg text-warn-ink" : "bg-mint text-green-ink"
      } ${className}`}
      role={warn ? "status" : undefined}
    >
      {warn ? <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden /> : <Info size={17} className="mt-0.5 shrink-0" aria-hidden />}
      <p className="[overflow-wrap:anywhere]">
        {title && <span className="font-bold">{title}. </span>}
        {children}
      </p>
    </div>
  );
}
