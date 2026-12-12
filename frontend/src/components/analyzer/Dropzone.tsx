"use client";

import { Check, ImageUp } from "lucide-react";
import { useId, useState, type DragEvent } from "react";
import { buttonClass } from "@/components/ui/Button";

export const ACCEPT = ".jpg,.jpeg,.png,image/jpeg,image/png";

const TIPS = [
  "One basil plant or leaf in the frame",
  "Even, natural light without hard shadows",
  "A plain, light background rather than soil or wood",
];

export function Dropzone({ onFile, maxMb }: { onFile: (file: File) => void; maxMb: number }) {
  const [over, setOver] = useState(false);
  const id = useId();

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div className="panel grid grid-cols-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="p-4 sm:p-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={(e) => {
  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
    setOver(false);
  }
}}
          onDrop={onDrop}
          className={`flex min-h-[21rem] flex-col items-center justify-center rounded-[12px] border-2 border-dashed px-6 py-12 text-center transition-colors ${
            over ? "border-brand bg-mint" : "border-line-strong bg-paper hover:border-brand/60"
          }`}
        >
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-[12px] transition-colors ${over ? "bg-white text-green-ink" : "bg-mint text-green-ink"}`}
            aria-hidden
          >
            <ImageUp size={26} strokeWidth={1.8} />
          </span>
          <h2 className="mt-5 text-[1.25rem] font-bold text-ink">
            {over ? "Release to upload" : "Drag and drop a basil photo here"}
          </h2>
          <p className="mt-1.5 text-[0.92rem] text-muted">JPG, JPEG or PNG, up to {maxMb} MB</p>
          <input
            id={id}
            type="file"
            accept={ACCEPT}
            className="peer sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />
          <label
            htmlFor={id}
            className={buttonClass(
              "primary",
              "md",
              "mt-6 cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand",
            )}
          >
            Choose an image
          </label>
        </div>
      </div>
      <aside className="border-t border-line p-6 lg:border-t-0 lg:border-l">
        <h3 className="text-[0.95rem] font-bold text-ink">For the clearest results</h3>
        <ul className="mt-3 space-y-2.5">
          {TIPS.map((t) => (
            <li key={t} className="flex gap-2.5 text-[0.9rem] leading-snug text-body">
              <Check size={16} strokeWidth={2.6} className="mt-0.5 shrink-0 text-brand" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-5 border-t border-line pt-4 text-[0.84rem] leading-relaxed text-muted">
          Images go to your local analysis server only and are not stored.
        </p>
      </aside>
    </div>
  );
}
