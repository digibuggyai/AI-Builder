import type { Metadata } from "next";
import { Suspense } from "react";
import { BeginnerFlow } from "@/components/beginner/BeginnerFlow";
import { CatalogLoader } from "@/components/CatalogLoader";

export const metadata: Metadata = {
  alternates: { canonical: "/beginner" },
  title: "Build it for me (Beginner)",
  description: "Tell us what you'll use your PC for and your budget from ₹1.1 lakh. Get a complete build where every part fits, ready to pick up at our Nehru Place store.",
};

export default function BeginnerPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-6xl animate-pulse px-4 pt-8" />}>
      <CatalogLoader>{(catalog) => <BeginnerFlow catalog={catalog} />}</CatalogLoader>
    </Suspense>
  );
}
