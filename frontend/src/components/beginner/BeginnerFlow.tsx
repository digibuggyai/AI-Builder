"use client";

import {
  USE_CASE_IDS,
  USE_CASES,
  CATEGORIES,
  checkBuild,
  estimateWattage,
  resolveSelection,
  toSelection,
  type Build,
  type Catalog,
  type Category,
  type Issue,
  type PartBase,
  type Platform,
  type RecommendOptions,
  type UseCaseId,
} from "@pcb/shared";
import { ArrowLeft, ArrowRight, Check, Download, Link2, RotateCcw, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BudgetInput } from "@/components/BudgetInput";
import { BudgetOptions, NoBuild } from "@/components/beginner/BudgetOptions";
import { ReadyPicks } from "@/components/beginner/ReadyPicks";
import { BuildList } from "@/components/BuildList";
import { PartPicker } from "@/components/builder/PartPicker";
import { BuildStage } from "@/components/stage/BuildStage";
import { UseCasePicker } from "@/components/UseCasePicker";
import { requestRecommendation } from "@/lib/api";
import { CATEGORY_META, formatINR, priceSummary, quotePath } from "@/lib/parts";
import type { ReadyPrices } from "@/lib/prebuilds";
import { openWhatsApp, SITE } from "@/lib/site";
import { copyText, toast } from "@/lib/toast";
import { BUDGET_MAX, BUDGET_MIN, DEFAULT_BUDGET } from "@/lib/use-cases";
import { ReadyToBuild } from "@/components/BuildDecision";

type Step = "use" | "budget" | "result";

type Result =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "none"; reason: string; cheapest: number | null }
  | { status: "ok"; build: Build; issues: Issue[]; total: number };

const ACTION =
  "group inline-flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-2 py-3 text-xs font-semibold text-foreground shadow-sm transition-colors hover:border-accent hover:bg-accent-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm";

const clamp = (n: number) => Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, Math.round(n / 5_000) * 5_000));

function notesFor(build: Build, useCase: UseCaseId): Partial<Record<Category, string>> {
  const label = USE_CASES[useCase].label.toLowerCase();
  const notes: Partial<Record<Category, string>> = {};
  if (build.gpu) notes.gpu = `The fastest graphics card that fit your budget for ${label}.`;
  if (build.cpu) notes.cpu = build.gpu ? "Strong enough to keep up with the graphics card." : "Has graphics built in, so you don't need a graphics card.";
  if (build.ram) notes.ram = `${build.ram.capacityGb} GB is right for ${label}.`;
  if (build.psu) notes.psu = "Leaves room to spare, so it runs cool and quiet.";
  const m = build.monitor;
  if (m) {
    const spec = [m.widthPx && m.heightPx ? `${m.widthPx}×${m.heightPx}` : null, m.refreshHz ? `${m.refreshHz} Hz` : null].filter(Boolean).join(" at ");
    notes.monitor = spec ? `${spec}, picked for ${label}.` : `Picked for ${label}.`;
  }
  return notes;
}

const PLATFORM_PARAM: Record<string, Platform> = { intel: "Intel", amd: "AMD" };

const PLATFORM_HINT: Record<Platform | "any", string> = {
  any: "We pick whichever gives you more speed for the money today.",
  Intel: "Intel Core processors on Intel motherboards.",
  AMD: "AMD Ryzen processors on AMD motherboards.",
};

const CHOICE =
  "rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const choiceState = (on: boolean) => (on ? "border-accent bg-accent-tint text-foreground" : "border-border text-muted hover:border-border-strong hover:text-foreground");

function Choices({
  platform,
  monitor,
  monitorsListed,
  useCase,
  onPlatform,
  onMonitor,
}: {
  platform: Platform | null;
  monitor: boolean;
  monitorsListed: boolean;
  useCase: UseCaseId;
  onPlatform: (p: Platform | null) => void;
  onMonitor: (on: boolean) => void;
}) {
  const label = USE_CASES[useCase].label.toLowerCase();
  return (
    <div className="mt-4 grid grid-cols-1 gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <fieldset>
        <legend className="text-sm font-semibold">Processor brand</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {([null, "Intel", "AMD"] as const).map((p) => (
            <button key={p ?? "any"} type="button" aria-pressed={platform === p} onClick={() => onPlatform(p)} className={`${CHOICE} ${choiceState(platform === p)}`}>
              {p ?? "Any"}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted">{PLATFORM_HINT[platform ?? "any"]}</p>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-semibold">
          Monitor <span className="font-normal text-muted">(optional)</span>
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={!monitor} onClick={() => onMonitor(false)} className={`${CHOICE} ${choiceState(!monitor)}`}>
            Just the PC
          </button>
          <button type="button" aria-pressed={monitor} onClick={() => onMonitor(true)} className={`${CHOICE} ${choiceState(monitor)}`}>
            Add a monitor
          </button>
        </div>
        <p className="mt-1.5 text-xs text-muted">
          {!monitor
            ? "Already have a monitor? Leave this as it is."
            : monitorsListed
              ? `Your budget now covers the PC and a monitor that suits ${label}.`
              : "Monitors aren't on our live price list yet. We'll build the PC to your budget and add a monitor to your quote when you message us."}
        </p>
      </fieldset>
    </div>
  );
}

export function BeginnerFlow({ catalog, readyPrices }: { catalog: Catalog; readyPrices: ReadyPrices | null }) {
  const params = useSearchParams();
  const fromUrl = USE_CASE_IDS.find((id) => id === params.get("use")) ?? null;
  const budgetFromUrl = Number(params.get("budget"));
  const monitorsListed = catalog.monitor.some((m) => m.priceRupees != null);

  const [useCase, setUseCase] = useState<UseCaseId | null>(fromUrl);
  const [budget, setBudget] = useState(clamp(budgetFromUrl || (fromUrl ? DEFAULT_BUDGET[fromUrl] : 125_000)));
  const [step, setStep] = useState<Step>(fromUrl && budgetFromUrl ? "result" : "use");
  const [platform, setPlatform] = useState<Platform | null>(PLATFORM_PARAM[params.get("cpu") ?? ""] ?? null);
  const [monitor, setMonitor] = useState(params.get("monitor") === "1");
  const [result, setResult] = useState<Result>({ status: "idle" });
  const started = useRef(false);
  const choice: RecommendOptions = { platform, monitor };

  async function run(use: UseCaseId, rupees: number, options: RecommendOptions = choice) {
    setStep("result");
    setResult({ status: "loading" });
    const query = new URLSearchParams({ use, budget: String(rupees) });
    if (options.platform) query.set("cpu", options.platform.toLowerCase());
    if (options.monitor) query.set("monitor", "1");
    window.history.replaceState(null, "", `?${query}`);
    try {
      const res = await requestRecommendation(use, rupees, options);
      if (!res.ok) {
        setResult({ status: "none", reason: res.reason, cheapest: res.cheapestRupees });
        return;
      }
      const { build } = resolveSelection(catalog, res.parts);
      setResult({ status: "ok", build, issues: res.issues, total: res.totalRupees });
    } catch (err) {
      setResult({ status: "error", message: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  useEffect(() => {
    if (started.current || step !== "result" || !useCase) return;
    started.current = true;
    void run(useCase, budget);
  });

  function restart() {
    setStep("use");
    setResult({ status: "idle" });
    window.history.replaceState(null, "", window.location.pathname);
  }

  const copyLink = () => copyText(window.location.href);

  const stepNumber = step === "use" ? 1 : step === "budget" ? 2 : 3;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20 sm:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <p className="text-sm font-semibold">
          Beginner <span className="font-normal text-muted">· Build it for me</span>
        </p>
        <ol className="flex items-center gap-2 tabular-nums text-xs text-muted" aria-label="Progress">
          {["Use", "Budget", "Your PC"].map((name, i) => (
            <li key={name} className="flex items-center gap-2">
              <span
                className={`grid size-5 place-items-center rounded-full ${
                  i + 1 < stepNumber ? "bg-accent text-accent-ink" : i + 1 === stepNumber ? "border border-accent text-accent-text" : "border border-border"
                }`}
              >
                {i + 1 < stepNumber ? <Check className="size-3" aria-hidden /> : i + 1}
              </span>
              <span className={i + 1 === stepNumber ? "text-foreground" : ""}>{name}</span>
              {i < 2 && <span className="h-px w-5 bg-border" aria-hidden />}
            </li>
          ))}
        </ol>
      </div>

      {step === "use" && (
        <section key="use" className="step-in mx-auto mt-8 max-w-6xl sm:mt-10">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">What will you mostly <em>use it for?</em></h1>
          <p className="mt-2 text-muted">Pick the closest one. It decides which parts matter most.</p>
          <div className="mt-8">
            <UseCasePicker
              value={useCase}
              onChange={(id) => {
                setUseCase(id);
                setBudget(DEFAULT_BUDGET[id]);
                setStep("budget");
              }}
            />
          </div>
        </section>
      )}

      {step === "budget" && useCase && (
        <section key="budget" className="step-in mx-auto mt-8 max-w-2xl sm:mt-10">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">How much do you <em>want to spend?</em></h1>
          <p className="mt-2 text-muted">
            For a {USE_CASES[useCase].label.toLowerCase()} PC.{" "}
            {monitor && monitorsListed ? "The PC and a monitor. Keyboard and mouse aren't included." : "Just the PC: keyboard and mouse aren't included."}
          </p>
          <div className="mt-8 rounded-2xl glass glow border blobs card-hover p-5 sm:mt-10 sm:p-8">
            <BudgetInput value={budget} onChange={setBudget} />
          </div>
          <Choices
            platform={platform}
            monitor={monitor}
            monitorsListed={monitorsListed}
            useCase={useCase}
            onPlatform={setPlatform}
            onMonitor={setMonitor}
          />
          <div className="mt-8">
            <BudgetOptions
              catalog={catalog}
              useCase={useCase}
              choice={choice}
              onPick={(b) => {
                setBudget(b);
                void run(useCase, b);
              }}
            />
          </div>
          <div className="mt-8 flex items-center justify-between">
            <button type="button" onClick={() => setStep("use")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden /> Change use
            </button>
            <button type="button" onClick={() => run(useCase, budget)} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 font-medium">
              Build my PC <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
          <ReadyPicks prices={readyPrices} useCase={useCase} platform={platform} budget={budget} className="mt-14 border-t border-border pt-8" />
        </section>
      )}

      {step === "result" && useCase && (
        <section key="result" className="step-in mt-8">
          {result.status === "loading" || result.status === "idle" ? (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true">
              <div>
                <p className="text-muted">
                  Picking parts for a {formatINR(budget)} {USE_CASES[useCase].label.toLowerCase()} PC…
                </p>
                <div className="mt-6 animate-pulse divide-y divide-border rounded-xl glass glow border">
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="flex gap-5 px-4 py-4">
                      <div className="h-4 w-24 rounded bg-surface-2" />
                      <div className="h-4 flex-1 rounded bg-surface-2" />
                      <div className="h-4 w-20 rounded bg-surface-2" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="h-80 animate-pulse rounded-2xl glass glow border" />
            </div>
          ) : result.status === "error" ? (
            <div className="mx-auto max-w-lg rounded-2xl glass glow border blobs card-hover p-8 text-center">
              <h1 className="font-display text-2xl font-bold">We couldn&apos;t reach the parts server</h1>
              <p className="mt-2 text-muted">{result.message}</p>
              <button type="button" onClick={() => run(useCase, budget)} className="btn-primary mt-6 rounded-xl px-4 py-2 font-medium">
                Try again
              </button>
            </div>
          ) : result.status === "none" ? (
            <>
              <NoBuild
                catalog={catalog}
                useCase={useCase}
                budget={budget}
                reason={result.reason}
                choice={choice}
                onPick={(b) => {
                  setBudget(b);
                  void run(useCase, b);
                }}
                onChangeBudget={() => setStep("budget")}
                onAnyPlatform={() => {
                  setPlatform(null);
                  void run(useCase, budget, { platform: null, monitor });
                }}
              />
              <ReadyPicks prices={readyPrices} useCase={useCase} platform={platform} budget={budget} className="mx-auto mt-12 max-w-xl" />
            </>
          ) : (
            <BeginnerResult
              key={JSON.stringify(toSelection(result.build))}
              catalog={catalog}
              build={result.build}
              issues={result.issues}
              total={result.total}
              budget={budget}
              useCase={useCase}
              platform={platform}
              monitorWanted={monitor}
              readyPrices={readyPrices}
              onCopy={copyLink}
              onRestart={restart}
              onChangeBudget={() => setStep("budget")}
            />
          )}
        </section>
      )}
    </div>
  );
}

function BeginnerResult({
  catalog,
  build: suggested,
  issues: suggestedIssues,
  total: suggestedTotal,
  budget,
  useCase,
  platform,
  monitorWanted,
  readyPrices,
  onCopy,
  onRestart,
  onChangeBudget,
}: {
  catalog: Catalog;
  build: Build;
  issues: Issue[];
  total: number;
  budget: number;
  useCase: UseCaseId;
  platform: Platform | null;
  monitorWanted: boolean;
  readyPrices: ReadyPrices | null;
  onCopy: () => void;
  onRestart: () => void;
  onChangeBudget: () => void;
}) {
  const [build, setBuild] = useState<Build>(suggested);
  const [changed, setChanged] = useState<Category[]>([]);
  const [picking, setPicking] = useState<Category | null>(null);

  const edited = changed.length > 0;
  const issues = edited ? checkBuild(build) : suggestedIssues;
  const total = edited ? CATEGORIES.reduce((sum, c) => sum + (build[c]?.priceRupees ?? 0), 0) : suggestedTotal;
  const { assembly, grand, unpriced } = priceSummary(build, total);
  const advancedHref = `/advanced?${new URLSearchParams(toSelection(build) as Record<string, string>)}`;
  const wattage = estimateWattage(build);
  const errors = issues.filter((i) => i.level === "error");
  const left = budget - total;
  const notes = Object.fromEntries(Object.entries(notesFor(build, useCase)).filter(([c]) => !changed.includes(c as Category)));
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const label = USE_CASES[useCase].label.toLowerCase();
  const monitorToQuote = monitorWanted && !build.monitor;

  function askForMonitor() {
    openWhatsApp(
      `Hi Digibuggy, I'm getting a ${label} PC from your AI builder (${formatINR(grand)}). Can you suggest a monitor for it and add it to my quote?\n\n${window.location.href}`,
    );
  }

  function choose(category: Category, slug: string) {
    const part = (catalog[category] as PartBase[]).find((p) => p.slug === slug);
    setPicking(null);
    if (!part) return;
    setBuild((b) => ({ ...b, [category]: part }) as Build);
    setChanged((c) => (c.includes(category) ? c : [...c, category]));
    toast.success(`${CATEGORY_META[category].label} changed`, part.name);
  }

  function reset() {
    setBuild(suggested);
    setChanged([]);
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="tabular-nums text-sm text-muted">
            {[USE_CASES[useCase].label, platform, build.monitor ? "with monitor" : null, `budget ${formatINR(budget)}`].filter(Boolean).join(" · ")}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-5xl">
            {build.monitor ? "Your PC and monitor come to" : "Your PC comes to"} <span className="tabular-nums">{formatINR(total)}</span>
          </h1>
          <p className={`mt-2 ${left >= 0 ? "text-ok" : "text-warn"}`}>
            {left >= 0 ? `${formatINR(left)} under budget` : `${formatINR(-left)} over budget`}
          </p>
          <p className="mt-1 text-sm text-muted">
            + {formatINR(assembly)} assembly and testing · {SITE.warrantyYears}-year warranty
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
        <Link href={advancedHref} className={ACTION}>
          <SlidersHorizontal className="size-4 text-accent" aria-hidden />
          <span className="sm:hidden">Customize</span>
          <span className="hidden sm:inline">Customize in Advanced</span>
          <ArrowRight className="hidden size-4 text-dim transition-transform group-hover:translate-x-0.5 sm:block" aria-hidden />
        </Link>
        <a href={quotePath(build)} target="_blank" rel="noopener" className={ACTION}>
          <Download className="size-4 text-accent" aria-hidden />
          <span className="sm:hidden">PDF quote</span>
          <span className="hidden sm:inline">Download PDF quote</span>
        </a>
        <button type="button" onClick={() => (edited ? void copyText(`${window.location.origin}${advancedHref}`) : onCopy())} className={ACTION}>
          <Link2 className="size-4 text-accent" aria-hidden />
          Copy link
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">Tap Change on any part to swap it. We only show parts that fit.</p>
            {edited && (
              <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
                <RotateCcw className="size-3.5" aria-hidden /> Back to our pick
              </button>
            )}
          </div>
          <BuildList build={build} issues={issues} notes={notes} onChange={setPicking} />

          {monitorToQuote && (
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-dashed border-border-strong bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold">Monitor</p>
                <p className="mt-0.5 text-sm text-muted">
                  Not on our live price list yet. Message us and we&apos;ll add one that suits {label} to your quote.
                </p>
              </div>
              <button type="button" onClick={askForMonitor} className="btn-secondary shrink-0 rounded-xl px-4 py-2 text-sm font-semibold">
                Ask about a monitor
              </button>
            </div>
          )}

          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface">
            <dl className="divide-y divide-border text-sm">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Parts</dt>
                <dd className="tabular-nums font-medium">{formatINR(total)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Assembly and testing</dt>
                <dd className="tabular-nums font-medium">{formatINR(assembly)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 bg-surface-2 px-4 py-4">
                <dt className="font-display text-lg font-bold">Total</dt>
                <dd className="font-display text-2xl font-bold tabular-nums sm:text-3xl">{formatINR(grand)}</dd>
              </div>
            </dl>
            <p className="border-t border-border px-4 py-2.5 text-xs text-muted">
              {unpriced > 0 ? `${unpriced} part${unpriced === 1 ? "" : "s"} priced on request, not included · ` : ""}
              {SITE.warrantyYears}-year warranty · Digibuggy, {SITE.store} · {SITE.phone.display} · Prices as of {today}
            </p>
          </div>

          <ReadyToBuild build={build} partsTotal={total} fits={errors.length === 0} className="mt-6" />
        </div>
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <BuildStage build={build} issues={issues} />
          <div className="rounded-2xl glass glow border blobs card-hover p-4 text-sm">
            <p className={errors.length > 0 ? "text-error" : "text-ok"}>
              {errors.length > 0 ? `${errors.length} part${errors.length === 1 ? "" : "s"} need attention` : "✓ Every part fits together"}
            </p>
            <p className="mt-2 text-muted">
              Power: about <span className="tabular-nums text-foreground">{wattage} W</span> of{" "}
              <span className="tabular-nums text-foreground">{build.psu?.wattage ?? "?"} W</span>
            </p>
          </div>
          <div className="flex gap-4 px-1 text-sm">
            <button type="button" onClick={onChangeBudget} className="text-muted hover:text-foreground">
              Change budget
            </button>
            <button type="button" onClick={onRestart} className="inline-flex items-center gap-1 text-muted hover:text-foreground">
              <RotateCcw className="size-3.5" aria-hidden /> Start over
            </button>
          </div>
        </aside>
      </div>

      <ReadyPicks prices={readyPrices} useCase={useCase} platform={platform} budget={budget} wide className="mt-14" />

      <PartPicker category={picking} catalog={catalog} build={build} onSelect={choose} onSwitch={setPicking} onClose={() => setPicking(null)} />
    </>
  );
}
