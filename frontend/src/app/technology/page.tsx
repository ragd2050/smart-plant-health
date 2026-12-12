import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { FinalCTA } from "@/components/home/HomeSections";
import { PageHeader } from "@/components/ui/Section";
import { HSV_RANGES, MODEL, SEGMENT_COLORS } from "@/lib/project-data";
import { getPreviewImages } from "@/lib/showcase";
import { photo } from "@/lib/photos.server";

export const metadata: Metadata = {
  title: "Technology",
  description: "How computer vision, MobileNetV2 transfer learning and OpenCV HSV segmentation analyze basil images.",
};

const TOC = [
  ["computer-vision", "Computer vision"],
  ["deep-learning", "Deep learning"],
  ["mobilenetv2", "MobileNetV2"],
  ["opencv", "OpenCV"],
  ["hsv", "HSV color space"],
  ["segmentation", "Image segmentation"],
  ["comparison", "Comparing the methods"],
] as const;

function Topic({ id, title, intro, children }: { id: string; title: string; intro: ReactNode; children?: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line py-12 first:border-t-0 first:pt-0 md:py-14">
      <h2 className="text-h2">{title}</h2>
      <div className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-muted">{intro}</div>
      {children && <div className="mt-8">{children}</div>}
    </section>
  );
}

function Node({ title, detail, tone = "plain" }: { title: string; detail?: string; tone?: "plain" | "green" | "sun" }) {
  const bg = tone === "green" ? "bg-mint border-brand/30" : tone === "sun" ? "bg-sun-soft border-sun/60" : "bg-white border-line";
  return (
    <div className={`rounded-[8px] border px-4 py-3 ${bg}`}>
      <p className="text-[0.9rem] font-bold text-ink">{title}</p>
      {detail && <p className="num mt-0.5 text-[0.8rem] text-muted">{detail}</p>}
    </div>
  );
}

export default function TechnologyPage() {
  const img = getPreviewImages();
  const headerPhoto = photo("closeup");
  const sampleWord = img.source === "showcase" ? "showcase photo" : "sample leaf";

  return (
    <>
      <PageHeader
        kicker="Technology"
        title="How Smart Plant reads a basil photo"
        description="Two independent methods examine every image: a deep learning classifier trained on basil photos, and a rule-based color analysis built with OpenCV."
        image={{ url: headerPhoto.url, alt: headerPhoto.alt }}
      />

      <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-[0.8rem] font-bold text-ink">On this page</p>
          <ul className="mt-3 flex flex-wrap gap-2 lg:block lg:space-y-0.5 lg:border-l lg:border-line">
            {TOC.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="block rounded-[8px] border border-line px-3 py-1.5 text-[0.88rem] font-semibold text-muted transition-colors hover:border-brand hover:text-green-ink lg:-ml-px lg:rounded-none lg:border-0 lg:border-l-2 lg:border-transparent lg:py-1.5 lg:pl-4 lg:hover:border-brand"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          <Topic
            id="computer-vision"
            title="Computer vision"
            intro={
              <p>
                Computer vision is the field of getting useful information out of images. Smart Plant sends each upload
                down two separate paths. One learns from examples, the other follows explicit color rules, and the
                results are shown together so you can compare them.
              </p>
            }
          >
            <div className="rounded-[12px] border border-line bg-paper p-5 sm:p-7" role="img" aria-label="Diagram: the uploaded photo goes to a deep learning path and a color analysis path, and both feed the results screen.">
              <div className="mx-auto max-w-xs">
                <Node title="Your basil photo" detail="JPG or PNG, checked on upload" />
              </div>
              <div className="flex justify-center py-2 text-subtle" aria-hidden>
                <ArrowDown size={18} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Node tone="green" title="Deep learning path" detail="TensorFlow, MobileNetV2" />
                  <Node title="Resize to 224 × 224" />
                  <Node title="Healthy or Unhealthy" detail="with a confidence score" />
                </div>
                <div className="space-y-2">
                  <Node tone="sun" title="Color analysis path" detail="OpenCV, NumPy" />
                  <Node title="Find leaf, convert to HSV" />
                  <Node title="Green, yellow, brown" detail="as a share of leaf pixels" />
                </div>
              </div>
              <div className="flex justify-center py-2 text-subtle" aria-hidden>
                <ArrowDown size={18} />
              </div>
              <div className="mx-auto max-w-xs">
                <Node title="Results screen" detail="both methods, side by side" />
              </div>
            </div>
          </Topic>

          <Topic
            id="deep-learning"
            title="Deep learning"
            intro={
              <p>
                A deep learning model is a neural network that learns visual patterns from labelled examples instead of
                hand-written rules. Here it learned what Healthy and Unhealthy basil photos tend to look like, and for a
                new photo it outputs one number: the probability that the plant is unhealthy.
              </p>
            }
          >
            <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
              <dl className="divide-y divide-line rounded-[12px] border border-line text-[0.92rem]">
                {[
                  ["Library", "TensorFlow and Keras"],
                  ["Training data", "Labelled basil photos, two classes"],
                  ["Output", "P(Unhealthy), from 0 to 1"],
                  ["Decision rule", "0.5 or above means Unhealthy"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="rounded-[12px] border border-line p-5">
                <p className="text-[0.85rem] font-bold text-ink">Reading the output</p>
                <div className="mt-5" aria-hidden>
                  <div className="relative h-2.5 rounded-full bg-gradient-to-r from-[#cfeedd] to-[#ffe1bf]">
                    <span className="absolute top-1/2 left-1/2 h-6 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded bg-ink" />
                  </div>
                  <div className="num mt-2 flex justify-between text-[0.75rem] text-subtle">
                    <span>0</span>
                    <span className="font-semibold text-ink">0.5</span>
                    <span>1</span>
                  </div>
                </div>
                <p className="mt-4 text-[0.88rem] leading-relaxed text-muted">
                  Confidence is the probability of the predicted class. It is the model&apos;s own score, not a
                  validated certainty, and the model does not name a disease or a cause.
                </p>
              </div>
            </div>
          </Topic>

          <Topic
            id="mobilenetv2"
            title="MobileNetV2"
            intro={
              <p>
                MobileNetV2 is a compact convolutional network designed to run on phones. Its weights, learned from more
                than a million ImageNet photos, are kept frozen. Only a small head was trained on basil images, a
                technique called transfer learning that suits a dataset of a few hundred photos.
              </p>
            }
          >
            <ol className="flex flex-col gap-2 lg:flex-row lg:items-stretch" aria-label="Network layers, from input to output">
              {MODEL.layers.map((l, i) => (
                <li key={l.name} className="flex flex-col items-stretch gap-2 lg:flex-1 lg:flex-row lg:items-center">
                  <div
                    className={`flex-1 rounded-[8px] border px-3.5 py-3 ${
                      l.name === "MobileNetV2 base" ? "border-brand/30 bg-mint" : l.name.startsWith("Dense") ? "border-sun/60 bg-sun-soft" : "border-line bg-white"
                    }`}
                  >
                    <p className="text-[0.85rem] leading-snug font-bold text-ink">{l.name}</p>
                    <p className="num mt-1 text-[0.78rem] text-muted">{l.shape}</p>
                  </div>
                  {i < MODEL.layers.length - 1 && (
                    <>
                      <ArrowDown size={16} className="mx-auto shrink-0 text-subtle lg:hidden" aria-hidden />
                      <ArrowRight size={16} className="hidden shrink-0 text-subtle lg:block" aria-hidden />
                    </>
                  )}
                </li>
              ))}
            </ol>
            <dl className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {MODEL.layers.map((l) => (
                <div key={l.name}>
                  <dt className="text-[0.88rem] font-bold text-ink">{l.name}</dt>
                  <dd className="mt-0.5 text-[0.88rem] leading-relaxed text-muted">{l.note}</dd>
                </div>
              ))}
            </dl>
          </Topic>

          <Topic
            id="opencv"
            title="OpenCV"
            intro={
              <p>
                OpenCV is an open-source computer vision library. The color analysis uses it to find the leaf and
                measure its colors in four steps. The images below are real output of the pipeline on the {sampleWord}.
              </p>
            }
          >
            <ol className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { src: img.original, title: "Prepare", body: "Resize to at most 768 px, blur lightly, convert BGR to HSV." },
                { src: img.mask, title: "Threshold", body: "cv2.inRange keeps pixels inside the color ranges." },
                { src: img.region, title: "Find the leaf", body: "Morphology cleans the mask; contours outline each leaf." },
                { src: img.segmentation, title: "Count", body: "Each leaf pixel is labelled by its range and counted." },
              ].map((s, i) => (
                <li key={s.title}>
                  <div className="relative aspect-square overflow-hidden rounded-[12px] border border-line bg-paper">
                    <Image src={s.src} alt={`${s.title} step on the ${sampleWord}`} fill sizes="(min-width:1024px) 220px, 45vw" className="object-cover" />
                  </div>
                  <p className="mt-3 text-[0.92rem] font-bold text-ink">
                    <span className="num mr-1.5 text-green-ink">{i + 1}.</span>
                    {s.title}
                  </p>
                  <p className="mt-0.5 text-[0.85rem] leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </Topic>

          <Topic
            id="hsv"
            title="HSV color space"
            intro={
              <p>
                HSV describes a pixel by hue (which color), saturation (how vivid) and value (how bright). Because hue is
                separate from brightness, a range of hues still matches a leaf in partial shade, which is much harder to
                achieve with RGB values. OpenCV stores hue as 0 to 179, half of the usual 360 degrees.
              </p>
            }
          >
            <div className="rounded-[12px] border border-line p-5 sm:p-6">
              <p className="text-[0.85rem] font-bold text-ink">Hue ranges used for each class</p>
              <div className="mt-5" aria-hidden>
                <div className="relative h-8">
                  {[
                    { name: "Brown", from: 5, to: 19 },
                    { name: "Yellow", from: 20, to: 35 },
                    { name: "Green", from: 36, to: 86 },
                  ].map((b) => (
                    <span
                      key={b.name}
                      className="absolute bottom-1 border-b-[3px] pb-1 text-center text-[0.72rem] font-bold"
                      style={{
                        left: `${(b.from / 179) * 100}%`,
                        width: `${((b.to - b.from + 1) / 179) * 100}%`,
                        borderColor: SEGMENT_COLORS[b.name as keyof typeof SEGMENT_COLORS],
                        color: SEGMENT_COLORS[b.name as keyof typeof SEGMENT_COLORS],
                      }}
                    >
                      {b.name}
                    </span>
                  ))}
                </div>
                <div
                  className="h-3.5 rounded-full"
                  style={{ background: "linear-gradient(90deg,#d94b3b,#e0a43a,#d8d23c,#5fbf4f,#3dbfa4,#3c8ed9,#5b52d6,#b24fcf,#d94b3b)" }}
                />
                <div className="num mt-1.5 flex justify-between text-[0.72rem] font-semibold text-subtle">
                  <span>H 0</span>
                  <span>90</span>
                  <span>179</span>
                </div>
              </div>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[28rem] text-left text-[0.88rem]">
                  <caption className="sr-only">HSV threshold ranges</caption>
                  <thead>
                    <tr className="border-b border-line text-[0.78rem] text-muted">
                      <th className="py-2 pr-3 font-bold">Class</th>
                      <th className="px-3 py-2 font-bold">Hue</th>
                      <th className="px-3 py-2 font-bold">Saturation</th>
                      <th className="py-2 pl-3 font-bold">Value</th>
                    </tr>
                  </thead>
                  <tbody className="num divide-y divide-line">
                    {HSV_RANGES.map((r, i) => (
                      <tr key={i}>
                        <td className="py-2.5 pr-3 font-semibold text-ink">
                          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: SEGMENT_COLORS[r.name] }} />
                          {r.name}
                          {"note" in r && <span className="ml-1 text-[0.78rem] font-medium text-muted">(dark)</span>}
                        </td>
                        <td className="px-3 py-2.5">{r.h[0]}–{r.h[1]}</td>
                        <td className="px-3 py-2.5">{r.s[0]}–{r.s[1]}</td>
                        <td className="py-2.5 pl-3">{r.v[0]}–{r.v[1]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Topic>

          <Topic
            id="segmentation"
            title="Image segmentation"
            intro={
              <p>
                Segmentation means assigning every pixel to a class. Inside the detected leaf, each pixel becomes green,
                yellow, brown or other, in that order of priority, and the percentages are shares of the leaf pixels
                only, never of the background.
              </p>
            }
          >
            <div className="grid items-start gap-6 md:grid-cols-[1fr_1fr]">
              <figure>
                <div className="relative aspect-square overflow-hidden rounded-[12px] border border-line bg-paper">
                  <Image src={img.segmentation} alt={`Segmentation of the ${sampleWord}`} fill sizes="(min-width:768px) 380px, 90vw" className="object-cover" />
                </div>
                <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.82rem] text-muted">
                  {(["Green", "Yellow", "Brown", "Other"] as const).map((k) => (
                    <span key={k} className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: SEGMENT_COLORS[k] }} aria-hidden />
                      {k}
                      {img.percentages && <b className="num text-ink">{img.percentages[k].toFixed(1)}%</b>}
                    </span>
                  ))}
                </figcaption>
              </figure>
              <ul className="divide-y divide-line rounded-[12px] border border-line text-[0.9rem]">
                {[
                  ["Priority", "A pixel matching more than one range takes the first of green, yellow, brown."],
                  ["Leaf only", "Pixels outside the detected leaf contours are ignored."],
                  ["Other", "Leaf pixels that match no range, such as glare or deep shadow."],
                  ["Reliability", "If too little leaf is found, or too much is unclassified, the percentages are withheld instead of shown."],
                ].map(([k, v]) => (
                  <li key={k} className="px-4 py-3">
                    <p className="font-bold text-ink">{k}</p>
                    <p className="mt-0.5 leading-relaxed text-muted">{v}</p>
                  </li>
                ))}
              </ul>
            </div>
          </Topic>

          <Topic id="comparison" title="Comparing the methods" intro={<p>Each method answers a different question, so they can disagree.</p>}>
            <div className="overflow-x-auto rounded-[12px] border border-line">
              <table className="w-full min-w-[36rem] text-left text-[0.9rem]">
                <thead>
                  <tr className="border-b border-line bg-paper text-[0.85rem] text-ink">
                    <th className="w-[22%] px-5 py-3" />
                    <th className="px-5 py-3 font-bold">Deep learning</th>
                    <th className="px-5 py-3 font-bold">Color analysis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[
                    ["Question", "Does it look like the Healthy or Unhealthy training photos?", "How much of the visible leaf is green, yellow or brown?"],
                    ["Output", "A label and a probability", "Leaf mask, segmentation and percentages"],
                    ["Learns from data", "Yes, from labelled basil images", "No, thresholds are set by hand"],
                    ["Explainability", "Low: features are learned", "High: every pixel can be traced"],
                    ["Main limitation", "Small dataset; may not generalize", "Sensitive to lighting and background"],
                  ].map(([k, a, b]) => (
                    <tr key={k} className="align-top">
                      <th scope="row" className="px-5 py-3.5 font-bold text-ink">{k}</th>
                      <td className="px-5 py-3.5 text-muted">{a}</td>
                      <td className="px-5 py-3.5 text-muted">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Topic>
        </div>
      </div>

      <FinalCTA photo={photo("texture")} />
    </>
  );
}
