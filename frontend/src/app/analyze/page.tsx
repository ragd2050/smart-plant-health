import type { Metadata } from "next";
import { AnalyzerWorkspace } from "@/components/analyzer/AnalyzerWorkspace";
import { PageHeader } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Analyze Plant",
  description: "Upload a basil photo for deep-learning health classification and OpenCV leaf color analysis.",
};

export default function AnalyzePage() {
  return (
    <>
      <PageHeader
        kicker="Analyze"
        title="Analyze a basil image"
        description="Upload a photo of a basil plant or leaf. The trained model classifies its health and OpenCV measures its leaf colors."
      />
      <div className="bg-white">
        <div className="container-page py-10 md:py-12">
          <AnalyzerWorkspace />
        </div>
      </div>
    </>
  );
}
