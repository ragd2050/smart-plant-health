export const SITE = {
  name: "Smart Plant Health Inspection",
  shortName: "Smart Plant",
  tagline: "Smarter Plant Health Starts Here.",
  description:
    "A computer vision platform that analyzes basil plant images with deep learning and OpenCV color analysis.",
  course: "BSCS 4388 — Computer Vision",
};

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/analyze", label: "Analyze" },
  { href: "/technology", label: "Technology" },
  { href: "/about", label: "About" },
] as const;

/** Base URL of the FastAPI backend. Set NEXT_PUBLIC_API_URL in .env.local. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
