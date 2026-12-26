"use client";

import { USE_CASES, type Platform, type UseCaseId } from "@pcb/shared";
import { ArrowRight, FileDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { formatINR } from "@/lib/parts";
import { PREBUILDS, prebuildImage, prebuildMessage, quotationPath, readyPrice, type ReadyPrices } from "@/lib/prebuilds";
import { whatsappWith } from "@/lib/site";

const RANGES: Record<UseCaseId, string[]> = {
  esports: ["budget", "gaming"],
  "gaming-1080p": ["budget", "gaming"],
  "gaming-1440p": ["gaming", "white"],
  "gaming-4k": ["gaming", "white"],
  streaming: ["streaming", "gaming"],
  "video-editing": ["editing", "content"],
  "3d-design": ["3d", "vfx", "architect"],
  "ai-ml": ["ai"],
  coding: ["budget", "ai"],
  office: ["budget"],
};

const MAX_SHOWN = 6;

const shortCpu = (name: string) => name.replace(/^(AMD|Intel)\s+/i, "");

function shortGpu(name: string) {
  const chip = name.match(/\b(RTX|RX|Arc)\s?[A-Z]?\d{3,4}\b(\s(Ti|XT|Super))?/i)?.[0];
  const vram = name.match(/\b\d{1,2}GB\b/i)?.[0];
  return chip ? [chip, vram].filter(Boolean).join(" ") : name;
}

function picksFor(prices: ReadyPrices | null, useCase: UseCaseId, platform: Platform | null, budget: number) {
  const all = PREBUILDS.filter((r) => RANGES[useCase].includes(r.slug)).flatMap((range) =>
    range.builds.map((build, index) => ({ range, build, index, price: readyPrice(prices, build.id, build.lakh) })),
  );
  const fits = platform ? all.filter((p) => p.build.cpu.toLowerCase().startsWith(platform.toLowerCase())) : all;
  const nearest = [...fits].sort((a, b) => Math.abs(a.price.rupees - budget) - Math.abs(b.price.rupees - budget)).slice(0, MAX_SHOWN);
  const closest = nearest[0]?.build.id ?? null;
  return { picks: [...nearest].sort((a, b) => a.price.rupees - b.price.rupees), closest };
}

export function ReadyPicks({
  prices,
  useCase,
  platform,
  budget,
  wide = false,
  className = "",
}: {
  prices: ReadyPrices | null;
  useCase: UseCaseId;
  platform: Platform | null;
  budget: number;
  wide?: boolean;
  className?: string;
}) {
  const { picks, closest } = picksFor(prices, useCase, platform, budget);
  if (picks.length === 0) return null;
  const label = USE_CASES[useCase].label.toLowerCase();

  return (
    <section aria-labelledby="ready-picks-title" className={className}>
      <div className="mb-1 flex items-center gap-3">
        <h2 id="ready-picks-title" className="text-xs font-semibold tracking-[0.14em] text-dim uppercase">
          Or pick a ready build
        </h2>
        <span className="h-px flex-1 bg-border" />
        <Link href="/#ready" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-text hover:underline">
          See all <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <p className="mb-3 text-sm text-muted">
        Builds from our range that suit {label}{platform ? ` on ${platform}` : ""}. Each one is tested before it leaves the store.
      </p>
      <ul className={`grid grid-cols-1 gap-2 ${wide ? "md:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"}`}>
        {picks.map(({ range, build, index, price }) => (
          <li key={build.id}>
            <article className="flex h-full gap-3 rounded-2xl border border-border bg-surface p-3">
              <div className="relative h-24 w-[77px] shrink-0 overflow-hidden rounded-xl bg-[#0a0a0c]">
                <Image src={prebuildImage(range.slug, index)} alt={`${build.name} build`} fill sizes="77px" className="object-cover" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display leading-tight font-bold">{build.name}</h3>
                  {build.id === closest && (
                    <span className="shrink-0 rounded-full bg-accent-tint px-2 py-0.5 text-[10px] font-semibold text-accent-text">Near your budget</span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {shortCpu(build.cpu)} · {shortGpu(build.gpu)}
                </p>
                <p className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display font-bold tabular-nums">{formatINR(price.rupees)}</span>
                  <span className={`text-[11px] font-medium ${price.live ? "text-ok" : "text-dim"}`}>{price.live ? "today" : "listed"}</span>
                </p>
                <div className="mt-auto flex gap-2 pt-2">
                  <Link
                    href={quotationPath(build.id)}
                    className="btn-secondary inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <FileDown className="size-3.5" aria-hidden /> Quotation
                  </Link>
                  <a
                    href={whatsappWith(prebuildMessage(build, price))}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Ask about the ${build.name} on WhatsApp`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1fbe5b]"
                  >
                    <WhatsAppIcon className="size-3.5" /> Ask
                  </a>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
