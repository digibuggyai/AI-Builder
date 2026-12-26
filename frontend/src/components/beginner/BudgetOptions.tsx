"use client";

import { recommendBuild, toSelection, USE_CASES, type Build, type Catalog, type RecommendOptions, type UseCaseId } from "@pcb/shared";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/parts";
import { whatsappWith } from "@/lib/site";
import { BUDGET_MAX, BUDGET_MIN } from "@/lib/use-cases";

export type BudgetOption = { budget: number; total: number; build: Build };

const CANDIDATES = [BUDGET_MIN, 120_000, 130_000, 140_000, 150_000, 165_000, 180_000, 200_000, 225_000, 250_000, 275_000, 300_000, 350_000, 400_000, BUDGET_MAX];
const MAX_SHOWN = 6;

export function budgetOptions(catalog: Catalog, useCase: UseCaseId, options: RecommendOptions = {}): BudgetOption[] {
  const seen = new Set<string>();
  const found: BudgetOption[] = [];
  for (const budget of CANDIDATES) {
    const r = recommendBuild(catalog, useCase, budget, options);
    if (!r.ok) continue;
    const key = JSON.stringify(toSelection(r.build));
    if (seen.has(key)) continue;
    seen.add(key);
    found.push({ budget, total: r.totalRupees, build: r.build });
  }
  if (found.length <= MAX_SHOWN) return found;
  return Array.from({ length: MAX_SHOWN }, (_, i) => found[Math.round((i * (found.length - 1)) / (MAX_SHOWN - 1))]!);
}

function cpuShort(name: string) {
  return name.replace(/\b(Intel|AMD|Desktop|Processor|CPU|with .*)\b/gi, "").replace(/\s+/g, " ").trim();
}

function headline(build: Build) {
  const parts = [
    build.gpu ? build.gpu.chipset : "Built-in graphics",
    build.cpu ? cpuShort(build.cpu.name) : null,
    build.ram ? `${build.ram.capacityGb} GB RAM` : null,
    build.storage ? (build.storage.capacityGb >= 1000 ? `${build.storage.capacityGb / 1000} TB` : `${build.storage.capacityGb} GB`) : null,
  ];
  return parts.filter(Boolean).join(" · ");
}

function useBudgetOptions(catalog: Catalog, useCase: UseCaseId, choice: RecommendOptions): BudgetOption[] | null {
  const { platform = null, monitor = false } = choice;
  const key = `${useCase}|${platform}|${monitor}`;
  const [state, setState] = useState<{ key: string; options: BudgetOption[] } | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setState({ key, options: budgetOptions(catalog, useCase, { platform, monitor }) }), 30);
    return () => clearTimeout(t);
  }, [catalog, useCase, platform, monitor, key]);
  return state?.key === key ? state.options : null;
}

function OptionsSkeleton() {
  return (
    <div className="grid gap-2" aria-busy="true">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="h-[68px] animate-pulse rounded-2xl border border-border bg-surface" />
      ))}
    </div>
  );
}

const TIERS = ["Lowest price", "Balanced", "Faster", "Top of the range"];

const tierFor = (i: number, count: number) =>
  count === 1 ? "Our pick" : i === 0 ? TIERS[0] : i === count - 1 ? TIERS[3] : i <= (count - 1) / 2 ? TIERS[1] : TIERS[2];

type Choice = { choice: RecommendOptions };

export function BudgetOptions({ catalog, useCase, choice, onPick }: { catalog: Catalog; useCase: UseCaseId; onPick: (budget: number) => void } & Choice) {
  const options = useBudgetOptions(catalog, useCase, choice);
  if (options === null) return <OptionsSkeleton />;
  if (options.length === 0) return null;
  return <OptionList options={options} useCase={useCase} choice={choice} onPick={onPick} />;
}

function OptionList({ options, useCase, choice, onPick }: { options: BudgetOption[]; useCase: UseCaseId; onPick: (budget: number) => void } & Choice) {
  const what = [choice.platform, USE_CASES[useCase].label].filter(Boolean).join(" ");
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-dim uppercase">
          {what} PCs we can build today
        </h2>
        <span className="h-px flex-1 bg-border" />
      </div>
      <ul className="grid grid-cols-1 gap-2">
        {options.map((o, i) => {
          const tier = tierFor(i, options.length);
          return (
            <li key={o.budget}>
              <button
                type="button"
                onClick={() => onPick(o.budget)}
                className="group flex w-full items-center gap-4 rounded-2xl border border-border bg-surface px-4 py-3.5 text-left transition-colors hover:border-border-strong sm:px-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-display text-lg font-bold tabular-nums">{formatINR(o.total)}</span>
                    <span className="text-xs font-medium text-dim">{tier}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-muted">{headline(o.build)}</span>
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 transition-colors group-hover:bg-accent group-hover:text-accent-ink">
                  <ArrowRight className="size-4" aria-hidden />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-dim">
        {options.some((o) => o.build.monitor) ? "Includes the monitor" : "PC only"}, before assembly. Picking one shows every part.
      </p>
    </div>
  );
}

export function NoBuild({
  catalog,
  useCase,
  budget,
  reason,
  choice,
  onPick,
  onChangeBudget,
  onAnyPlatform,
}: {
  catalog: Catalog;
  useCase: UseCaseId;
  budget: number;
  reason: string;
  onPick: (budget: number) => void;
  onChangeBudget: () => void;
  onAnyPlatform: () => void;
} & Choice) {
  const options = useBudgetOptions(catalog, useCase, choice);
  const label = `${choice.platform ? `${choice.platform} ` : ""}${USE_CASES[useCase].label.toLowerCase()} PC${choice.monitor ? " with a monitor" : ""}`;
  const article = /^[aeiouAEIO]/.test(label) ? "an" : "a";
  const anyBrand = choice.platform ? (
    <button type="button" onClick={onAnyPlatform} className="btn-secondary rounded-xl px-4 py-2 font-medium">
      Try any processor brand
    </button>
  ) : null;

  if (options === null) {
    return (
      <div className="mx-auto max-w-xl">
        <OptionsSkeleton />
      </div>
    );
  }
  if (options.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl glass glow border blobs card-hover p-8">
        <h1 className="font-display text-2xl font-bold">We&apos;re short on parts for this one</h1>
        <p className="mt-2 text-muted">
          We don&apos;t have enough parts in the store to put together {article} {label} right now. Tell us what you need and our team will
          source the parts and send you a price list.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/get-quote" className="btn-primary rounded-xl px-4 py-2 font-medium">
            Get a quote
          </Link>
          <a href={whatsappWith(`Hi Digibuggy, I'm looking for ${article} ${label} around ${formatINR(budget)}.`)} target="_blank" rel="noopener noreferrer" className="btn-secondary rounded-xl px-4 py-2 font-medium">
            Ask on WhatsApp
          </a>
          {anyBrand}
        </div>
        <p className="mt-4 text-xs text-dim">{reason}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">
        {formatINR(budget)} doesn&apos;t cover {article} {label} yet
      </h1>
      <p className="mt-2 text-muted">
        The lowest-priced one we can build from parts in our store is {formatINR(options[0]!.total)}. Here&apos;s what each budget gets you.
      </p>
      <div className="mt-6">
        <OptionList options={options} useCase={useCase} choice={choice} onPick={onPick} />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" onClick={onChangeBudget} className="text-sm font-medium text-muted underline-offset-4 hover:text-foreground hover:underline">
          Set my own budget
        </button>
        {choice.platform && (
          <button type="button" onClick={onAnyPlatform} className="text-sm font-medium text-muted underline-offset-4 hover:text-foreground hover:underline">
            Try any processor brand
          </button>
        )}
      </div>
    </div>
  );
}
