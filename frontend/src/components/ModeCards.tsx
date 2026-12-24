import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { MODES } from "@/lib/modes";

export function HeroModes() {
  return (
    <nav aria-label="Ways to build" className="mt-8 grid max-w-xl gap-2 sm:grid-cols-3">
      {MODES.map((m, i) => (
        <Link
          key={m.href}
          href={m.href}
          className={`group flex items-center justify-between gap-3 rounded-2xl p-3.5 ring-1 backdrop-blur transition-[background-color,translate] hover:-translate-y-0.5 sm:flex-col sm:items-start ${
            i === 0 ? "bg-white text-navy ring-white" : "bg-white/[0.07] text-white ring-white/15 hover:bg-white/[0.12]"
          }`}
        >
          <span>
            <span className={`block text-[10px] font-semibold tracking-[0.16em] uppercase ${i === 0 ? "text-brand-red" : "text-gold/80"}`}>
              {m.step}
            </span>
            <span className="mt-0.5 block font-display font-bold">{m.title}</span>
          </span>
          <span className="flex w-full items-center justify-between gap-2 max-sm:w-auto">
            <span className={`text-xs max-sm:hidden ${i === 0 ? "text-[#5f6b7a]" : "text-[#d5dde8]/70"}`}>{m.time}</span>
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full transition-colors ${
                i === 0 ? "bg-navy text-white group-hover:bg-accent group-hover:text-accent-ink" : "bg-white/10 group-hover:bg-accent group-hover:text-accent-ink"
              }`}
            >
              <ArrowUpRight className="size-3.5" aria-hidden />
            </span>
          </span>
        </Link>
      ))}
    </nav>
  );
}

export function ModeGrid() {
  return (
    <div className="grid gap-3 rounded-[28px] bg-surface-2 p-3 lg:grid-cols-3">
      {MODES.map((m, i) => {
        const dark = i === 1;
        return (
          <Link
            key={m.href}
            href={m.href}
            className={`group flex min-h-[260px] flex-col rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-1 lg:min-h-[320px] ${
              dark ? "bg-[linear-gradient(160deg,#00234c,#00183a)] text-white ring-1 ring-white/10" : "bg-surface"
            }`}
          >
            <div className="flex items-start justify-between">
              <span className={`text-[11px] font-semibold tracking-[0.16em] uppercase ${dark ? "text-gold" : "text-highlight"}`}>
                {m.step} · {m.time}
              </span>
              <span
                className={`grid size-9 place-items-center rounded-full transition-colors ${
                  dark ? "bg-white text-navy group-hover:bg-accent" : "bg-foreground text-background group-hover:bg-accent group-hover:text-accent-ink"
                }`}
              >
                <ArrowUpRight className="size-4" aria-hidden />
              </span>
            </div>
            <h2 className="mt-6 font-display text-2xl leading-tight font-bold tracking-[-0.02em]">{m.title}</h2>
            <p className={`mt-2 text-sm ${dark ? "text-white/65" : "text-muted"}`}>{m.text}</p>
            <ul className="mt-auto space-y-2 pt-6">
              {m.points.map((p) => (
                <li
                  key={p}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm ${dark ? "bg-white/[0.06] ring-1 ring-white/10" : "bg-surface-2"}`}
                >
                  <span className={`grid size-4 place-items-center rounded-full ${dark ? "bg-gold text-navy" : "bg-navy text-gold"}`}>
                    <Check className="size-2.5" strokeWidth={3.5} aria-hidden />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </Link>
        );
      })}
    </div>
  );
}
