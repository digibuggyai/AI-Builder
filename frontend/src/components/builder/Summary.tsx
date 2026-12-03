"use client";

import { CATEGORIES, type Build, type Issue } from "@pcb/shared";
import { Download, Link2 } from "lucide-react";
import { BuildStage } from "@/components/stage/BuildStage";
import { buildMessage, CATEGORY_META, formatINR, priceSummary, quotePath } from "@/lib/parts";
import { openWhatsApp, SITE } from "@/lib/site";
import { copyText } from "@/lib/toast";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

type Props = {
  build: Build;
  issues: Issue[];
  total: number;
  wattage: number;
  chosen: number;
  onReset: () => void;
};

export function Summary({ build, issues, total, wattage, chosen, onReset }: Props) {
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  const notes = issues.filter((i) => i.level === "info");
  const problems = errors.length + warnings.length;
  const psu = build.psu;
  const load = psu ? Math.round((wattage / psu.wattage) * 100) : null;
  const barColour = load == null ? "" : load >= 100 ? "bg-error" : load > 77 ? "bg-warn" : "bg-ok";

  const price = priceSummary(build, total);
  const share = () => copyText(window.location.href);
  const quoteHref = quotePath(build);
  const sendOnWhatsApp = () => openWhatsApp(buildMessage(build, total, window.location.origin));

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

        <section className="border-t border-border px-4 py-3" aria-live="polite">
          <h3 className="text-sm font-semibold">Compatibility</h3>
          {chosen < 2 && issues.length === 0 ? (
            <p className="mt-1.5 text-sm text-muted">Add two or more parts to check them against each other.</p>
          ) : problems === 0 ? (
            <p className="mt-1.5 text-sm text-ok">✓ No problems found.</p>
          ) : (
            <ul className="mt-2 space-y-2 text-sm">
              {errors.map((i) => (
                <li key={i.code} className="flex gap-2">
                  <span className="tabular-nums text-error">✗</span>
                  <span>{i.message}</span>
                </li>
              ))}
              {warnings.map((i) => (
                <li key={i.code} className="flex gap-2 text-muted">
                  <span className="tabular-nums text-warn">!</span>
                  <span>{i.message}</span>
                </li>
              ))}
            </ul>
          )}
          {notes.length > 0 && (
            <div className="mt-3 rounded-lg bg-surface-2 px-3 py-2.5">
              <p className="text-xs font-semibold">Our team will confirm in store</p>
              <ul className="mt-1 space-y-1 text-xs text-muted">
                {notes.map((i) => (
                  <li key={i.code}>{i.message}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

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
          <button
            type="button"
            onClick={sendOnWhatsApp}
            disabled={chosen === 0}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1fbe5b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <WhatsAppIcon className="size-4" /> Send quote on WhatsApp
          </button>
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
