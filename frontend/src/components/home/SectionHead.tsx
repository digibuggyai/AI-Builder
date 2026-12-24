import type { ReactNode } from "react";

export function SectionHead({ id, label, meta, title, highlight, light = false }: { id?: string; label: string; meta?: ReactNode; title: ReactNode; highlight: ReactNode; light?: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.16em] uppercase">
        <span
          aria-hidden
          className={`doc-number grid h-7 min-w-9 place-items-center rounded-lg border-2 px-1.5 font-display text-xs tracking-normal tabular-nums ${light ? "border-gold text-gold" : "border-foreground text-foreground"}`}
        />
        <span className={light ? "text-gold" : "text-highlight"}>{label}</span>
        <span aria-hidden className={`h-0.5 min-w-6 flex-1 ${light ? "bg-white/25" : "bg-foreground"}`} />
        {meta && <span className={`tracking-normal normal-case max-sm:hidden ${light ? "text-[#d5dde8]/75" : "text-muted"}`}>{meta}</span>}
      </div>
      <h2 id={id} className="mt-5 font-display text-[clamp(30px,3.6vw,46px)] leading-[1.06] font-bold tracking-[-0.02em] text-balance">
        {title}
        <br />
        <span className={light ? "text-gold" : "text-highlight"}>{highlight}</span>
      </h2>
    </div>
  );
}
