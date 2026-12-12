import Image from "next/image";
import type { ReactNode } from "react";

export function Section({
  id,
  tone = "white",
  children,
  className = "",
}: {
  id?: string;
  tone?: "white" | "paper" | "mint";
  children: ReactNode;
  className?: string;
}) {
  const bg = tone === "paper" ? "bg-paper" : tone === "mint" ? "bg-mint" : "bg-white";
  return (
    <section id={id} className={`section ${bg} ${className}`}>
      <div className="container-page">{children}</div>
    </section>
  );
}

export function SectionHeader({
  kicker,
  title,
  description,
  align = "center",
  action,
}: {
  kicker?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
  action?: ReactNode;
}) {
  const center = align === "center";
  return (
    <div className={`mb-10 md:mb-12 ${center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      {kicker && <p className="text-kicker">{kicker}</p>}
      <h2 className="text-h2 mt-3">{title}</h2>
      {description && <p className={`text-lead mt-3 ${center ? "mx-auto max-w-xl" : ""}`}>{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** The opening of every inner page: same structure, optional photo. */
export function PageHeader({
  kicker,
  title,
  description,
  image,
  aside,
  children,
}: {
  kicker: string;
  title: string;
  description: string;
  image?: { url: string; alt: string; position?: string };
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-line bg-paper">
      <div className={`container-page grid items-center gap-10 py-12 md:py-14 ${image ? "lg:grid-cols-[1.3fr_1fr]" : aside ? "md:grid-cols-[1fr_auto]" : ""}`}>
        <div>
          <p className="text-kicker">{kicker}</p>
          <h1 className="text-h1 mt-3 max-w-2xl">{title}</h1>
          <p className="text-lead mt-3 max-w-xl">{description}</p>
          {children}
        </div>
        {image && (
          <div className="relative hidden aspect-[3/2] overflow-hidden rounded-[16px] shadow-[var(--shadow-media)] lg:block">
            <Image src={image.url} alt={image.alt} fill sizes="440px" className="object-cover" style={{ objectPosition: image.position ?? "50% 50%" }} unoptimized />
          </div>
        )}
        {aside && <div className="md:self-end">{aside}</div>}
      </div>
    </header>
  );
}
