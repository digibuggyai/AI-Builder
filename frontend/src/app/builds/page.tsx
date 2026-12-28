import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { lakhLabel, PREBUILD_PAGES, prebuildImage, rangeFor } from "@/lib/prebuilds";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Custom PC Builds in India by Use and Budget",
  description:
    "Ready custom PC builds from Digibuggy for gaming, video editing, 3D, VFX, AI and architecture, from ₹1.1 lakh. Every build is compatibility checked, assembled in Nehru Place, Delhi, with a 3-year warranty.",
  keywords: ["custom PC build India", "PC builds by budget", "prebuilt PC Delhi", "AI PC builder", "Digibuggy builds"],
  alternates: { canonical: "/builds" },
};

export default function BuildsPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Custom PC builds by Digibuggy",
    url: `${SITE.url}/builds`,
    hasPart: PREBUILD_PAGES.map((p) => ({ "@type": "WebPage", name: p.title, url: `${SITE.url}/builds/${p.path}` })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:pb-24">
      <JsonLd data={schema} />
      <h1 className="max-w-2xl font-display text-[clamp(32px,4.4vw,54px)] leading-[1.04] font-bold tracking-[-0.02em]">
        Custom PC builds
        <span className="block text-dim">for every use and budget.</span>
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Tested builds from our Nehru Place store. Start from one, change any part in the AI PC builder, and pick it up with a {SITE.warrantyYears}-year warranty.
      </p>

      <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PREBUILD_PAGES.map((p, i) => {
          const range = rangeFor(p);
          const prices = range.builds.map((b) => b.lakh);
          return (
            <li key={p.path}>
              <Link href={`/builds/${p.path}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface transition-transform hover:-translate-y-1">
                <div className="relative aspect-4/3 overflow-hidden bg-[#0a0a0c]">
                  <Image
                    src={prebuildImage(range.slug, 0)}
                    alt={`${p.heading} by Digibuggy`}
                    fill
                    sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
                    className="object-cover object-top"
                    loading={i < 3 ? "eager" : "lazy"}
                  />
                </div>
                <div className="flex flex-1 items-start justify-between gap-3 p-5">
                  <div>
                    <h2 className="font-display text-xl font-bold tracking-tight">{p.heading}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {range.builds.length === 1 ? lakhLabel(prices[0]!) : `${lakhLabel(Math.min(...prices))} – ${lakhLabel(Math.max(...prices))}`} · {range.use}
                    </p>
                  </div>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 transition-colors group-hover:bg-accent group-hover:text-accent-ink">
                    <ArrowUpRight className="size-4" aria-hidden />
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
