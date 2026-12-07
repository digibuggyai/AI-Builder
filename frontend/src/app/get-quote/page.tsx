import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ModeGrid } from "@/components/ModeCards";
import { formatINR } from "@/lib/parts";
import { SITE, whatsappWith } from "@/lib/site";

export const metadata: Metadata = {
  title: "Get a Custom PC Quote Online",
  description:
    "Get a free custom PC quote from Digibuggy. Let the AI PC builder pick every part for your budget, get our pick at each step, or choose every part yourself. Live prices in rupees, 3-year warranty.",
  keywords: ["custom PC quote", "PC build quote India", "AI PC builder", "PC price list Nehru Place"],
  alternates: { canonical: "/get-quote" },
};

export default function GetQuotePage() {
  const consult = SITE.consultUrl ?? whatsappWith(`Hi Digibuggy, I'd like to book the ₹${SITE.consultRupees} expert consultation for a new PC.`);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:pb-24">
      <p className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">Get a quote</p>
      <h1 className="mt-3 max-w-2xl font-display text-[clamp(32px,4.4vw,54px)] leading-[1.04] font-bold tracking-[-0.035em]">
        How much do you
        <span className="block text-dim">want to decide?</span>
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Every mode uses the same parts, the same live prices and the same compatibility checks. At the end you get a full price list to send us on WhatsApp.
      </p>

      <div className="mt-10">
        <ModeGrid />
      </div>

      <a
        href={consult}
        target="_blank"
        rel="noopener noreferrer"
        className="group mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-surface p-5 transition-colors hover:border-border-strong sm:p-6"
      >
        <span>
          <span className="block font-display text-lg font-bold">Rather talk it through first?</span>
          <span className="block text-sm text-muted">Book a {formatINR(SITE.consultRupees)} consultation with a Digibuggy build expert.</span>
        </span>
        <span className="inline-flex items-center gap-2 text-sm font-semibold">
          Book a consultation
          <span className="grid size-8 place-items-center rounded-full bg-foreground text-background transition-colors group-hover:bg-accent group-hover:text-accent-ink">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
        </span>
      </a>

      <p className="mt-8 text-sm text-muted">
        Want to see finished builds first?{" "}
        <Link href="/builds" className="font-medium text-foreground underline-offset-4 hover:underline">
          Browse our ready builds
        </Link>
        .
      </p>
    </div>
  );
}
