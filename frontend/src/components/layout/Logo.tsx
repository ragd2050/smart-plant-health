import Link from "next/link";

/** A basil leaf with its midrib, set in a rounded square. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#32A874" />
      <g transform="rotate(40 16 16)">
        <path d="M16 5.5 C 9 10, 9 21, 16 25 C 23 21, 23 10, 16 5.5 Z" fill="#FFFFFF" />
        <path d="M16 9 V 27.5" stroke="#32A874" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <circle cx="23.4" cy="8.4" r="2.2" fill="#F3C76B" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 rounded-[8px]" aria-label="Smart Plant Health Inspection, home">
      <LogoMark />
      <span className="text-[1.02rem] font-extrabold tracking-[-0.02em] text-ink">
        Smart Plant<span className="ml-1.5 hidden font-semibold text-muted xl:inline">Health Inspection</span>
      </span>
    </Link>
  );
}
