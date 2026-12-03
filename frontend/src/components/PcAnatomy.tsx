"use client";

import { Check } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { clipFor, WHITE_PC, type PcPart } from "@/lib/pc-photo";
import whitePc from "../../public/builds/white.jpg";

export type PartStats = Record<PcPart, { total: number; inStock: number; brands: number }>;

const STEPS: { part: PcPart; name: string; text: string; checks: string[] }[] = [
  {
    part: "cpu",
    name: "Processor",
    text: "The brain of the PC. Its socket decides which motherboards it can go on.",
    checks: ["Socket matches the motherboard", "Memory it supports: DDR4 or DDR5", "Whether it has built-in graphics"],
  },
  {
    part: "motherboard",
    name: "Motherboard",
    text: "Connects everything. It sets the memory type, the board size and how many drives you can add.",
    checks: ["Same socket as the processor", "DDR4 or DDR5, matched to your RAM", "Board size fits inside the case"],
  },
  {
    part: "ram",
    name: "Memory",
    text: "Short-term memory for games and apps. 16 GB suits most games, 32 GB is better for editing.",
    checks: ["DDR type matches the board and CPU", "Enough slots for the sticks", "Capacity right for what you'll do"],
  },
  {
    part: "gpu",
    name: "Graphics card",
    text: "Draws every frame you see. It matters most for gaming and 3D work.",
    checks: ["Card length fits the case", "Power supply meets its recommended wattage", "Video memory suits your screen resolution"],
  },
  {
    part: "storage",
    name: "Storage",
    text: "Holds Windows, games and files. An NVMe SSD loads them in seconds.",
    checks: ["A free M.2 slot for NVMe drives", "Enough space for your games and projects"],
  },
  {
    part: "psu",
    name: "Power supply",
    text: "Feeds every part. A good one runs cool and quiet for years.",
    checks: ["About 30% spare over the build's peak draw", "At least the graphics card's recommended wattage", "80+ rated efficiency"],
  },
  {
    part: "cooler",
    name: "CPU cooler",
    text: "Keeps the processor cool under load, so it holds its full speed.",
    checks: ["Fits the processor's socket", "Rated for the CPU's heat output", "Height or radiator fits the case"],
  },
  {
    part: "case",
    name: "Case",
    text: "Holds it all together, with airflow for every part inside.",
    checks: ["Takes your motherboard size", "Room for the graphics card's length", "Space for the cooler or radiator"],
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

function Stage({ active, compact = false }: { active: number; compact?: boolean }) {
  const step = STEPS[active];
  const r = WHITE_PC.regions[step.part];
  const sizes = compact ? "112px" : "(min-width: 1024px) 560px, 100vw";

  return (
    <div className={`relative aspect-square w-full overflow-hidden bg-[#0a0a0c] ${compact ? "rounded-2xl" : "rounded-[28px]"}`}>
      <Image
        src={whitePc}
        alt={compact ? "" : `${WHITE_PC.alt}, with the ${step.name.toLowerCase()} highlighted`}
        fill
        sizes={sizes}
        className="object-cover"
        style={{ filter: "grayscale(0.75) brightness(0.32)" }}
      />
      <Image
        src={whitePc}
        alt=""
        aria-hidden
        fill
        sizes={sizes}
        className="object-cover transition-[clip-path] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{ clipPath: clipFor(r) }}
      />
      <span
        aria-hidden
        className="absolute rounded-[10px] ring-2 ring-accent transition-all duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{
          left: `${r.left}%`,
          top: `${r.top}%`,
          width: `${r.width}%`,
          height: `${r.height}%`,
          boxShadow: "0 0 0 6px rgb(232 163 23 / 0.15), 0 0 40px 4px rgb(232 163 23 / 0.35)",
        }}
      />
      {!compact && (
        <>
          <span
            className="absolute inline-flex -translate-y-full items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#15140f] shadow-lg transition-all duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
            style={{ left: `${Math.min(r.left, 62)}%`, top: `calc(${Math.max(r.top, 9)}% - 10px)` }}
          >
            <span className="tabular-nums text-[#8f8b81]">{pad(active + 1)}</span>
            {step.name}
          </span>
          <div className="absolute inset-x-5 bottom-5 flex items-center gap-3">
            <span className="font-display text-sm font-bold tabular-nums text-white">
              {pad(active + 1)}
              <span className="text-white/40"> / {pad(STEPS.length)}</span>
            </span>
            <div className="flex flex-1 gap-1">
              {STEPS.map((s, i) => (
                <span
                  key={s.part}
                  className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= active ? "bg-accent" : "bg-white/15"}`}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatLine({ stats, part }: { stats: PartStats | null; part: PcPart }) {
  const s = stats?.[part];
  if (!s || s.total === 0) return null;
  return (
    <p className="mt-5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-muted">
      <span>
        <strong className="text-foreground tabular-nums">{s.total}</strong> to choose from
      </span>
      <span aria-hidden>·</span>
      <span>
        <strong className="text-ok tabular-nums">{s.inStock}</strong> in stock
      </span>
      <span aria-hidden>·</span>
      <span>
        <strong className="text-foreground tabular-nums">{s.brands}</strong> brands
      </span>
    </p>
  );
}

export function PcAnatomy({ stats }: { stats: PartStats | null }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const el of refs.current) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="inside" aria-labelledby="inside-title" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 sm:pb-24">
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">Inside the PC</p>
        <h2 id="inside-title" className="mt-3 font-display text-[clamp(30px,3.6vw,46px)] leading-[1.05] font-bold tracking-[-0.035em]">
          Eight parts.
          <br />
          <span className="text-dim">Each one explained and checked.</span>
        </h2>
        <p className="mt-4 text-muted">Scroll through a real Digibuggy build to see what every part does and what we check before it goes in.</p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:mt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
        <ol className="lg:py-[18vh]">
          {STEPS.map((s, i) => {
            const on = i === active;
            return (
              <li
                key={s.part}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-step={i}
                className="border-b border-border py-6 first:pt-0 last:border-b-0 lg:flex lg:min-h-[64vh] lg:items-center lg:border-b-0 lg:py-0"
              >
                <div className="flex gap-4 lg:block">
                  <div className="w-24 shrink-0 sm:w-28 lg:hidden">
                    <Stage active={i} compact />
                  </div>
                  <div className={`min-w-0 transition-opacity duration-500 lg:max-w-md ${on ? "lg:opacity-100" : "lg:opacity-35"}`}>
                    <p className="font-display text-xs font-bold tabular-nums text-accent-text">
                      {pad(i + 1)} <span className="text-dim">/ {pad(STEPS.length)}</span>
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">{s.name}</h3>
                    <p className="mt-2 text-muted lg:text-lg">{s.text}</p>
                    <ul className="mt-4 hidden space-y-2 sm:block">
                      {s.checks.map((c) => (
                        <li key={c} className="flex items-start gap-2.5 text-sm">
                          <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-ok-tint text-ok">
                            <Check className="size-2.5" strokeWidth={3.5} aria-hidden />
                          </span>
                          {c}
                        </li>
                      ))}
                    </ul>
                    <StatLine stats={stats} part={s.part} />
                  </div>
                </div>
                <ul className="mt-3 space-y-1.5 sm:hidden">
                  {s.checks.map((c) => (
                    <li key={c} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-ok" strokeWidth={3} aria-hidden />
                      {c}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>

        <div className="hidden lg:block">
          <div className="sticky top-24 flex h-[calc(100svh-8rem)] items-center">
            <Stage active={active} />
          </div>
        </div>
      </div>
    </section>
  );
}
