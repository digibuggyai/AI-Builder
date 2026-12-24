import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ModeGrid } from "@/components/ModeCards";
import { QuoteForm } from "@/components/QuoteForm";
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
      <p className="text-[11px] font-semibold tracking-[0.16em] text-highlight uppercase">Get a quote</p>
      <div className="mt-3 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14">
        <div>
          <h1 className="max-w-2xl font-display text-[clamp(32px,4.4vw,54px)] leading-[1.04] font-bold tracking-[-0.02em]">
            Tell us what you need.
            <span className="block text-dim">We&apos;ll price it.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Share your budget and what the PC is for. Our build team picks compatible parts from what&apos;s in our store and sends you a full price list.
          </p>
          <div className="mt-8">
            <QuoteForm />
          </div>
        </div>

        <aside className="lg:pt-40">
          <h2 className="text-xs font-semibold tracking-[0.14em] text-dim uppercase">What happens next</h2>
          <ol className="mt-4 space-y-5">
            {[
              ["We plan the build", "A Digibuggy build expert matches parts to your use and budget, and checks they all fit."],
              ["You get a price list", `Every part with its price, plus ${formatINR(SITE.assemblyRupees)} assembly and a ${SITE.warrantyYears}-year warranty.`],
              ["Change anything", "Ask for a different graphics card, colour or cabinet. Nothing is booked until you say so."],
            ].map(([title, text], i) => (
              <li key={title} className="flex gap-3.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border text-xs font-semibold tabular-nums">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="mt-0.5 block text-sm text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-6 border-t border-border pt-5 text-sm text-muted">
            We reply {SITE.hours}. Or call <a href={SITE.phone.href} className="font-medium text-foreground">{SITE.phone.display}</a>.
          </p>
        </aside>
      </div>

      <div className="mt-20 border-t border-border pt-12">
        <h2 className="font-display text-[clamp(26px,3vw,38px)] leading-[1.05] font-bold tracking-[-0.02em]">
          Rather build it yourself?
          <span className="block text-dim">Pick how much you want to decide.</span>
        </h2>
        <p className="mt-3 max-w-2xl text-muted">Same parts, same prices, same compatibility checks. You get the price list straight away.</p>
        <div className="mt-8">
          <ModeGrid />
        </div>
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
