"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatINR } from "@/lib/parts";
import type { Alternatives as Alts, SpeedFor } from "@/lib/upgrades";

type Named = { slug: string; name: string };

export function Alternatives<T extends Named>({
  alternatives,
  noun,
  speedFor = "gaming",
  onChoose,
}: {
  alternatives: Alts<T>;
  noun: string;
  speedFor?: SpeedFor;
  onChoose: (slug: string) => void;
}) {
  const { upgrade, downgrade } = alternatives;
  if (!upgrade && !downgrade) return null;

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {upgrade && (
        <button
          type="button"
          onClick={() => onChoose(upgrade.part.slug)}
          className="group flex items-start gap-3 rounded-2xl border border-border bg-surface p-3.5 text-left transition-colors hover:border-ok/60 hover:bg-ok-tint"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ok-tint text-ok">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-ok">
              Best upgrade · about {upgrade.deltaPercent}% faster
            </span>
            <span className="mt-0.5 block text-sm leading-snug font-medium">{upgrade.part.name}</span>
            <span className="mt-0.5 block text-xs text-muted tabular-nums">+{formatINR(upgrade.deltaRupees)} more</span>
          </span>
        </button>
      )}
      {downgrade && (
        <button
          type="button"
          onClick={() => onChoose(downgrade.part.slug)}
          className="group flex items-start gap-3 rounded-2xl border border-border bg-surface p-3.5 text-left transition-colors hover:border-border-strong hover:bg-surface-2"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-muted">
            <ArrowDownRight className="size-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-muted">
              Save money · {downgrade.deltaPercent >= 0 ? "same speed or better" : `about ${-downgrade.deltaPercent}% slower`}
            </span>
            <span className="mt-0.5 block text-sm leading-snug font-medium">{downgrade.part.name}</span>
            <span className="mt-0.5 block text-xs text-muted tabular-nums">Save {formatINR(-downgrade.deltaRupees)}</span>
          </span>
        </button>
      )}
      <p className="text-xs text-dim sm:col-span-2">
        Speed is our estimate {speedFor === "work" ? "for editing, rendering and AI work" : "for gaming"}, from published benchmarks. Every option shown is in stock and fits the rest of your {noun === "processor" ? "build" : "parts"}.
      </p>
    </div>
  );
}
