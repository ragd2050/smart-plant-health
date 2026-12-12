/**
 * Basil photography from Unsplash (free to use under the Unsplash License:
 * https://unsplash.com/license). Credits are shown on the About page.
 *
 * Run `npm run photos` once to download local copies into public/photos/ so
 * the site works offline; local copies are used automatically when present.
 */

export interface Photo {
  key: "hero" | "closeup" | "texture";
  src: string; // remote URL (Unsplash CDN), already sized for the layout
  local: string; // path under public/
  width: number;
  height: number;
  alt: string;
  author: string;
  page: string;
}

const CDN = "https://images.unsplash.com/photo-";

export const PHOTOS: Record<Photo["key"], Photo> = {
  hero: {
    key: "hero",
    src: `${CDN}1630081015294-05e6a3044eeb?w=1100&h=1300&fit=crop&crop=entropy&q=74&fm=jpg`,
    local: "/photos/basil-hero.jpg",
    width: 1100,
    height: 1300,
    alt: "A healthy basil plant in a terracotta pot against a white background",
    author: "No Revisions",
    page: "https://unsplash.com/photos/green-plant-on-brown-clay-pot-OTJMBOMMVCA",
  },
  closeup: {
    key: "closeup",
    src: `${CDN}1649531372108-590b04452659?w=1000&h=1000&fit=crop&q=72&fm=jpg`,
    local: "/photos/basil-closeup.jpg",
    width: 1000,
    height: 1000,
    alt: "Close-up of bright green basil leaves",
    author: "Tricia Timney",
    page: "https://unsplash.com/photos/a-close-up-of-a-green-plant-in-a-pot-MeMq46cuqpY",
  },
  texture: {
    key: "texture",
    src: `${CDN}1759543389140-38f442085f6a?w=1400&h=700&fit=crop&q=68&fm=jpg`,
    local: "/photos/basil-texture.jpg",
    width: 1400,
    height: 700,
    alt: "Top-down view of a dense cluster of fresh basil leaves",
    author: "Alex He",
    page: "https://unsplash.com/photos/a-dense-cluster-of-vibrant-green-leaves-zkOfcUGO0yQ",
  },
};
