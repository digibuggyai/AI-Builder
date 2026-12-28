"use client";

import {
  buildRules,
  CATEGORIES,
  checkBuild,
  choiceImpact,
  estimateWattage,
  type Build,
  type Catalog,
  type Category,
  type PartBase,
  type PartByCategory,
} from "@pcb/shared";
import { Cpu as CpuIcon, Tag, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CATEGORY_META, formatINR, priceSummary } from "@/lib/parts";
import { toast } from "@/lib/toast";
import { ImportPanel } from "./ImportPanel";
import { Alternatives } from "@/components/Alternatives";
import { cpuAlternatives, gpuAlternatives, type SpeedFor } from "@/lib/upgrades";
import { PartPicker, presetBrand, presetPlatform } from "./PartPicker";
import { PartSlot } from "./PartSlot";
import { Summary } from "./Summary";

type Selection = Partial<Record<Category, string>>;

const REQUIRED = CATEGORIES.filter((c) => CATEGORY_META[c].required);
const FILL_ORDER: Category[] = ["cpu", "motherboard", "ram", "gpu", "storage", "psu", "cooler", "case"];

const GROUPS: { title: string; categories: Category[] }[] = [
  { title: "Core", categories: ["cpu", "motherboard", "ram", "gpu"] },
  { title: "Storage and power", categories: ["storage", "psu"] },
  { title: "Cooling and case", categories: ["cooler", "case"] },
  { title: "Extras", categories: ["monitor"] },
];

export function Builder({ catalog }: { catalog: Catalog }) {
  const searchParams = useSearchParams();

  const [selection, setSelection] = useState<Selection>(() => {
    const start: Selection = {};
    for (const c of CATEGORIES) {
      const slug = searchParams.get(c);
      if (slug && (catalog[c] as PartBase[]).some((p) => p.slug === slug)) start[c] = slug;
    }
    return start;
  });
  const [picking, setPicking] = useState<Category | null>(null);
  const [speedFor, setSpeedFor] = useState<SpeedFor>("gaming");
  const [platform, setPlatform] = useState<"Intel" | "AMD" | null>(null);
  const [brand, setBrand] = useState<string | null>(() => {
    const wanted = searchParams.get("brand");
    if (!wanted) return null;
    if (/^(intel|amd)$/i.test(wanted)) {
      presetPlatform(/^intel$/i.test(wanted) ? "Intel" : "AMD");
      return /^intel$/i.test(wanted) ? "Intel" : "AMD";
    }
    const found = presetBrand(catalog, wanted);
    return found.length ? ((catalog[found[0]!] as PartBase[]).find((p) => p.brand.toLowerCase() === wanted.toLowerCase())?.brand ?? wanted) : null;
  });

  useEffect(() => {
    const params = new URLSearchParams();
    for (const c of CATEGORIES) {
      const slug = selection[c];
      if (slug) params.set(c, slug);
    }
    const keep = new URLSearchParams(window.location.search).get("brand");
    if (keep) params.set("brand", keep);
    const full = params.toString();
    window.history.replaceState(null, "", full ? `?${full}` : window.location.pathname);
  }, [selection]);

  const build = useMemo(() => {
    const result: Record<string, PartBase> = {};
    for (const c of CATEGORIES) {
      const slug = selection[c];
      const part = slug ? (catalog[c] as PartBase[]).find((p) => p.slug === slug) : undefined;
      if (part) result[c] = part;
    }
    return result as Build;
  }, [selection, catalog]);

  const issues = useMemo(() => checkBuild(build), [build]);
  const rules = useMemo(() => buildRules(build), [build]);
  const total = CATEGORIES.reduce((sum, c) => sum + (build[c]?.priceRupees ?? 0), 0);
  const wattage = estimateWattage(build);
  const chosen = CATEGORIES.filter((c) => build[c]).length;
  const requiredDone = REQUIRED.filter((c) => build[c]).length;
  const errorCount = issues.filter((i) => i.level === "error").length;

  const choose = (category: Category, slug: string) => {
    const part = (catalog[category] as PartBase[]).find((p) => p.slug === slug);
    if (!part) return;
    const before = selection;
    const replacing = Boolean(before[category]);
    const { removes, blocking } = choiceImpact(build, category, part as PartByCategory[Category]);
    const dropped = blocking.length === 0 ? removes : [];
    const next = { ...before, [category]: slug };
    for (const c of dropped) delete next[c];
    setSelection(next);
    const following = dropped.length
      ? FILL_ORDER.find((c) => dropped.includes(c))
      : replacing
        ? undefined
        : FILL_ORDER.slice(FILL_ORDER.indexOf(category) + 1).find((c) => !next[c]);
    setPicking(following ?? null);
    const label = CATEGORY_META[category].label;
    if (dropped.length) {
      const names = dropped.map((c) => CATEGORY_META[c].noun);
      const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
      toast.info(`${label} ${replacing ? "changed" : "added"}`, `We took out your ${list}, it didn't fit. Pick a new one.`, {
        label: "Undo",
        run: () => {
          setSelection(before);
          setPicking(null);
        },
      });
      return;
    }
    toast.success(
      replacing ? `${label} changed` : `${label} added`,
      following ? `Next: choose a ${CATEGORY_META[following].noun}` : part.name,
    );
  };
  const startWith = (p: "Intel" | "AMD") => {
    setPlatform(p);
    presetPlatform(p);
    setPicking("cpu");
  };
  const cpuAlts = build.cpu ? cpuAlternatives(catalog, build, build.cpu, speedFor) : null;
  const gpuAlts = build.gpu ? gpuAlternatives(catalog, build, build.gpu, speedFor) : null;
  const clearAll = () => {
    setSelection({});
    toast.info("Build cleared", "Start again by adding any part.");
  };
  const remove = (category: Category) =>
    setSelection((s) => {
      const next = { ...s };
      delete next[category];
      return next;
    });

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:pt-8 lg:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Your <em>build.</em></h1>
          <p className="mt-1 text-sm text-muted">Add parts in any order. Each one is checked against the rest.</p>
        </div>
        <p className="tabular-nums text-sm text-muted">
          <span className="text-foreground">{requiredDone}</span> of {REQUIRED.length} required parts
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          {brand && (
            <p className="flex items-center gap-2 rounded-xl bg-accent-tint px-3.5 py-2.5 text-sm">
              <Tag className="size-4 shrink-0 text-accent-text" aria-hidden />
              <span className="min-w-0 flex-1">
                Showing <strong>{brand}</strong> parts first. You can change the filters in any list.
              </span>
              <button
                type="button"
                onClick={() => {
                  setBrand(null);
                  window.history.replaceState(null, "", window.location.pathname + window.location.search.replace(/[?&]brand=[^&]*/, "").replace(/^&/, "?"));
                }}
                aria-label="Stop showing this brand first"
                className="grid size-7 place-items-center rounded-full hover:bg-surface"
              >
                <X className="size-4" aria-hidden />
              </button>
            </p>
          )}
          {chosen === 0 && (
            <section aria-labelledby="start-title" className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <h2 id="start-title" className="font-display text-lg font-bold">How do you want to start?</h2>
              <p className="mt-0.5 text-sm text-muted">Pick a platform. We&apos;ll open the processors, then move you to each next part.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ["Intel", "Intel build", "Core and Core Ultra processors"],
                    ["AMD", "AMD build", "Ryzen processors on AM5 and AM4"],
                  ] as const
                ).map(([id, title, text]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => startWith(id)}
                    className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-colors ${
                      platform === id ? "border-accent bg-accent-tint" : "border-border hover:border-border-strong"
                    }`}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2">
                      <CpuIcon className="size-[18px]" aria-hidden />
                    </span>
                    <span>
                      <span className="block font-display font-bold">{title}</span>
                      <span className="block text-xs text-muted">{text}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
          <ImportPanel onImport={(imported) => setSelection((s) => ({ ...s, ...imported }))} />
          {GROUPS.map((group) => (
            <section key={group.title} aria-label={group.title}>
              <h2 className="mb-2 text-xs font-medium text-muted">{group.title}</h2>
              <ul className="divide-y divide-border overflow-hidden rounded-lg glass glow border blobs card-hover">
                {group.categories.map((c) => (
                  <PartSlot
                    key={c}
                    category={c}
                    part={build[c]}
                    available={catalog[c].length}
                    rules={rules.filter((r) => r.target === c)}
                    issues={issues.filter((i) => i.parts.includes(c) && build[c])}
                    onChoose={() => setPicking(c)}
                    onRemove={() => remove(c)}
                  />
                ))}
              </ul>
              {group.title === "Core" && (cpuAlts?.upgrade || cpuAlts?.downgrade || gpuAlts?.upgrade || gpuAlts?.downgrade) && (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted">Suggest parts for</span>
                    <div role="radiogroup" aria-label="Judge speed for" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
                      {(
                        [
                          ["gaming", "Gaming"],
                          ["work", "Editing, 3D and AI"],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={speedFor === id}
                          onClick={() => setSpeedFor(id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                            speedFor === id ? "bg-navy text-white" : "text-muted hover:text-foreground"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {cpuAlts && (cpuAlts.upgrade || cpuAlts.downgrade) && (
                    <div>
                      <h3 className="mb-1.5 text-xs font-medium text-muted">Other processors that fit</h3>
                      <Alternatives alternatives={cpuAlts} noun="processor" speedFor={speedFor} onChoose={(slug) => choose("cpu", slug)} />
                    </div>
                  )}
                  {gpuAlts && (gpuAlts.upgrade || gpuAlts.downgrade) && (
                    <div>
                      <h3 className="mb-1.5 text-xs font-medium text-muted">Other graphics cards that fit</h3>
                      <Alternatives alternatives={gpuAlts} noun="graphics card" speedFor={speedFor} onChoose={(slug) => choose("gpu", slug)} />
                    </div>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>

        <Summary
          build={build}
          issues={issues}
          total={total}
          wattage={wattage}
          chosen={chosen}
          onReset={clearAll}
        />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div>
            <p className="tabular-nums text-lg font-semibold">{formatINR(priceSummary(build, total).grand)}</p>
            <p className={`text-xs ${errorCount > 0 ? "text-error" : "text-muted"}`}>
              {chosen === 0
                ? "No parts yet"
                : errorCount > 0
                  ? `${errorCount} ${errorCount === 1 ? "problem" : "problems"} to fix`
                  : "No problems found"}
            </p>
          </div>
          <a href="#summary" className="btn-secondary rounded-xl px-4 py-2 text-sm font-medium">
            Summary
          </a>
        </div>
      </div>

      <PartPicker
        category={picking}
        catalog={catalog}
        build={build}
        onSelect={choose}
        onSwitch={setPicking}
        onClose={() => setPicking(null)}
      />
    </div>
  );
}
