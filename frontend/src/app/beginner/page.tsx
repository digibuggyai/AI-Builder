import type { Metadata } from "next";
import { Suspense } from "react";
import { BeginnerFlow } from "@/components/beginner/BeginnerFlow";
import { CatalogLoader } from "@/components/CatalogLoader";
import { getReadyPrices } from "@/lib/readyPrices";

export const metadata: Metadata = {
  alternates: { canonical: "/beginner" },
  title: "AI PC Builder: Get a Complete Build for Your Budget",
  description: "Use the Digibuggy AI PC builder: tell us what you'll use your PC for and your budget from ₹1.1 lakh. Get a complete build where every part fits, ready to pick up at our Nehru Place store.",
};

async function Beginner() {
  const readyPrices = await getReadyPrices();
  return <CatalogLoader>{(catalog) => <BeginnerFlow catalog={catalog} readyPrices={readyPrices} />}</CatalogLoader>;
}

export default function BeginnerPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-6xl animate-pulse px-4 pt-8" />}>
      <Beginner />
    </Suspense>
  );
}
