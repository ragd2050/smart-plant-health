import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { ClassificationCard } from "@/components/analyzer/ClassificationCard";
import { ColorBreakdown } from "@/components/analyzer/ColorBreakdown";
import { ImageViewer } from "@/components/analyzer/ImageViewer";
import type { Classification } from "@/lib/api";
import { SEGMENT_COLORS } from "@/lib/project-data";
import type { Photo } from "@/lib/photos";
import type { PreviewImages } from "@/lib/showcase";

type ResolvedPhoto = Photo & { url: string };

/* ------------------------------------------------------------------ hero */

export function Hero({ photo }: { photo: ResolvedPhoto }) {
  return (
    <section className="bg-white">
      <div className="container-page grid items-center gap-12 py-12 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-20">
        <div className="max-w-xl">
          <p className="text-kicker">Plant health inspection for basil</p>
          <h1 className="text-display mt-4">Smarter Plant Health Starts Here.</h1>
          <p className="text-lead mt-5 max-w-md">
            Analyze basil plant health with artificial intelligence and computer vision.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/analyze">Analyze Your Plant</ButtonLink>
            <ButtonLink href="/technology" variant="secondary">
              Explore the Technology
            </ButtonLink>
          </div>
          <p className="mt-8 border-t border-line pt-5 text-[0.9rem] leading-relaxed text-muted">
            Upload a JPG or PNG photo. A MobileNetV2 classifier and an OpenCV color analysis run on your own computer,
            and you see both results side by side.
          </p>
        </div>

        <figure className="mx-auto w-full max-w-[28rem] lg:mr-0">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[16px] bg-mint shadow-[var(--shadow-media)]">
            <Image
              src={photo.url}
              alt={photo.alt}
              fill
              priority
              sizes="(min-width:1024px) 448px, 90vw"
              className="object-cover"
              unoptimized
            />
          </div>
          <figcaption className="mt-3 flex justify-between gap-4 text-[0.8rem] text-subtle">
            <span>Sweet basil, Ocimum basilicum</span>
            <span>Photo: {photo.author}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- features */

function DecisionScale() {
  return (
    <div className="rounded-[12px] border border-line bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-[0.82rem] font-semibold whitespace-nowrap text-muted">
        <span className="rounded-[6px] bg-paper px-2 py-1 text-ink">Photo 224 × 224</span>
        <ArrowRight size={14} aria-hidden />
        <span className="rounded-[6px] bg-paper px-2 py-1 text-ink">MobileNetV2</span>
        <ArrowRight size={14} aria-hidden />
        <span className="rounded-[6px] bg-mint px-2 py-1 text-green-ink">P(Unhealthy)</span>
      </div>
      <div className="mt-6" aria-hidden>
        <div className="relative h-2.5 rounded-full bg-gradient-to-r from-[#cfeedd] to-[#ffe1bf]">
          <span className="absolute top-1/2 left-1/2 h-6 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded bg-ink" />
        </div>
        <div className="num mt-2 flex justify-between text-[0.75rem] text-subtle">
          <span>0</span>
          <span className="font-semibold text-ink">0.5 threshold</span>
          <span>1</span>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 border-t border-line pt-4 text-[0.88rem]">
        <div>
          <dt className="text-muted">Below 0.5</dt>
          <dd className="font-bold text-healthy">Healthy</dd>
        </div>
        <div className="border-l border-line pl-4">
          <dt className="text-muted">0.5 or above</dt>
          <dd className="font-bold text-warn">Unhealthy</dd>
        </div>
      </dl>
    </div>
  );
}

function ColorStrip({ preview }: { preview: PreviewImages }) {
  const p = preview.percentages;
  return (
    <div className="rounded-[12px] border border-line bg-white p-5 sm:p-6">
      <div className="grid grid-cols-3 gap-2.5">
        {[
          [preview.original, "Original"],
          [preview.region, "Leaf region"],
          [preview.segmentation, "Segmentation"],
        ].map(([src, label]) => (
          <figure key={label}>
            <div className="relative aspect-square overflow-hidden rounded-[8px] bg-paper">
              <Image src={src} alt={`${label} of the ${preview.source} image`} fill sizes="140px" className="object-cover" />
            </div>
            <figcaption className="mt-1.5 text-[0.75rem] font-semibold text-muted">{label}</figcaption>
          </figure>
        ))}
      </div>
      {p && (
        <div className="mt-4 border-t border-line pt-4">
          <div className="flex h-2 overflow-hidden rounded-full bg-paper" aria-hidden>
            {(["Green", "Yellow", "Brown", "Other"] as const).map((k) => (
              <span key={k} style={{ width: `${p[k]}%`, background: SEGMENT_COLORS[k] }} />
            ))}
          </div>
          <p className="num mt-2 flex flex-wrap gap-x-4 text-[0.8rem] text-muted">
            {(["Green", "Yellow", "Brown"] as const).map((k) => (
              <span key={k}>
                {k} <b className="text-ink">{p[k].toFixed(1)}%</b>
              </span>
            ))}
          </p>
          <p className="mt-2 text-[0.75rem] text-subtle">
            Measured by the color pipeline on the {preview.source === "sample" ? "sample leaf" : "showcase photo"}.
          </p>
        </div>
      )}
    </div>
  );
}

export function Features({ preview }: { preview: PreviewImages }) {
  return (
    <section id="features" className="section border-t border-line bg-paper">
      <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-kicker">What it does</p>
          <h2 className="text-h2 mt-3">Two independent checks on every photo</h2>
          <p className="text-lead mt-3">
            A trained neural network gives an overall verdict. A transparent color pipeline shows what the leaf looks
            like. Reading them together gives you a fuller picture than either alone.
          </p>
        </div>

        <div className="divide-y divide-line border-y border-line">
          <article className="grid gap-6 py-8 md:grid-cols-[1fr_1.15fr] md:gap-10 md:py-10">
            <div>
              <h3 className="text-h3">AI Health Classification</h3>
              <p className="mt-2 text-[0.97rem] leading-relaxed text-muted">
                A MobileNetV2 network, fine-tuned on labelled basil photos, decides whether the plant looks Healthy or
                Unhealthy and reports how confident it is. The image is prepared exactly as it was during training.
              </p>
              <Link href="/technology#deep-learning" className="link mt-4 inline-flex items-center gap-1.5 text-[0.92rem]">
                How the classifier works <ArrowRight size={15} aria-hidden />
              </Link>
            </div>
            <DecisionScale />
          </article>

          <article className="grid gap-6 py-8 md:grid-cols-[1fr_1.15fr] md:gap-10 md:py-10">
            <div>
              <h3 className="text-h3">Leaf Color Analysis</h3>
              <p className="mt-2 text-[0.97rem] leading-relaxed text-muted">
                OpenCV uses HSV color segmentation to estimate the
leaf region and measure the distribution of green,
yellow and brown pixels within the detected region.
              </p>
              <Link href="/technology#computer-vision" className="link mt-4 inline-flex items-center gap-1.5 text-[0.92rem]">
                How the color analysis works <ArrowRight size={15} aria-hidden />
              </Link>
            </div>
            <ColorStrip preview={preview} />
          </article>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------- how it works + product preview */

const STEPS = [
  {
    title: "Upload a basil image",
    body: "Drop in a JPG or PNG photo of a basil plant or leaf. The file is checked before anything runs.",
  },
  {
    title: "Run the analysis",
    body: "Your local server runs the classifier and the color pipeline and reports each stage as it finishes.",
  },
  {
    title: "Explore the results",
    body: "Read the health status and confidence, compare the images and check the color percentages.",
  },
];

const ILLUSTRATIVE: Classification = {
  available: true,
  label: "Healthy",
  p_unhealthy: 0.21,
  confidence: 0.79,
  threshold: 0.5,
};

export function HowItWorks({ preview }: { preview: PreviewImages }) {
  const real = preview.classification;
  const cls: Classification = real
    ? {
        available: true,
        label: real.label,
        confidence: real.confidence,
        p_unhealthy: real.label === "Unhealthy" ? real.confidence : 1 - real.confidence,
        threshold: 0.5,
      }
    : ILLUSTRATIVE;

  return (
    <section id="how-it-works" className="section bg-white">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-kicker">How it works</p>
          <h2 className="text-h2 mt-3">From photo to results in three steps</h2>
          <p className="text-lead mt-3">No account and no cloud upload. The analysis runs on your own machine.</p>
        </div>

        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative">
              <div className="flex items-center gap-3">
                <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint text-[0.92rem] font-bold text-green-ink">
                  {i + 1}
                </span>
                {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-line-strong md:block" aria-hidden />}
              </div>
              <h3 className="text-h3 mt-4">{s.title}</h3>
              <p className="mt-1.5 max-w-xs text-[0.95rem] leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>

        {/* the results screen, built from the same components the analyzer uses */}
        <div className="mt-14 overflow-hidden rounded-[16px] border border-line bg-white shadow-[var(--shadow-media)]">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line bg-paper px-5 py-3">
            <p className="text-[0.88rem] font-bold text-ink">Results screen</p>
            <p className="text-[0.78rem] text-muted">
              {real
                ? "Real results for the showcase photo."
                : "Color values are real pipeline output for the sample leaf. Classifier values are an example."}
            </p>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[1.1fr_1fr]">
            <div className="p-5 sm:p-6 lg:border-r lg:border-line">
              <ImageViewer
                images={{ original: preview.original, leaf_region: preview.region, segmentation: preview.segmentation }}
                alt="Preview image"
                initial="compare"
              />
            </div>
            <div className="divide-y divide-line border-t border-line lg:border-t-0">
              <div className="p-5 sm:p-6">
                <p className="mb-4 text-[0.82rem] font-bold text-muted">
                  Health classification{!real && <span className="ml-2 rounded-[4px] bg-sun-soft px-1.5 py-0.5 text-[0.72rem] text-warn-ink">Example</span>}
                </p>
                <ClassificationCard data={cls} compact />
              </div>
              {preview.percentages && (
                <div className="p-5 sm:p-6">
                  <p className="mb-4 text-[0.82rem] font-bold text-muted">Leaf color analysis</p>
                  <ColorBreakdown percentages={preview.percentages} compact />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------- CTA */

export function FinalCTA({
  photo,
  secondary = { href: "/about", label: "About the project" },
}: {
  photo: ResolvedPhoto;
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="bg-white pb-16 lg:pb-20">
      <div className="container-page">
        <div className="grid overflow-hidden rounded-[16px] bg-mint md:grid-cols-[1.2fr_1fr]">
          <div className="p-8 sm:p-10 lg:p-12">
            <h2 className="text-h2">Ready to check your basil?</h2>
            <p className="mt-3 max-w-md text-muted">
              Upload a photo and get a health classification and a leaf color analysis in a few seconds.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/analyze">Analyze Your Plant</ButtonLink>
              <ButtonLink href={secondary.href} variant="secondary">
                {secondary.label}
              </ButtonLink>
            </div>
          </div>
          <div className="relative min-h-48 md:min-h-full">
            <Image src={photo.url} alt={photo.alt} fill sizes="(min-width:768px) 500px, 100vw" className="object-cover" unoptimized />
          </div>
        </div>
      </div>
    </section>
  );
}
