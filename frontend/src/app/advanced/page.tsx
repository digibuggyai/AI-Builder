import type { Metadata } from "next";
import { Suspense } from "react";
import { Builder } from "@/components/builder/Builder";
import { BuilderSkeleton } from "@/components/builder/BuilderSkeleton";
import { CatalogLoader } from "@/components/CatalogLoader";

export const metadata: Metadata = {
  alternates: { canonical: "/advanced" },
  title: "Pick every part (Advanced)",
  description: "Choose every part yourself, filter by brand, socket and price, or import a quote. Socket, memory, power and case fit are checked as you go.",
};

export default function AdvancedPage() {
  return (
    <Suspense fallback={<BuilderSkeleton />}>
      <CatalogLoader>{(catalog) => <Builder catalog={catalog} />}</CatalogLoader>
    </Suspense>
  );
}
