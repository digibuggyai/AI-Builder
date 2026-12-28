"use client";

import { CATEGORIES, fitChecks, type Build, type FitCheck, type Issue } from "@pcb/shared";
import { Check, CircleAlert, Download, Info, Link2, TriangleAlert } from "lucide-react";
import { BuildStage } from "@/components/stage/BuildStage";
import { CATEGORY_META, formatINR, priceSummary, quotePath } from "@/lib/parts";
import { SITE } from "@/lib/site";
import { copyText } from "@/lib/toast";
import { BuildDecision } from "@/components/BuildDecision";

type Props = {
  build: Build;
  issues: Issue[];
  total: number;
  wattage: number;
  chosen: number;
  onReset: () => void;
};

export function Summary({ build, issues, total, wattage, chosen, onReset }: Props) {
  const psu = build.psu;
  const load = psu ? Math.round((wattage / psu.wattage) * 100) : null;
  const barColour = load == null ? "" : load >= 100 ? "bg-error" : load > 77 ? "bg-warn" : "bg-ok";

  const price = priceSummary(build, total);
  const share = () => copyText(window.location.href);
  const quoteHref = quotePath(build);

  return (
    <aside id="summary" className="min-w-0 scroll-mt-24 space-y-4 lg:sticky lg:top-20 lg:self-start">
      <BuildStage build={build} issues={issues} />
      <div className="rounded-lg glass glow border blobs card-hover">
        <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Summary</h2>

        <div className="px-4 py-3">
          {chosen === 0 ? (
            <p className="text-sm text-muted">Nothing added yet.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {CATEGORIES.filter((c) => build[c]).map((c) => (
                <li key={c} className="flex items-baseline justify-between gap-3">
                  <span className="text-muted">{CATEGORY_META[c].short}</span>
                  <span className="tabular-nums ">{formatINR(build[c]!.priceRupees)}</span>
                </li>
              ))}
            </ul>
          )}
          {chosen > 0 && (
            <div className="mt-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="text-muted">Assembly and testing</span>
              <span className="tabular-nums">{formatINR(price.assembly)}</span>
            </div>
          )}
          <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
            <span className="text-sm font-medium">Total</span>
            <span className="tabular-nums text-xl font-semibold">{formatINR(price.grand)}</span>
          </div>
          {price.unpriced > 0 && (
            <p className="mt-1.5 text-xs text-warn">
              + {price.unpriced} part{price.unpriced === 1 ? "" : "s"} priced when you message us
            </p>
          )}
        </div>

        <FitList build={build} issues={issues} />

        <section className="border-t border-border px-4 py-3">
          <div className="flex items-baseline justify-between text-sm">
            <h3 className="font-semibold">Power</h3>
            <span className="tabular-nums text-muted ">
              {wattage} W{psu ? ` / ${psu.wattage} W` : ""}
            </span>
          </div>
          {load != null ? (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className={`h-full ${barColour}`} style={{ width: `${Math.min(load, 100)}%` }} />
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted">Add a power supply to compare.</p>
          )}
          {wattage > 0 && <p className="mt-1.5 text-xs text-muted">Estimated draw with the CPU boosting and the GPU at full load.</p>}
        </section>

        <div className="grid grid-cols-2 gap-2 border-t border-border p-3">
          <BuildDecision build={build} partsTotal={total} stacked className="col-span-2 mb-1" />
          <button
            type="button"
            onClick={share}
            disabled={chosen === 0}
            className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Link2 className="size-4" aria-hidden /> Copy link
          </button>
          {chosen === 0 ? (
            <span className="btn-secondary inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium opacity-50">
              <Download className="size-4" aria-hidden /> Download PDF
            </span>
          ) : (
            <a
              href={quoteHref}
              target="_blank"
              rel="noopener"
              className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium"
            >
              <Download className="size-4" aria-hidden /> Download PDF
            </a>
          )}
          <button
            type="button"
            onClick={onReset}
            disabled={chosen === 0}
            className="col-span-2 rounded-xl px-3 py-1.5 text-sm text-muted transition-colors hover:text-error disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear build
          </button>
        </div>
      </div>
      <p className="mt-2 px-1 text-xs leading-relaxed text-muted">
        Final prices are confirmed at our {SITE.store} store. Assembly {formatINR(SITE.assemblyRupees)} · {SITE.warrantyYears}-year warranty.
      </p>
    </aside>
  );
}

const MARK: Record<Exclude<FitCheck["status"], "waiting">, { Icon: typeof Check; tone: string }> = {
  pass: { Icon: Check, tone: "bg-ok-tint text-ok" },
  error: { Icon: CircleAlert, tone: "bg-error-tint text-error" },
  warning: { Icon: TriangleAlert, tone: "bg-warn-tint text-warn" },
  info: { Icon: Info, tone: "bg-surface-2 text-accent-text" },
};

function FitList({ build, issues }: { build: Build; issues: Issue[] }) {
  const checks = fitChecks(build, issues);
  const ready = checks.filter((c) => c.status !== "waiting");
  const waiting = checks.filter((c) => c.status === "waiting");
  const errors = ready.filter((c) => c.status === "error").length;
  const order = { error: 0, warning: 1, info: 2, pass: 3, waiting: 4 };
  const sorted = [...ready].sort((a, b) => order[a.status] - order[b.status]);
  const missing = [...new Set(waiting.flatMap((c) => c.missing))].filter((c) => CATEGORY_META[c].required);
  const nouns = missing.map((c) => CATEGORY_META[c].noun);
  const list = nouns.length > 1 ? `${nouns.slice(0, -1).join(", ")} and ${nouns.at(-1)}` : nouns[0];

  return (
    <section className="border-t border-border px-4 py-3" aria-live="polite">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">Compatibility</h3>
        {ready.length > 0 && (
          <span className={`text-xs tabular-nums ${errors ? "text-error" : "text-muted"}`}>
            {errors ? `${errors} to fix · ` : ""}
            {ready.length} of {checks.length} checked
          </span>
        )}
      </div>
      {ready.length === 0 ? (
        <p className="mt-1.5 text-sm text-muted">Add two or more parts and we&apos;ll check each pair against the other.</p>
      ) : (
        <ul className="mt-2.5 space-y-2.5">
          {sorted.map((c) => {
            const { Icon, tone } = MARK[c.status as keyof typeof MARK];
            return (
              <li key={c.id} className="flex gap-2.5">
                <span className={`mt-px grid size-5 shrink-0 place-items-center rounded-full ${tone}`}>
                  <Icon className="size-3" strokeWidth={3} aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm leading-snug font-medium">{c.label}</span>
                  <span className={`block text-xs leading-snug ${c.status === "error" ? "text-error" : "text-muted"}`}>
                    {c.detail}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {ready.length > 0 && missing.length > 0 && (
        <p className="mt-3 border-t border-dashed border-border pt-2.5 text-xs text-muted">
          {waiting.length} more {waiting.length === 1 ? "check" : "checks"} once you add a {list}.
        </p>
      )}
    </section>
  );
}
