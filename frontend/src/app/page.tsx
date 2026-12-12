import { Features, FinalCTA, Hero, HowItWorks } from "@/components/home/HomeSections";
import { photo } from "@/lib/photos.server";
import { getPreviewImages } from "@/lib/showcase";

export default function HomePage() {
  const preview = getPreviewImages();
  return (
    <>
      <Hero photo={photo("hero")} />
      <Features preview={preview} />
      <HowItWorks preview={preview} />
      <FinalCTA photo={photo("texture")} />
    </>
  );
}
