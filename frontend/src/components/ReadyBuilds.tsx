"use client";

import { ArrowRight, FileDown, FileText } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { formatINR } from "@/lib/parts";
import { pageForRange, PREBUILDS, prebuildImage, prebuildMessage, prebuildPdf, quotationPath, readyPrice, type ReadyPrices } from "@/lib/prebuilds";
import { whatsappWith } from "@/lib/site";

export function ReadyBuilds({ prices }: { prices: ReadyPrices | null }) {
  const [slug, setSlug] = useState(PREBUILDS[0].slug);
  const range = PREBUILDS.find((r) => r.slug === slug) ?? PREBUILDS[0];

  return (
    <section id="ready" aria-labelledby="ready-title" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 sm:pb-24">
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-highlight uppercase">Ready builds</p>
          <h2 id="ready-title" className="mt-3 font-display text-[clamp(30px,3.6vw,46px)] leading-[1.05] font-bold tracking-[-0.02em]">
            Don&apos;t want to pick parts?
            <br />
            <span className="text-highlight">Start from one of ours.</span>
          </h2>
        </div>
        <p className="max-w-xs text-muted lg:text-right">
          {PREBUILDS.reduce((n, r) => n + r.builds.length, 0)} tested builds across {PREBUILDS.length} uses. Get a quotation with today&apos;s prices, or ask us on WhatsApp.
        </p>
      </div>

      <div role="tablist" aria-label="Build type" className="-mx-4 mt-8 flex snap-x gap-2 overflow-x-auto px-4 pb-1 scrollbar-none">
        {PREBUILDS.map((r) => {
          const on = r.slug === slug;
          return (
            <button
              key={r.slug}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setSlug(r.slug)}
              className={`shrink-0 snap-start rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                on ? "bg-foreground text-background" : "bg-surface-2 text-muted hover:text-foreground"
              }`}
            >
              {r.name}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted">
          <span className="font-semibold text-foreground">{range.name}</span> · {range.use}
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Link href={`/builds/${pageForRange(range.slug)?.path ?? ""}`} className="inline-flex items-center gap-1.5 font-semibold hover:underline">
          All {range.name.toLowerCase()} builds <ArrowRight className="size-4" aria-hidden />
        </Link>
        <a
          href={prebuildPdf(range.slug)}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-1.5 font-semibold text-accent-text hover:underline"
        >
          <FileText className="size-4" aria-hidden /> Brochure (PDF)
        </a>
        </div>
      </div>

      <div role="tabpanel" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {range.builds.map((b, i) => {
          const price = readyPrice(prices, b.id, b.lakh);
          return (
            <article key={b.id} className="flex flex-col overflow-hidden rounded-3xl border border-border bg-surface">
              <div className="relative aspect-4/5 bg-[#0a0a0c]">
                <Image
                  src={prebuildImage(range.slug, i)}
                  alt={`${b.name} build with ${b.cpu} and ${b.gpu}`}
                  fill
                  sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-xl font-bold tracking-tight">{b.name}</h3>
                  <div className="text-right">
                    <p className="font-display text-xl font-bold tabular-nums">{formatINR(price.rupees)}</p>
                    <p className={`text-[11px] font-medium ${price.live ? "text-ok" : "text-dim"}`}>{price.live ? "Today's price" : "Listed price"}</p>
                  </div>
                </div>
                <dl className="mt-3 mb-5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
                  {(
                    [
                      ["CPU", b.cpu],
                      ["GPU", b.gpu],
                      ["RAM", b.ram],
                      ["SSD", b.storage],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-dim">{k}</dt>
                      <dd className="min-w-0">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto grid grid-cols-2 gap-2">
                  <Link
                    href={quotationPath(b.id)}
                    className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold"
                  >
                    <FileDown className="size-4" aria-hidden /> Quotation
                  </Link>
                  <a
                    href={whatsappWith(prebuildMessage(b, price))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1fbe5b]"
                  >
                    <WhatsAppIcon className="size-4" /> Ask us
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
