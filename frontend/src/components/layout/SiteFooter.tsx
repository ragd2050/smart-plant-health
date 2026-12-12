import Link from "next/link";
import { NAV, SITE } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1.2fr] md:gap-12">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-[0.88rem] leading-relaxed text-muted">{SITE.description}</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-[0.82rem] font-bold text-ink">Pages</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[0.9rem]">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-muted transition-colors hover:text-green-ink">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-[0.82rem] font-bold text-ink">Academic project</h2>
          <p className="mt-3 text-[0.9rem] leading-relaxed text-muted">
            Computer Vision Final Project, {SITE.course}. A prototype for learning; it does not diagnose plant diseases.
          </p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-1 py-4 text-[0.8rem] text-subtle sm:flex-row sm:justify-between">
          <p>© 2026 {SITE.name}</p>
          <p>
            Built with Next.js, FastAPI, TensorFlow and OpenCV. Photos via{" "}
            <Link href="/about#credits" className="underline underline-offset-2 hover:text-green-ink">
              Unsplash
            </Link>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
