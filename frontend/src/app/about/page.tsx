import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ConfusionMatrix, PerClassChart, SplitChart } from "@/components/about/AboutCharts";
import { FinalCTA } from "@/components/home/HomeSections";
import { PageHeader } from "@/components/ui/Section";
import { DATASET, EVALUATION } from "@/lib/project-data";
import { SITE } from "@/lib/site";
import { PHOTOS } from "@/lib/photos";
import { photo } from "@/lib/photos.server";

export const metadata: Metadata = {
  title: "About",
  description: "Project overview, technologies, dataset, academic context and measured results of Smart Plant Health Inspection.",
};

const TECH = [
  ["TensorFlow and Keras", "Training and running the MobileNetV2 classifier."],
  ["OpenCV and NumPy", "Leaf detection, HSV thresholds, contours and pixel counts."],
  ["FastAPI", "A local Python server that loads the model once and streams analysis progress."],
  ["Next.js and React", "This web interface, written in TypeScript."],
  ["Tailwind CSS, Recharts", "Styling and the charts on this page."],
];

const METHOD = [
  ["Curate the data", `Basil images were labelled Healthy or Unhealthy and exact duplicates were removed, leaving ${DATASET.unique} unique images.`],
  ["Split the data", "Images were divided into training, validation and test sets. The test set was not used during training."],
  ["Train the classifier", "A frozen MobileNetV2 base received a small classification head, trained with augmentation and class weights."],
  ["Evaluate", `The saved model was scored once on the ${EVALUATION.testImages} held-out test images.`],
  ["Analyze color", "Independently, an OpenCV pipeline segments each leaf in HSV space and measures green, yellow and brown pixels."],
];

const LIMITS = [
  "The classifier separates Healthy from Unhealthy only. It does not identify diseases, pests or deficiencies.",
  `${DATASET.unique} images is a small dataset. Photos taken with other cameras or in other conditions may be classified less accurately.`,
  `With ${EVALUATION.testImages} test images, each image changes accuracy by more than two percentage points.`,
  "Color percentages depend on lighting and background. Green does not prove health and yellow does not prove disease.",
  "The platform gives no treatment, watering or care recommendations.",
];

function Row({ id, title, lead, children }: { id?: string; title: string; lead?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line py-12 first:border-t-0 md:py-14">
      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14">
        <div>
          <h2 className="text-[1.5rem] leading-tight font-extrabold tracking-[-0.02em] text-ink">{title}</h2>
          {lead && <p className="mt-2 text-[0.92rem] leading-relaxed text-muted">{lead}</p>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export default function AboutPage() {
  const hero = photo("hero");
  return (
    <>
      <PageHeader
        kicker="About the project"
        title="Smart Plant Health Inspection Using Computer Vision"
        description="A Computer Vision course project that applies deep learning classification and traditional color analysis to images of basil plants."
        image={{ url: hero.url, alt: hero.alt, position: "50% 30%" }}
      />

      <div className="container-page">
        <Row title="Overview">
          <div className="grid gap-8 md:grid-cols-[1.3fr_1fr]">
            <div className="space-y-4 text-[1rem] leading-relaxed text-muted">
              <p>
                The project explores how two families of computer vision techniques read the same plant photo. A deep
                learning model judges overall appearance from labelled examples, while a rule-based pipeline measures
                leaf color pixel by pixel.
              </p>
              <p>
                Both run behind a web application, so anyone can upload a basil photo and see what each method finds,
                with the images behind every number.
              </p>
            </div>
            <dl className="divide-y divide-line border-y border-line text-[0.9rem]">
              {[
                ["Classes", "Healthy, Unhealthy"],
                ["Model", "MobileNetV2, transfer learning"],
                ["Color method", "HSV segmentation"],
                ["Runs on", "Your own computer"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-semibold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Row>

        <Row title="Purpose">
          <ul className="grid gap-x-10 gap-y-5 text-[0.95rem] leading-relaxed sm:grid-cols-2">
            {[
              ["Compare two approaches", "Show where a learned classifier and explicit color rules agree, and where they differ."],
              ["Keep results honest", "Show the images behind each number and withhold values when the evidence is weak."],
              ["Make it easy to try", "Turn a training notebook into a tool anyone can use with a single photo."],
              ["Teach the pipeline", "Document each step, from preprocessing to segmentation, for the course."],
            ].map(([t, d]) => (
              <li key={t}>
                <p className="font-bold text-ink">{t}</p>
                <p className="mt-0.5 text-muted">{d}</p>
              </li>
            ))}
          </ul>
        </Row>

        <Row title="Technologies">
          <dl className="divide-y divide-line border-y border-line">
            {TECH.map(([k, v]) => (
              <div key={k} className="grid gap-1 py-3 text-[0.92rem] sm:grid-cols-[13rem_1fr] sm:gap-6">
                <dt className="font-bold text-ink">{k}</dt>
                <dd className="text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </Row>

        <Row title="Dataset" lead={`${DATASET.name}, counted after exact duplicate removal.`}>
          <dl className="grid grid-cols-3 divide-x divide-line rounded-[12px] border border-line">
            {[
              [DATASET.unique, "Unique images"],
              [DATASET.healthy, "Healthy"],
              [DATASET.unhealthy, "Unhealthy"],
            ].map(([v, l]) => (
              <div key={l as string} className="px-4 py-4 sm:px-6">
                <dt className="text-[0.82rem] font-semibold text-muted">{l}</dt>
                <dd className="num mt-1 text-[1.75rem] leading-none font-extrabold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6">
            <h3 className="text-[0.95rem] font-bold text-ink">Images per split</h3>
            <div className="mt-3">
              <SplitChart />
            </div>
            <p className="mt-2 text-[0.82rem] leading-relaxed text-muted">
              Training counts come from the class weights in train_model.py and test counts from the confusion matrix;
              validation is the remainder. Class weights compensated for the 1 : 2 imbalance.
            </p>
          </div>
        </Row>

        <Row title="Academic context" lead={`Computer Vision Final Project, ${SITE.course}.`}>
          <ol className="relative space-y-5 border-l border-line pl-6">
            {METHOD.map(([t, d], i) => (
              <li key={t} className="relative">
                <span className="num absolute top-0 -left-[2.3rem] flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-[0.8rem] font-bold text-green-ink">
                  {i + 1}
                </span>
                <h3 className="font-bold text-ink">{t}</h3>
                <p className="mt-0.5 text-[0.92rem] leading-relaxed text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </Row>

        <Row
          id="results"
          title="Model evaluation"
          lead={`Scored once on ${EVALUATION.testImages} held-out test images. These results describe this dataset and do not guarantee accuracy on new photos.`}
        >
          <dl className="grid grid-cols-1 divide-y divide-line rounded-[12px] border border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              [EVALUATION.accuracy, "Accuracy", "36 of 45 test images correct"],
              [EVALUATION.healthyRecall, "Healthy recall", "All 15 healthy plants identified"],
              [EVALUATION.unhealthyRecall, "Unhealthy recall", "21 of 30 unhealthy plants identified"],
            ].map(([v, l, n]) => (
              <div key={l as string} className="p-5">
                <dt className="text-[0.82rem] font-semibold text-muted">{l}</dt>
                <dd>
                  <span className="num mt-1 block text-[2rem] leading-tight font-extrabold text-ink">{Math.round((v as number) * 100)}%</span>
                  <span className="mt-2 block h-1.5 rounded-full bg-paper">
                    <span className="block h-full rounded-full bg-brand" style={{ width: `${(v as number) * 100}%` }} />
                  </span>
                  <span className="mt-2 block text-[0.84rem] text-muted">{n}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 grid gap-8 xl:grid-cols-2">
            <div>
              <h3 className="text-[0.95rem] font-bold text-ink">Confusion matrix</h3>
              <p className="mt-0.5 text-[0.84rem] text-muted">Rows show the true label, columns the prediction.</p>
              <div className="mt-3">
                <ConfusionMatrix />
              </div>
              <p className="mt-3 text-[0.86rem] leading-relaxed text-muted">
                All 9 errors are unhealthy plants predicted as Healthy, so a Healthy prediction deserves more caution
                than an Unhealthy one.
              </p>
            </div>
            <div>
              <h3 className="text-[0.95rem] font-bold text-ink">Precision and recall by class</h3>
              <p className="mt-0.5 text-[0.84rem] text-muted">Derived from the confusion matrix.</p>
              <div className="mt-3">
                <PerClassChart />
              </div>
            </div>
          </div>
        </Row>

        <Row title="Limitations">
          <ul className="space-y-3">
            {LIMITS.map((l) => (
              <li key={l} className="flex gap-3 text-[0.94rem] leading-relaxed text-body">
                <span className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-sun" aria-hidden />
                {l}
              </li>
            ))}
          </ul>
        </Row>

        <Row id="credits" title="Photography credits">
          <p className="text-[0.92rem] text-muted">
            Basil photos are used under the{" "}
            <a href="https://unsplash.com/license" className="link">
              Unsplash License
            </a>
            .
          </p>
          <ul className="mt-3 space-y-1.5 text-[0.92rem]">
            {Object.values(PHOTOS).map((p) => (
              <li key={p.key}>
                <a href={p.page} className="text-body underline decoration-line-strong underline-offset-2 hover:text-green-ink">
                  Photo by {p.author} on Unsplash
                </a>
              </li>
            ))}
          </ul>
        </Row>
      </div>

      <FinalCTA photo={photo("texture")} secondary={{ href: "/technology", label: "Explore the Technology" }} />
    </>
  );
}
