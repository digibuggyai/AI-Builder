"use client";

import { ArrowRight, FileText, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { HeroLine, HeroQuote } from "@/lib/heroQuote";
import { formatINR } from "@/lib/parts";

const SHORT: Record<HeroLine["slot"], string> = {
  cpu: "CPU",
  gpu: "GPU",
  motherboard: "Board",
  ram: "RAM",
  storage: "SSD",
  cooler: "Cooler",
  psu: "PSU",
  case: "Case",
};

const KEY: HeroLine["slot"][] = ["cpu", "gpu", "motherboard", "ram", "storage"];

export function LiveQuote({ quotes }: { quotes: HeroQuote[] }) {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [held, setHeld] = useState(false);
  const panel = useId();
  const quote = quotes[index] ?? quotes[0];
  if (!quote) return null;

  const pick = (i: number) => {
    setAuto(false);
    setIndex(i);
  };
  const key = quote.lines.filter((l) => KEY.includes(l.slot));
  const rest = quote.lines.filter((l) => !KEY.includes(l.slot));

  return (
    <div
      className="relative"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <div className="relative">
        <div aria-hidden className="absolute inset-x-6 -bottom-3 h-full rounded-[20px] bg-white/15 max-sm:hidden" />
        <div aria-hidden className="absolute inset-x-3 -bottom-1.5 h-full rounded-[20px] bg-white/35 max-sm:hidden" />

        <div className="relative overflow-hidden rounded-[20px] bg-white text-[#1c2433] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.75)]">
          <div role="tablist" aria-label="Ready build" className="flex overflow-x-auto border-b border-[#e3e7ee] bg-[#f5f7fa] px-2 scrollbar-none">
            {quotes.map((q, i) => {
              const on = i === index;
              return (
                <button
                  key={q.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={panel}
                  onClick={() => pick(i)}
                  className={`relative shrink-0 px-3 py-2.5 text-xs font-semibold transition-colors ${
                    on ? "text-navy" : "text-[#5b6475] hover:text-navy"
                  }`}
                >
                  {q.tab}
                  {on && <span aria-hidden className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-navy/15" />}
                  {on && auto && (
                    <span
                      aria-hidden
                      onAnimationEnd={() => setIndex((n) => (n + 1) % quotes.length)}
                      style={{ animationPlayState: held ? "paused" : "running" }}
                      className="quote-progress absolute inset-x-2 bottom-0 h-0.5 origin-left rounded-full bg-gold"
                    />
                  )}
                  {on && !auto && <span aria-hidden className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-navy" />}
                </button>
              );
            })}
          </div>

          <article id={panel} role="tabpanel" aria-label={`${quote.name} quotation`} className="relative">
            <img
              src="/quotation/bee.png"
              alt=""
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-1/2 w-[62%] -translate-x-1/2 -translate-y-1/2 opacity-[0.04]"
            />

            <div className="relative p-5 sm:px-6">
              <header className="flex items-start justify-between gap-4">
                <img src="/brand/digibuggy-logo-dark.png" alt="Digibuggy" width={720} height={80} className="mt-1 h-[17px] w-auto sm:h-[19px]" />
                <div className="min-w-0 text-right">
                  <p className="text-[9px] font-bold tracking-[0.32em] text-navy">QUOTATION</p>
                  <p key={quote.id} className="quote-line mt-0.5 truncate font-display text-base leading-tight font-bold text-navy sm:text-lg">
                    {quote.name}
                  </p>
                  <p className="truncate text-[11px] text-[#5b6475]">{quote.range} · ready build</p>
                </div>
              </header>

              <div className="mt-4 grid grid-cols-[52px_minmax(0,1fr)_auto] gap-3 border-b-2 border-navy pb-1.5 text-[9px] font-bold tracking-[0.2em] text-navy">
                <span>PART</span>
                <span>MODEL</span>
                <span>STOCK</span>
              </div>

              <ul key={quote.id} className="divide-y divide-[#e3e7ee]">
                {key.map((line, i) => (
                  <li
                    key={line.slot}
                    style={{ animationDelay: `${i * 60}ms` }}
                    className="quote-line quote-row grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 py-[6px]"
                  >
                    <span className="text-[9.5px] font-semibold tracking-[0.14em] text-[#7a8396] uppercase">{SHORT[line.slot]}</span>
                    <span className="truncate text-[12.5px] leading-snug" title={line.name}>
                      {line.name}
                    </span>
                    <Stock inStock={line.inStock} />
                  </li>
                ))}
                <li
                  style={{ animationDelay: `${key.length * 60}ms` }}
                  className="quote-line quote-row grid grid-cols-[52px_minmax(0,1fr)] items-center gap-3 py-[6px]"
                >
                  <span className="text-[9.5px] font-semibold tracking-[0.14em] text-[#7a8396] uppercase">Plus</span>
                  <span className="truncate text-[12.5px] leading-snug text-[#5b6475]" title={rest.map((l) => l.name).join(", ")}>
                    {rest.map((l) => SHORT[l.slot]).join(", ")}, assembly and stress test
                  </span>
                </li>
              </ul>

              <div className="mt-3.5 flex items-end justify-between gap-4">
                <p className="max-w-[44%] text-[10.5px] leading-snug text-[#5b6475]">
                  {quote.live ? "Today's prices from our store sheet. Valid for 24 hours." : "Listed price. We confirm today's price on WhatsApp before you book."}
                </p>
                <div className="relative shrink-0 rounded-xl border-2 border-navy px-3.5 py-1.5 text-right sm:px-4">
                  <p className="text-[9px] font-bold tracking-[0.18em] text-navy">{quote.live ? "TODAY'S PRICE" : "LISTED PRICE"}</p>
                  <p className="text-[8px] tracking-[0.16em] text-[#5b6475]">TAX INCLUSIVE</p>
                  <Total value={quote.total} />
                </div>
              </div>
            </div>

            <Stamp key={quote.id} className="quote-stamp pointer-events-none absolute right-[38%] bottom-12 size-[64px] text-brand-red max-sm:hidden" />
          </article>
        </div>
      </div>

      <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap">
        <Link href={quote.quotation} className="btn-primary inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
          <FileText className="size-4" aria-hidden /> Get this quotation
        </Link>
        <Link
          href={quote.change}
          className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/10"
        >
          <SlidersHorizontal className="size-4" aria-hidden /> Change parts <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

function Stock({ inStock }: { inStock: boolean | null }) {
  if (inStock == null) return null;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-[10.5px] font-medium ${inStock ? "text-[#1f7a46]" : "text-[#a15c07]"}`}>
      <span className={`size-1.5 rounded-full ${inStock ? "bg-[#1f7a46]" : "bg-[#d98b1a]"}`} />
      {inStock ? "In stock" : "On order"}
    </span>
  );
}

function Total({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    const began = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / 700);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value]);

  return <p className="font-display text-xl leading-tight font-bold text-navy tabular-nums sm:text-2xl">{formatINR(shown)}</p>;
}

function Stamp({ className }: { className: string }) {
  const ring = useId();
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={className}>
      <defs>
        <path id={ring} d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="60" cy="60" r="31" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text fill="currentColor" fontSize="10" fontWeight="700" letterSpacing="1.5">
        <textPath href={`#${ring}`} textLength="266" lengthAdjust="spacing">
          DIGIBUGGY · NEHRU PLACE · DELHI ·
        </textPath>
      </text>
      <text x="60" y="61" textAnchor="middle" fill="currentColor" fontSize="22" fontWeight="800">
        18
      </text>
      <text x="60" y="74" textAnchor="middle" fill="currentColor" fontSize="7.5" fontWeight="700" letterSpacing="1.4">
        CHECKS ✓
      </text>
    </svg>
  );
}
