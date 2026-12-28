"use client";

import {
  brandRank,
  CATEGORIES,
  buildRules,
  choiceImpact,
  type Build,
  type Catalog,
  type Category,
  type Issue,
  type PartByCategory,
} from "@pcb/shared";
import { Check, ChevronDown, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { activeCount, applyFilters, FACETS, facetViews, toggle, type FacetView, type PriceRange, type Selected } from "@/lib/filters";
import { CATEGORY_META, formatINR, specChips } from "@/lib/parts";
import { RuleList } from "./PartSlot";

type Part = PartByCategory[Category];
type Sort = "recommended" | "price-asc" | "price-desc" | "name" | "stock";

type Props = {
  category: Category | null;
  catalog: Catalog;
  build: Build;
  onSelect: (category: Category, slug: string) => void;
  onSwitch: (category: Category) => void;
  onClose: () => void;
};

type Saved = { selected: Selected; range: PriceRange; sort: Sort; onlyFits: boolean };
const memory = new Map<Category, Saved>();
let sharedPlatform: string[] = [];

const fresh = (): Saved => ({ selected: {}, range: { min: null, max: null }, sort: "recommended", onlyFits: true });

export function presetPlatform(platform: string | null) {
  sharedPlatform = platform ? [platform] : [];
}

export function presetBrand(catalog: Catalog, brand: string) {
  const wanted = brand.trim().toLowerCase();
  const found: Category[] = [];
  for (const category of Object.keys(FACETS) as Category[]) {
    if (!FACETS[category].some((f) => f.id === "brand")) continue;
    const match = (catalog[category] as { brand: string }[]).find((p) => p.brand.toLowerCase() === wanted);
    if (!match) continue;
    const saved = memory.get(category) ?? fresh();
    memory.set(category, { ...saved, selected: { ...saved.selected, brand: [match.brand] } });
    found.push(category);
  }
  return found;
}

function initial(category: Category): Saved {
  const saved = memory.get(category) ?? fresh();
  const hasPlatform = FACETS[category].some((f) => f.shared);
  if (!hasPlatform) return saved;
  const selected = { ...saved.selected };
  if (sharedPlatform.length) selected.platform = sharedPlatform;
  else delete selected.platform;
  return { ...saved, selected };
}

export function PartPicker({ category, catalog, build, onSelect, onSwitch, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (category && !dialog.open) dialog.showModal();
    if (!category && dialog.open) dialog.close();
  }, [category]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="picker-title"
      className="drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-5xl border-l border-border bg-surface p-0 text-foreground shadow-2xl"
    >
      {category && (
        <PickerBody
          key={category}
          category={category}
          catalog={catalog}
          build={build}
          onSelect={(slug) => onSelect(category, slug)}
          onSwitch={onSwitch}
          onClose={onClose}
        />
      )}
    </dialog>
  );
}

function PickerBody({
  category,
  catalog,
  build,
  onSelect,
  onSwitch,
  onClose,
}: {
  category: Category;
  catalog: Catalog;
  build: Build;
  onSelect: (slug: string) => void;
  onSwitch: (category: Category) => void;
  onClose: () => void;
}) {
  const meta = CATEGORY_META[category];
  const start = useMemo(() => initial(category), [category]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selected>(start.selected);
  const [range, setRange] = useState<PriceRange>(start.range);
  const [sort, setSort] = useState<Sort>(start.sort);
  const [onlyFits, setOnlyFits] = useState(start.onlyFits);
  const [sheetOpen, setSheetOpen] = useState(false);
  const selectedSlug = build[category]?.slug;
  const parts = catalog[category] as Part[];

  useEffect(() => {
    memory.set(category, { selected, range, sort, onlyFits });
    if (FACETS[category].some((f) => f.shared)) sharedPlatform = selected.platform ?? [];
  }, [category, selected, range, sort, onlyFits]);

  const searched = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? parts.filter((p) => `${p.brand} ${p.name} ${p.group ?? ""}`.toLowerCase().includes(q)) : parts;
  }, [parts, query]);

  const views = useMemo(() => facetViews(searched, category, selected, range), [searched, category, selected, range]);

  const rules = useMemo(() => buildRules(build).filter((r) => r.target === category), [build, category]);

  const { fits, swaps, noFit } = useMemo(() => {
    const rows = applyFilters(searched, category, selected, range).map((part) => {
      const impact = choiceImpact(build, category, part);
      return { part, problems: impact.blocking, removes: impact.blocking.length ? [] : impact.removes };
    });
    const price = (p: Part) => p.priceRupees ?? Infinity;
    rows.sort((a, b) => {
      if (sort === "name") return a.part.name.localeCompare(b.part.name);
      if (sort === "price-desc") return (b.part.priceRupees ?? -1) - (a.part.priceRupees ?? -1);
      if (sort === "stock") return Number(b.part.inStock) - Number(a.part.inStock) || price(a.part) - price(b.part);
      if (sort === "recommended")
        return Number(b.part.inStock) - Number(a.part.inStock) || brandRank(category, a.part) - brandRank(category, b.part) || price(a.part) - price(b.part);
      return price(a.part) - price(b.part);
    });
    return {
      fits: rows.filter((r) => r.problems.length === 0 && r.removes.length === 0),
      swaps: rows.filter((r) => r.problems.length === 0 && r.removes.length > 0),
      noFit: rows.filter((r) => r.problems.length > 0),
    };
  }, [searched, category, selected, range, sort, build]);

  const filterCount = activeCount(selected, range);
  const shown = fits.length + swaps.length + (onlyFits ? 0 : noFit.length);
  const clearAll = () => {
    setSelected({});
    setRange({ min: null, max: null });
    setQuery("");
  };

  const panel = (
    <FilterPanel
      views={views}
      range={range}
      onRange={setRange}
      onToggle={(facetId, value) => setSelected((s) => toggle(s, facetId, value))}
    />
  );

  return (
    <div className="relative flex h-full flex-col">
      <BuildStrip build={build} catalog={catalog} active={category} onSwitch={onSwitch} />
      <header className="border-b border-border px-4 pt-3 pb-3 sm:px-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="picker-title" className="font-display text-lg font-bold tracking-tight">
              Choose a {meta.noun}
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              {parts.length === 0
                ? "None listed yet"
                : `${fits.length} fit your build${swaps.length > 0 ? ` · ${swaps.length} with a swap` : ""}${noFit.length > 0 ? ` · ${noFit.length} don't` : ""}`}
            </p>
            {rules.length > 0 && parts.length > 0 && (
              <div className="mt-2">
                <RuleList rules={rules} lead="Showing parts with" />
              </div>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-foreground">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {parts.length > 0 && (
          <div className="mt-3 flex gap-2">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${meta.noun}s`}
                className="h-10 w-full rounded-xl border border-border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-dim focus:border-accent"
              />
            </label>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm font-medium lg:hidden"
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              <span className="hidden sm:inline">Filters</span>
              {filterCount > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-accent text-[11px] font-semibold text-accent-ink tabular-nums">{filterCount}</span>
              )}
            </button>
            <label className="relative">
              <span className="sr-only">Sort</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-10 appearance-none rounded-xl border border-border bg-background pr-8 pl-3 text-sm outline-none focus:border-accent"
              >
                <option value="recommended">Recommended</option>
                <option value="stock">In stock first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name">Name</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-dim" aria-hidden />
            </label>
          </div>
        )}

        {(filterCount > 0 || noFit.length > 0) && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {Object.entries(selected).flatMap(([facetId, values]) =>
              values.map((value) => (
                <button
                  key={`${facetId}:${value}`}
                  type="button"
                  onClick={() => setSelected((s) => toggle(s, facetId, value))}
                  className="inline-flex items-center gap-1 rounded-full bg-accent-tint py-1 pr-2 pl-2.5 text-xs font-medium text-accent-text"
                >
                  {value}
                  <X className="size-3" aria-label="Remove filter" />
                </button>
              )),
            )}
            {(range.min != null || range.max != null) && (
              <button
                type="button"
                onClick={() => setRange({ min: null, max: null })}
                className="inline-flex items-center gap-1 rounded-full bg-accent-tint py-1 pr-2 pl-2.5 text-xs font-medium text-accent-text"
              >
                {range.min != null ? formatINR(range.min) : "Any"} – {range.max != null ? formatINR(range.max) : "any"}
                <X className="size-3" aria-label="Remove price filter" />
              </button>
            )}
            {filterCount > 0 && (
              <button type="button" onClick={clearAll} className="px-1.5 text-xs font-medium text-muted underline-offset-2 hover:text-foreground hover:underline">
                Clear all
              </button>
            )}
            {noFit.length > 0 && (
              <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-xs text-muted">
                <input type="checkbox" checked={onlyFits} onChange={(e) => setOnlyFits(e.target.checked)} className="size-4 accent-[var(--accent)]" />
                Only parts that fit
              </label>
            )}
          </div>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        <aside aria-label="Filters" className="hidden w-64 shrink-0 overflow-y-auto border-r border-border px-5 py-4 lg:block">
          {panel}
        </aside>

        <div className="min-w-0 flex-1 overflow-y-auto overscroll-contain">
          {parts.length === 0 && <p className="px-5 py-16 text-center text-sm text-muted">We haven&apos;t listed any {meta.noun}s yet.</p>}
          {parts.length > 0 && shown === 0 && (
            <div className="px-5 py-16 text-center">
              <p className="font-medium">No {meta.noun}s match</p>
              <p className="mt-1 text-sm text-muted">Try removing a filter or two.</p>
              {(filterCount > 0 || query) && (
                <button type="button" onClick={clearAll} className="btn-secondary mt-4 rounded-lg px-4 py-2 text-sm font-medium">
                  Clear filters
                </button>
              )}
            </div>
          )}

          <ul className="divide-y divide-border">
            {fits.map(({ part }) => (
              <Option key={part.slug} category={category} part={part} problems={[]} selected={part.slug === selectedSlug} onSelect={onSelect} />
            ))}
          </ul>

          {swaps.length > 0 && (
            <>
              <div className="sticky top-0 border-y border-border bg-surface-2 px-5 py-2">
                <p className="text-xs font-medium">Fits if we swap a part</p>
                <p className="text-xs text-muted">Picking one of these takes out a part you chose later. You can undo it.</p>
              </div>
              <ul className="divide-y divide-border">
                {swaps.map(({ part, removes }) => (
                  <Option key={part.slug} category={category} part={part} problems={[]} removes={removes} selected={part.slug === selectedSlug} onSelect={onSelect} />
                ))}
              </ul>
            </>
          )}

          {!onlyFits && noFit.length > 0 && (
            <>
              <p className="sticky top-0 border-y border-border bg-surface-2 px-5 py-2 text-xs font-medium text-muted">
                Won&apos;t fit with your current parts
              </p>
              <ul className="divide-y divide-border">
                {noFit.map(({ part, problems }) => (
                  <Option key={part.slug} category={category} part={part} problems={problems} selected={part.slug === selectedSlug} onSelect={onSelect} />
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {sheetOpen && (
        <div className="absolute inset-0 z-10 flex flex-col justify-end bg-navy-deep/50 lg:hidden" onClick={() => setSheetOpen(false)}>
          <div
            role="dialog"
            aria-label="Filters"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85%] flex-col rounded-t-3xl bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <span className="font-semibold">Filters</span>
              <div className="flex items-center gap-3">
                {filterCount > 0 && (
                  <button type="button" onClick={clearAll} className="text-sm text-muted">
                    Clear all
                  </button>
                )}
                <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close filters" className="rounded-lg p-1.5 text-muted">
                  <X className="size-5" aria-hidden />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 py-4">{panel}</div>
            <div className="border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={() => setSheetOpen(false)} className="btn-primary w-full rounded-xl py-3 text-sm font-semibold">
                Show {shown} {shown === 1 ? meta.noun : `${meta.noun}s`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterPanel({
  views,
  range,
  onRange,
  onToggle,
}: {
  views: FacetView[];
  range: PriceRange;
  onRange: (r: PriceRange) => void;
  onToggle: (facetId: string, value: string) => void;
}) {
  return (
    <div className="space-y-6">
      <PriceFilter range={range} onRange={onRange} />
      {views.map((view) => (
        <FacetGroup key={view.facet.id} view={view} onToggle={onToggle} />
      ))}
    </div>
  );
}

function PriceFilter({ range, onRange }: { range: PriceRange; onRange: (r: PriceRange) => void }) {
  const parse = (v: string) => {
    const n = Number(v.replace(/[^\d]/g, ""));
    return v.trim() === "" || !Number.isFinite(n) ? null : n;
  };
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Price</legend>
      <div className="flex items-center gap-2">
        {(["min", "max"] as const).map((key) => (
          <label key={key} className="relative flex-1">
            <span className="sr-only">{key === "min" ? "Minimum price" : "Maximum price"}</span>
            <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-dim">₹</span>
            <input
              inputMode="numeric"
              value={range[key] ?? ""}
              onChange={(e) => onRange({ ...range, [key]: parse(e.target.value) })}
              placeholder={key === "min" ? "Min" : "Max"}
              className="h-9 w-full rounded-lg border border-border bg-background pr-2 pl-6 text-sm tabular-nums outline-none focus:border-accent"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FacetGroup({ view, onToggle }: { view: FacetView; onToggle: (facetId: string, value: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const limit = 8;
  const visible = expanded ? view.options : view.options.slice(0, limit);
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">{view.facet.label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {visible.map((o) => {
          const disabled = o.count === 0 && !o.selected;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={o.selected}
              disabled={disabled}
              onClick={() => onToggle(view.facet.id, o.value)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm transition-colors ${
                o.selected
                  ? "border-accent bg-accent-tint font-medium text-accent-text"
                  : disabled
                    ? "cursor-not-allowed border-border text-dim opacity-50"
                    : "border-border hover:border-border-strong hover:bg-surface-2"
              }`}
            >
              {o.selected && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
              {o.value}
              <span className="text-xs tabular-nums opacity-60">{o.count}</span>
            </button>
          );
        })}
      </div>
      {view.options.length > limit && (
        <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-2 text-xs font-medium text-muted hover:text-foreground">
          {expanded ? "Show less" : `Show all ${view.options.length}`}
        </button>
      )}
    </fieldset>
  );
}

function Option({
  category,
  part,
  problems,
  removes = [],
  selected,
  onSelect,
}: {
  category: Category;
  part: Part;
  problems: Issue[];
  removes?: Category[];
  selected: boolean;
  onSelect: (slug: string) => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(part.slug)}
        aria-current={selected ? "true" : undefined}
        className={`grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-4 py-3.5 text-left transition-colors hover:bg-surface-2 sm:px-5 ${
          selected ? "bg-accent-tint" : ""
        }`}
      >
        <span className="min-w-0">
          <span className={`block leading-snug font-medium ${problems.length > 0 ? "text-muted" : ""}`}>{part.name}</span>
          <span className="mt-1 block text-xs text-muted">{specChips(category, part).join("  ·  ")}</span>
          {problems.map((p) => (
            <span key={p.code} className="mt-1 block text-xs text-error">
              {p.message}
            </span>
          ))}
          {removes.length > 0 && (
            <span className="mt-1 block text-xs text-warn">
              Takes out your {removes.map((c) => CATEGORY_META[c].noun).join(" and ")}, it won&apos;t fit with this
            </span>
          )}
        </span>
        <span className="flex flex-col items-end gap-1 text-right">
          <span className={`tabular-nums text-sm font-semibold ${part.priceRupees == null ? "text-muted" : ""}`}>{formatINR(part.priceRupees)}</span>
          {selected ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-text">
              <Check className="size-3" strokeWidth={3} aria-hidden /> Selected
            </span>
          ) : (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${part.inStock ? "bg-ok-tint text-ok" : "bg-warn-tint text-warn"}`}
            >
              {part.inStock ? "In stock" : "On demand"}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

function BuildStrip({
  build,
  catalog,
  active,
  onSwitch,
}: {
  build: Build;
  catalog: Catalog;
  active: Category;
  onSwitch: (category: Category) => void;
}) {
  const activeRef = useRef<HTMLButtonElement>(null);
  const total = CATEGORIES.reduce((sum, c) => sum + (build[c]?.priceRupees ?? 0), 0);
  const chosen = CATEGORIES.filter((c) => build[c]).length;

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  return (
    <nav aria-label="Your build" className="border-b border-border bg-surface-2/60 pt-3 pb-2.5">
      <div className="flex items-baseline justify-between gap-3 px-4 sm:px-5">
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">Your build · {chosen} of {CATEGORIES.length}</p>
        <p className="text-xs text-muted tabular-nums">
          Parts <span className="font-semibold text-foreground">{formatINR(total)}</span>
        </p>
      </div>
      <ol className="mt-2 flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:thin] sm:px-5">
        {CATEGORIES.map((c) => {
          const part = build[c];
          const current = c === active;
          const empty = catalog[c].length === 0;
          return (
            <li key={c} className="snap-start">
              <button
                ref={current ? activeRef : undefined}
                type="button"
                onClick={() => onSwitch(c)}
                disabled={empty}
                aria-current={current ? "step" : undefined}
                title={part?.name}
                className={`flex w-40 flex-col rounded-xl border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:w-44 ${
                  current
                    ? "border-accent bg-accent-tint"
                    : part
                      ? "border-border bg-surface hover:border-border-strong"
                      : "border-dashed border-border bg-transparent hover:border-border-strong"
                }`}
              >
                <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
                  {part ? (
                    <Check className="size-3 text-ok" strokeWidth={3} aria-hidden />
                  ) : (
                    <Plus className="size-3" strokeWidth={3} aria-hidden />
                  )}
                  {CATEGORY_META[c].short}
                  {current && <span className="ml-auto font-medium tracking-normal normal-case text-accent-text">Choosing</span>}
                </span>
                <span className={`mt-0.5 truncate text-sm leading-snug ${part ? "font-medium" : "text-muted"}`}>
                  {part ? part.name : empty ? "None listed" : CATEGORY_META[c].required ? "Not chosen" : "Optional"}
                </span>
                {part && <span className="text-xs text-muted tabular-nums">{formatINR(part.priceRupees)}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
