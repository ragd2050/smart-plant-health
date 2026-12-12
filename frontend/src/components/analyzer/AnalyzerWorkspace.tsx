
"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ImageIcon, RefreshCw, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  analyzeImage,
  ApiError,
  getHealth,
  type AnalysisResult,
  type HealthResponse,
} from "@/lib/api";
import { formatBytes } from "@/lib/summary";
import { Button } from "@/components/ui/Button";
import { ACCEPT, Dropzone } from "./Dropzone";
import {
  initialStages,
  ProcessingStages,
  type StageState,
} from "./ProcessingStages";
import { Notice, ResultsWorkspace } from "./ResultsWorkspace";

const MAX_MB = 10;
const MIN_SIDE = 64;

type Selected = {
  file: File;
  url: string;
  width: number;
  height: number;
};

type Phase = "idle" | "selected" | "processing" | "done" | "error";

type Health =
  | { state: "checking" }
  | { state: "offline"; message: string }
  | { state: "ok"; data: HealthResponse };

async function inspectFile(
  file: File
): Promise<{ width: number; height: number }> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (
    !["jpg", "jpeg", "png"].includes(ext) ||
    (file.type && !["image/jpeg", "image/png"].includes(file.type))
  ) {
    throw new Error(
      "This file type is not supported. Choose a JPG, JPEG or PNG image."
    );
  }

  if (file.size === 0) {
    throw new Error("This file is empty.");
  }

  if (file.size > MAX_MB * 1024 * 1024) {
    throw new Error(
      `This image is ${formatBytes(file.size)}. The limit is ${MAX_MB} MB.`
    );
  }

  let bitmap: ImageBitmap;

  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      "This file could not be opened as an image. It may be corrupted."
    );
  }

  const { width, height } = bitmap;
  bitmap.close();

  if (Math.min(width, height) < MIN_SIDE) {
    throw new Error(
      `This image is ${width} × ${height} px. Use one at least ${MIN_SIDE} px on each side.`
    );
  }

  return { width, height };
}

const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 },
};

export function AnalyzerWorkspace() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [selected, setSelected] = useState<Selected | null>(null);
  const [stages, setStages] = useState<StageState>(initialStages);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [health, setHealth] = useState<Health>({
    state: "checking",
  });

  const abortRef = useRef<AbortController | null>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const fetchHealth = useCallback(async () => {
    try {
      setHealth({
        state: "ok",
        data: await getHealth(),
      });
    } catch (e) {
      setHealth({
        state: "offline",
        message: (e as Error).message,
      });
    }
  }, []);

  const checkHealth = useCallback(() => {
    setHealth({ state: "checking" });
    fetchHealth();
  }, [fetchHealth]);

  useEffect(() => {
    const t = window.setTimeout(fetchHealth, 0);

    return () => window.clearTimeout(t);
  }, [fetchHealth]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(
    () => () => {
      if (selected) {
        URL.revokeObjectURL(selected.url);
      }
    },
    [selected]
  );

  const choose = async (file: File) => {
    setFileError(null);

    try {
      const dims = await inspectFile(file);

      setSelected({
        file,
        url: URL.createObjectURL(file),
        ...dims,
      });

      setResult(null);
      setError(null);
      setStages(initialStages());
      setPhase("selected");
    } catch (e) {
      setFileError((e as Error).message);
    }
  };

  const reset = () => {
    abortRef.current?.abort();

    setSelected(null);
    setResult(null);
    setError(null);
    setFileError(null);
    setStages(initialStages());
    setPhase("idle");
  };

  const run = async () => {
    if (!selected) return;

    const controller = new AbortController();
    abortRef.current = controller;

    setStages(initialStages());
    setError(null);
    setPhase("processing");

    try {
      const res = await analyzeImage(
        selected.file,
        (stage, status, reason) =>
          setStages((prev) => ({
            ...prev,
            [stage]: { status, reason },
          })),
        controller.signal
      );

      setResult(res);
      setPhase("done");

      requestAnimationFrame(() =>
        topRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        })
      );
    } catch (e) {
      if ((e as Error).name === "AbortError") {
        setPhase("selected");
        return;
      }

      setError(
        e instanceof ApiError
          ? e.message
          : "Something went wrong while analyzing the image."
      );

      setPhase("error");

      if (e instanceof ApiError && e.code === "offline") {
        checkHealth();
      }
    }
  };

  const total = result
    ? Object.values(result.timings_ms).reduce((a, b) => a + b, 0) / 1000
    : 0;

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <StepIndicator phase={phase} />
        <ServerStatus health={health} onRetry={checkHealth} />
      </div>

      {fileError && (
        <Notice
          tone="warn"
          title="That file can't be used"
          className="mb-5"
        >
          {fileError}
        </Notice>
      )}

      <input
        ref={replaceRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];

          if (f) choose(f);

          e.target.value = "";
        }}
      />

      <AnimatePresence mode="wait">
        {phase === "idle" && (
          <motion.div key="idle" {...fade}>
            <Dropzone onFile={choose} maxMb={MAX_MB} />
          </motion.div>
        )}

        {selected &&
          (phase === "selected" ||
            phase === "processing" ||
            phase === "error") && (
            <motion.div
              key="stage"
              {...fade}
              className="panel grid grid-cols-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[minmax(0,1fr)_22rem]"
            >
              <div className="relative flex min-h-[20rem] items-center justify-center bg-paper p-5 sm:p-8 lg:min-h-[32rem]">
                <Image
                  src={selected.url}
                  alt={`Preview of ${selected.file.name}`}
                  width={selected.width}
                  height={selected.height}
                  unoptimized
                  className="max-h-[60vh] w-auto max-w-full rounded-[12px] object-contain shadow-[var(--shadow-media)]"
                />

                {phase === "processing" && (
                  <div
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    aria-hidden
                  >
                    <div className="absolute inset-x-0 h-16 animate-[scan_2.2s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-brand/20 to-transparent">
                      <div className="absolute inset-x-0 top-1/2 h-0.5 bg-brand/70" />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col border-t border-line p-5 sm:p-6 lg:border-t-0 lg:border-l">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-mint text-green-ink"
                    aria-hidden
                  >
                    <ImageIcon size={19} />
                  </span>

                  <div className="min-w-0">
                    <p
                      className="truncate text-[0.95rem] font-bold text-ink"
                      title={selected.file.name}
                    >
                      {selected.file.name}
                    </p>

                    <p className="num text-[0.8rem] text-muted">
                      {selected.file.type === "image/png" ? "PNG" : "JPEG"},{" "}
                      {selected.width} × {selected.height} px,{" "}
                      {formatBytes(selected.file.size)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex-1">
                  {phase === "selected" && (
                    <>
                      <p className="text-[0.9rem] leading-relaxed text-muted">
                        The image will be sent to your local server, which
                        runs the MobileNetV2 classifier and the OpenCV color
                        analysis.
                      </p>

                      {health.state === "ok" &&
                        !health.data.model.loaded && (
                          <Notice tone="warn" className="mt-4">
                            The classification model is not configured on
                            the server, so only the color analysis will run.
                          </Notice>
                        )}
                    </>
                  )}

                  {phase === "processing" && (
                    <div aria-live="polite">
                      <p className="mb-3 text-[0.82rem] font-bold text-muted">
                        Analyzing your image
                      </p>

                      <ProcessingStages stages={stages} />
                    </div>
                  )}

                  {phase === "error" && error && (
                    <Notice
                      tone="warn"
                      title="The analysis did not complete"
                    >
                      {error}
                    </Notice>
                  )}
                </div>

                <div className="mt-6 grid gap-2.5">
                  {phase === "processing" ? (
                    <Button
                      variant="secondary"
                      onClick={() => abortRef.current?.abort()}
                    >
                      Cancel
                    </Button>
                  ) : (
                    <>
                      <Button
                        onClick={run}
                        disabled={
                          health.state === "offline" && phase !== "error"
                        }
                      >
                        {phase === "error" ? "Try again" : "Analyze Plant"}
                      </Button>

                      <div className="grid grid-cols-2 gap-2.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => replaceRef.current?.click()}
                        >
                          Replace
                        </Button>

                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={reset}
                        >
                          Remove
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}

        {phase === "done" && result && selected && (
          <motion.div key="done" {...fade}>
            <ResultsWorkspace
              result={result}
              toolbar={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <Image
                      src={selected.url}
                      alt=""
                      width={44}
                      height={44}
                      unoptimized
                      className="h-11 w-11 shrink-0 rounded-[8px] object-cover ring-1 ring-line"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-[0.95rem] font-bold text-ink">
                        {result.image.filename}
                      </p>

                      <p className="num text-[0.8rem] text-muted">
                        {result.image.width} × {result.image.height} px,
                        {" "}analyzed in {total.toFixed(2)} s
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-2 min-[420px]:grid-cols-2 sm:flex">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => replaceRef.current?.click()}
                    >
                      Replace image
                    </Button>

                    <Button size="sm" onClick={reset}>
                      <RotateCcw size={15} aria-hidden />
                      Analyze another image
                    </Button>
                  </div>
                </div>
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StepIndicator({ phase }: { phase: Phase }) {
  const step = phase === "idle" ? 0 : phase === "done" ? 2 : 1;
  const steps = ["Upload", "Analyze", "Results"];

  return (
    <ol
      className="flex flex-wrap items-center gap-2 text-[0.84rem] font-semibold"
      aria-label="Progress"
    >
      {steps.map((s, i) => (
        <li
          key={s}
          className="flex items-center gap-2"
          aria-current={i === step ? "step" : undefined}
        >
          <span
            className={`num flex h-6 w-6 items-center justify-center rounded-full text-[0.75rem] font-bold ${
              i < step
                ? "bg-mint text-green-ink"
                : i === step
                  ? "bg-action text-white"
                  : "bg-paper text-subtle ring-1 ring-line"
            }`}
          >
            {i + 1}
          </span>

          <span className={i === step ? "text-ink" : "text-subtle"}>
            {s}
          </span>

          {i < steps.length - 1 && (
            <span
              className="mx-0.5 h-px w-4 bg-line-strong sm:mx-1 sm:w-6"
              aria-hidden
            />
          )}
        </li>
      ))}
    </ol>
  );
}

function ServerStatus({
  health,
  onRetry,
}: {
  health: Health;
  onRetry: () => void;
}) {
  const pill =
    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[0.8rem] font-semibold";

  if (health.state === "checking") {
    return (
      <span
        className={`${pill} border-line bg-paper text-muted`}
        role="status"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-subtle" />
        Connecting to analysis server
      </span>
    );
  }

  if (health.state === "offline") {
    return (
      <div className="sm:max-w-sm sm:text-right">
        <span
          className={`${pill} border-warn/30 bg-warn-bg text-warn-ink`}
          role="status"
        >
          <span className="h-2 w-2 rounded-full bg-warn" />
          Server offline

          <button
            type="button"
            onClick={onRetry}
            className="ml-1 inline-flex items-center gap-1 underline underline-offset-2"
          >
            <RefreshCw size={12} aria-hidden />
            Retry
          </button>
        </span>

        <p className="mt-1.5 text-[0.78rem] leading-relaxed text-muted">
          {health.message}
        </p>
      </div>
    );
  }

  const loaded = health.data.model.loaded;

  return (
    <div className="sm:max-w-sm sm:text-right">
      <span
        className={`${pill} ${
          loaded
            ? "border-brand/40 bg-mint text-green-ink"
            : "border-warn/30 bg-warn-bg text-warn-ink"
        }`}
        role="status"
        title={loaded ? health.data.model.file : undefined}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            loaded ? "bg-healthy" : "bg-warn"
          }`}
        />

        {loaded ? "Model ready" : "Model not configured"}
      </span>

      {!loaded && health.data.model.error && (
        <p className="mt-1.5 text-[0.78rem] leading-relaxed text-muted [overflow-wrap:anywhere]">
          {health.data.model.error}
        </p>
      )}
    </div>
  );
}
