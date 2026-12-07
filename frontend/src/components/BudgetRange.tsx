"use client";

import { formatINR } from "@/lib/parts";
import { BUDGET_MAX, BUDGET_MIN } from "@/lib/use-cases";

export type Range = { min: number; max: number };

const STEP = 5_000;
const GAP = 10_000;
const pct = (n: number) => ((n - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100;
const lakh = (n: number) => `₹${(n / 100_000).toFixed(n % 100_000 === 0 ? 0 : 2).replace(/0$/, "")}L`;

export function BudgetRange({ value, onChange, hint }: { value: Range; onChange: (r: Range) => void; hint?: string }) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="font-display text-4xl font-bold tracking-[-0.03em] tabular-nums sm:text-6xl">
          {lakh(value.min)} <span className="text-dim">–</span> {lakh(value.max)}
        </p>
        {hint && <span className="rounded-full bg-accent-tint px-2.5 py-1 text-xs font-semibold text-accent-text">{hint}</span>}
      </div>
      <p className="mt-1 text-sm text-muted tabular-nums">
        {formatINR(value.min)} to {formatINR(value.max)} for the PC, plus assembly
      </p>

      <div className="relative mt-7 h-7">
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-surface-2" />
        <div
          className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-accent"
          style={{ left: `${pct(value.min)}%`, right: `${100 - pct(value.max)}%` }}
        />
        <input
          type="range"
          aria-label="Lowest budget"
          min={BUDGET_MIN}
          max={BUDGET_MAX}
          step={STEP}
          value={value.min}
          onChange={(e) => onChange({ ...value, min: Math.min(Number(e.target.value), value.max - GAP) })}
          className="range-dual"
        />
        <input
          type="range"
          aria-label="Highest budget"
          min={BUDGET_MIN}
          max={BUDGET_MAX}
          step={STEP}
          value={value.max}
          onChange={(e) => onChange({ ...value, max: Math.max(Number(e.target.value), value.min + GAP) })}
          className="range-dual"
        />
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted tabular-nums">
        <span>{formatINR(BUDGET_MIN)}</span>
        <span>{formatINR(BUDGET_MAX)}+</span>
      </div>
    </div>
  );
}
