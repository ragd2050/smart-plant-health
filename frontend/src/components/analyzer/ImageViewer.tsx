"use client";

import { ChevronsLeftRight } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";

export type ViewKey = "original" | "leaf_region" | "segmentation" | "compare";

const TABS: { key: ViewKey; label: string; caption: string }[] = [
  { key: "original", label: "Original", caption: "Your image, resized to at most 768 px on the longest side for processing." },
  { key: "leaf_region", label: "Leaf region", caption: "Detected leaf outline. Only pixels inside it are counted." },
  { key: "segmentation", label: "HSV segmentation", caption: "Each leaf pixel colored by its HSV class. Gray pixels match no range." },
  { key: "compare", label: "Compare", caption: "Drag the handle, or focus it and use the arrow keys, to compare original and segmentation." },
];

export function ImageViewer({
  images,
  alt,
  initial = "original",
}: {
  images: { original: string; leaf_region: string; segmentation: string };
  alt: string;
  initial?: ViewKey;
}) {
  const [view, setView] = useState<ViewKey>(initial);
  const [split, setSplit] = useState(50);
  const baseId = useId();
  const current = TABS.find((t) => t.key === view)!;

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
  let next: number;

  if (e.key === "ArrowRight") {
    next = (i + 1) % TABS.length;
  } else if (e.key === "ArrowLeft") {
    next = (i + TABS.length - 1) % TABS.length;
  } else if (e.key === "Home") {
    next = 0;
  } else if (e.key === "End") {
    next = TABS.length - 1;
  } else {
    return;
  }

  e.preventDefault();
  setView(TABS[next].key);
  document.getElementById(`${baseId}-tab-${TABS[next].key}`)?.focus();
};

  return (
    <div>
      <div role="tablist" aria-label="Image views" className="flex gap-1 overflow-x-auto rounded-[12px] bg-paper p-1 ring-1 ring-line">
        {TABS.map((t, i) => (
          <button
            key={t.key}
            id={`${baseId}-tab-${t.key}`}
            role="tab"
            type="button"
            aria-selected={view === t.key}
            aria-controls={`${baseId}-panel`}
            tabIndex={view === t.key ? 0 : -1}
            onClick={() => setView(t.key)}
            onKeyDown={(e) => onTabKey(e, i)}
            className="flex-1 shrink-0 rounded-[8px] px-3 py-2 text-[0.84rem] font-semibold whitespace-nowrap text-muted transition-colors hover:text-ink aria-selected:bg-white aria-selected:text-green-ink aria-selected:shadow-[var(--shadow-pop)]"
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
  id={`${baseId}-panel`}
  role="tabpanel"
  tabIndex={0}
  aria-labelledby={`${baseId}-tab-${view}`}
  className="mt-4 flex items-center justify-center overflow-hidden rounded-[12px] border border-line bg-paper"
>
        {view === "compare" ? (
          <div className="relative w-full select-none rounded-[12px] focus-within:ring-2 focus-within:ring-ink focus-within:ring-offset-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={images.segmentation} alt={`${alt}, HSV segmentation`} className="block h-auto w-full" />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images.original} alt={`${alt}, original`} className="block h-full w-full" />
            </div>
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${split}%` }}>
              <span className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-green-ink shadow-[var(--shadow-pop)]">
                <ChevronsLeftRight size={17} aria-hidden />
              </span>
            </div>
            <span className="absolute top-3 left-3 rounded-[8px] bg-white/90 px-2 py-0.5 text-[0.75rem] font-semibold text-ink shadow-[var(--shadow-pop)]">
              Original
            </span>
            <span className="absolute top-3 right-3 rounded-[8px] bg-white/90 px-2 py-0.5 text-[0.75rem] font-semibold text-ink shadow-[var(--shadow-pop)]">
              Segmentation
            </span>
            <input
  type="range"
  min={0}
  max={100}
  value={split}
  aria-label="Comparison position"
  aria-valuetext={`${split}% original visible, ${100 - split}% segmentation visible`}
  onChange={(e) => setSplit(Number(e.target.value))}
  className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
/>
            
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={images[view]} alt={`${alt}, ${current.label.toLowerCase()}`} className="block h-auto w-full" />
        )}
      </div>
      <p className="mt-2.5 text-[0.82rem] text-muted">{current.caption}</p>
    </div>
  );
}
