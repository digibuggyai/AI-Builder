"use client";

import { type Catalog, type CheckedBuild, type CheckedPart, type PartStatus, READY_RANGES, checkReadyBuilds } from "@pcb/shared";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORY_META, formatINR } from "@/lib/parts";
import { call } from "./api";

const STATUS: Record<PartStatus, { label: string; style: string; dot: string }> = {
  ready: { label: "Ready", style: "bg-ok-tint text-ok", dot: "bg-ok" },
  "no-price": { label: "No price", style: "bg-warn-tint text-warn", dot: "bg-warn" },
  similar: { label: "Similar model only", style: "bg-warn-tint text-warn", dot: "bg-warn" },
  missing: { label: "Not in sheet", style: "bg-error-tint text-error", dot: "bg-error" },
};

const FILTERS: { id: PartStatus | "todo" | "all"; label: string }[] = [
  { id: "todo", label: "Needs action" },
  { id: "missing", label: "Not in sheet" },
  { id: "similar", label: "Similar model only" },
  { id: "no-price", label: "No price" },
  { id: "ready", label: "Ready" },
  { id: "all", label: "All" },
];

const SLOT_ORDER = ["cpu", "psu", "case", "gpu", "motherboard", "cooler", "storage", "ram"] as const;

const lakh = (n: number) => `₹${n.toFixed(2)}L`;

function Badge({ status }: { status: PartStatus }) {
  const s = STATUS[status];
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${s.style}`}>{s.label}</span>;
}

function PartDetail({ c }: { c: CheckedPart }) {
  if (c.found)
    return (
      <p className="text-sm text-muted">
        In sheet as <span className="text-foreground">{c.found.name}</span>
        {c.found.priceRupees != null && <> · {formatINR(c.found.priceRupees)}</>}
        {!c.found.inStock && <> · on demand</>}
      </p>
    );
  if (c.similar.length)
    return (
      <p className="text-sm text-muted">
        Sheet has <span className="text-foreground">{c.similar.map((s) => s.name).join(" / ")}</span>. Add the exact model, or tell the team if it&apos;s the same part.
      </p>
    );
  return <p className="text-sm text-muted">Add it to the {CATEGORY_META[c.part.category].label.toLowerCase()} tab with sale price and availability.</p>;
}

function ByPart({ parts }: { parts: CheckedPart[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("todo");
  const shown = parts.filter((c) => (filter === "all" ? true : filter === "todo" ? c.status !== "ready" : c.status === filter));
  const count = (id: (typeof FILTERS)[number]["id"]) =>
    id === "all" ? parts.length : id === "todo" ? parts.filter((c) => c.status !== "ready").length : parts.filter((c) => c.status === id).length;

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`rounded-full border px-3 py-1.5 text-sm ${filter === f.id ? "border-foreground bg-foreground text-background" : "border-border text-muted hover:text-foreground"}`}
          >
            {f.label} <span className="tabular-nums opacity-60">{count(f.id)}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-6">
        {SLOT_ORDER.map((cat) => {
          const rows = shown.filter((c) => c.part.category === cat).sort((a, b) => b.usedIn.length - a.usedIn.length);
          if (!rows.length) return null;
          return (
            <section key={cat}>
              <h3 className="mb-2 font-display text-lg font-bold tracking-tight">
                {CATEGORY_META[cat].label} <span className="text-sm font-normal text-muted">({rows.length})</span>
              </h3>
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                {rows.map((c) => (
                  <li key={c.part.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-semibold">{c.part.name}</p>
                      <Badge status={c.status} />
                    </div>
                    <div className="mt-1">
                      <PartDetail c={c} />
                    </div>
                    {c.part.note && <p className="mt-1 text-sm text-warn">{c.part.note}</p>}
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer text-muted hover:text-foreground">
                        Used in {c.usedIn.length} {c.usedIn.length === 1 ? "build" : "builds"}
                      </summary>
                      <p className="mt-1 text-muted">{c.usedIn.map((b) => b.name).join(", ")}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {!shown.length && <p className="rounded-2xl border border-dashed border-border px-4 py-12 text-center text-muted">Nothing here.</p>}
      </div>
    </div>
  );
}

function BuildCard({ b }: { b: CheckedBuild }) {
  const ready = b.parts.filter((p) => p.checked.status === "ready").length;
  const errors = b.issues.filter((i) => i.level === "error");
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold">{b.build.name}</h4>
          <p className="text-sm text-muted">Brochure {lakh(b.build.lakh)}</p>
        </div>
        <div className="text-right">
          {b.complete ? (
            <>
              <p className="font-display text-lg font-bold tabular-nums">{formatINR(b.totalRupees)}</p>
              <p className="text-xs text-muted">{b.onDemand ? "Some parts on demand" : "All in stock"}</p>
            </>
          ) : (
            <p className="text-sm font-semibold text-warn tabular-nums">{ready} of 8 parts ready</p>
          )}
        </div>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {b.parts.map(({ slot, checked }) => (
          <li key={slot} className="flex items-start gap-2">
            <span className={`mt-1.5 size-2 shrink-0 rounded-full ${STATUS[checked.status].dot}`} title={STATUS[checked.status].label} />
            <span className="min-w-0 flex-1">
              <span className="text-muted">{CATEGORY_META[slot].short}:</span> {checked.part.name}
            </span>
            <span className="shrink-0 text-muted tabular-nums">{checked.found?.priceRupees != null ? formatINR(checked.found.priceRupees) : "—"}</span>
          </li>
        ))}
      </ul>
      {errors.length > 0 && (
        <div className="mt-3 rounded-lg bg-error-tint p-2.5 text-sm text-error">
          {errors.map((i) => (
            <p key={i.code}>{i.message}</p>
          ))}
        </div>
      )}
    </article>
  );
}

function ByBuild({ builds }: { builds: CheckedBuild[] }) {
  return (
    <div className="space-y-8">
      {READY_RANGES.map((range) => {
        const list = builds.filter((b) => b.build.range === range.slug);
        return (
          <section key={range.slug}>
            <h3 className="mb-3 font-display text-lg font-bold tracking-tight">{range.name}</h3>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {list.map((b) => (
                <BuildCard key={b.build.id} b={b} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function ReadyBuildsCheck() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<"parts" | "builds">("parts");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCatalog(await call<Catalog>(null, "/parts"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load the parts list");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const result = useMemo(() => (catalog ? checkReadyBuilds(catalog) : null), [catalog]);
  const n = (s: PartStatus) => result?.parts.filter((c) => c.status === s).length ?? 0;
  const complete = result?.builds.filter((b) => b.complete).length ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Ready builds</h1>
          <p className="mt-1 text-sm text-muted">
            The 28 brochure builds checked against the inventory sheet. Updates by itself after each sheet sync (every 30 minutes).
          </p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium">
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden /> Check again
        </button>
      </div>

      {error && <p className="mt-4 rounded-lg bg-error-tint px-4 py-3 text-sm text-error">{error}</p>}
      {!result && !error && <div className="mt-6 h-40 animate-pulse rounded-2xl border border-border bg-surface" />}

      {result && (
        <>
          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ["Builds ready", `${complete} of ${result.builds.length}`, complete === result.builds.length ? "text-ok" : "text-warn"],
              ["Parts ready", `${n("ready")} of ${result.parts.length}`, "text-ok"],
              ["No price", n("no-price"), "text-warn"],
              ["Similar model only", n("similar"), "text-warn"],
              ["Not in sheet", n("missing"), "text-error"],
            ].map(([label, value, tone]) => (
              <div key={label as string} className="rounded-2xl border border-border bg-surface px-4 py-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className={`mt-0.5 font-display text-2xl font-bold tabular-nums ${tone}`}>{value}</dd>
              </div>
            ))}
          </dl>

          {complete < result.builds.length && (
            <p className="mt-4 flex items-start gap-2 text-sm text-muted">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />A build shows a live price only when all 8 of its parts are in the sheet with a price.
            </p>
          )}

          <div className="mt-6 inline-flex rounded-lg border border-border bg-surface-2 p-0.5 text-sm">
            {(
              [
                ["parts", "By part"],
                ["builds", "By build"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setView(id)}
                aria-pressed={view === id}
                className={`rounded-md px-3 py-1.5 ${view === id ? "bg-surface font-semibold shadow-sm" : "text-muted hover:text-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-5">{view === "parts" ? <ByPart parts={result.parts} /> : <ByBuild builds={result.builds} />}</div>
        </>
      )}
    </div>
  );
}
