import { brandFactor, brandRank } from "./brands";
import { checkBuild, problemsIfChosen } from "./check";
import { USE_CASES, type UseCase, type UseCaseId } from "./profiles";
import { cpuScore, gpuScore } from "./scores";
import type { Build, Catalog, Category, Cooler, Cpu, Gpu, Issue, Motherboard, PartByCategory, Psu, Ram, Storage } from "./types";

type AnyPart = PartByCategory[Category];

const FILL_ORDER = ["motherboard", "ram", "storage", "cooler", "psu", "case"] as const;
const MAX_ATTEMPTS = 400;

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function buyable<T extends AnyPart>(parts: T[], prebook = false): T[] {
  return parts.filter((p) => p.priceRupees != null && (prebook || p.inStock));
}

export function totalRupees(build: Build): number {
  return Object.values(build).reduce((sum, part) => sum + (part?.priceRupees ?? 0), 0);
}

export function meetsNeeds(category: Category, part: AnyPart, useCase: UseCase): boolean {
  if (category === "cpu") return (part as Cpu).cores >= useCase.minCores;
  if (category === "gpu") {
    const gpu = part as Gpu;
    return gpu.vramGb >= useCase.minVramGb && (!useCase.gpuMakers || useCase.gpuMakers.includes(gpu.chipMaker));
  }
  if (category === "ram") return (part as Ram).capacityGb >= useCase.minRamGb;
  if (category === "storage") {
    const drive = part as Storage;
    return drive.capacityGb >= useCase.minStorageGb && drive.type !== "HDD";
  }
  return true;
}

const UNCONFIRMED_FIT = new Set(["verify-case-board", "verify-case-radiator"]);

function fitsCleanly(build: Build, category: Category, part: AnyPart, confirmedOnly = false): boolean {
  const next = { ...build, [category]: part } as Build;
  return !checkBuild(next).some(
    (issue) => (issue.level !== "info" || (confirmedOnly && UNCONFIRMED_FIT.has(issue.code))) && issue.parts.includes(category),
  );
}

const ENTRY_CHIPSETS = /^(H310|H510|H610|H810|A320|A520|A620|B450)$/;

function suitsBuild(category: Category, part: AnyPart, build: Build): boolean {
  const cpu = build.cpu;
  if (category === "motherboard" && cpu) {
    const strong = cpu.cores >= 12 || cpu.tdpW >= 105 || /\d{4,5}KF?S?\b|X3D/i.test(cpu.name);
    return !(strong && ENTRY_CHIPSETS.test((part as Motherboard).chipset));
  }
  if (category === "cooler" && cpu && cpu.tdpW >= 125) {
    const cooler = part as Cooler;
    return cooler.type === "Liquid" && (cooler.radiatorMm ?? 0) >= 240;
  }
  if (category === "psu") return (part as Psu).efficiency !== "Standard";
  return true;
}

const BRAND_PREMIUM_RUPEES = 1_500;
const BRAND_PREMIUM_SHARE = 0.3;

function preferredBrand<T extends AnyPart>(category: Category, byPrice: T[]): T | undefined {
  const cheapest = byPrice[0]?.priceRupees;
  if (cheapest == null) return byPrice[0];
  const cap = cheapest + Math.max(BRAND_PREMIUM_RUPEES, cheapest * BRAND_PREMIUM_SHARE);
  return byPrice
    .filter((p) => p.priceRupees! <= cap)
    .sort((a, b) => brandRank(category, a) - brandRank(category, b) || a.priceRupees! - b.priceRupees!)[0];
}

type Fill = (typeof FILL_ORDER)[number];
type Completed = { build: Build; premiums: Partial<Record<Fill, number>> };

function pickPart(catalog: Catalog, build: Build, category: Fill, useCase: UseCase, prebook: boolean, preferBrand: boolean) {
  const fitting = buyable(catalog[category] as AnyPart[], prebook)
    .filter((p) => meetsNeeds(category, p, useCase) && fitsCleanly(build, category, p, true))
    .sort((a, b) => a.priceRupees! - b.priceRupees!);
  const suited = fitting.filter((p) => suitsBuild(category, p, build));
  const pool = suited.length > 0 ? suited : fitting;
  const part = preferBrand ? preferredBrand(category, pool) : pool[0];
  return part ? { part, premium: part.priceRupees! - pool[0]!.priceRupees! } : undefined;
}

function completeBuild(catalog: Catalog, start: Build, useCase: UseCase, prebook: boolean, preferred: ReadonlySet<Fill>): Completed | null {
  let build: Build = { ...start };
  const premiums: Completed["premiums"] = {};
  for (const category of FILL_ORDER) {
    const picked = pickPart(catalog, build, category, useCase, prebook, preferred.has(category));
    if (!picked && category === "case" && buyable(catalog.case, true).length === 0) continue;
    if (!picked) return null;
    build = { ...build, [category]: picked.part } as Build;
    premiums[category] = picked.premium;
  }
  return { build, premiums };
}

const NO_BRANDS: ReadonlySet<Fill> = new Set();

type Pair = { cpu: Cpu; gpu: Gpu | undefined; price: number; score: number };

function rankedPairs(catalog: Catalog, useCase: UseCase, prebook: boolean): Pair[] {
  const cpus = buyable(catalog.cpu, prebook).filter((c) => meetsNeeds("cpu", c, useCase));
  const gpus: (Gpu | undefined)[] = useCase.needsGpu
    ? buyable(catalog.gpu, prebook).filter((g) => meetsNeeds("gpu", g, useCase))
    : [undefined, ...buyable(catalog.gpu, prebook)];

  const maxCpu = Math.max(1, ...cpus.map((c) => cpuScore(c, useCase.gaming)));
  const maxGpuPrice = Math.max(1, ...gpus.map((g) => g?.priceRupees ?? 0));
  const gpuValue = (g: Gpu) => gpuScore(g) ?? ((g.priceRupees ?? 0) / maxGpuPrice) * 100;
  const maxGpu = Math.max(1, ...gpus.map((g) => (g ? gpuValue(g) : 0)));

  const pairs: Pair[] = [];
  for (const gpu of gpus) {
    for (const cpu of cpus) {
      const g = gpu ? (gpuValue(gpu) / maxGpu) * brandFactor("gpu", gpu) : 0;
      const c = (cpuScore(cpu, useCase.gaming) / maxCpu) * brandFactor("cpu", cpu);
      pairs.push({
        cpu,
        gpu,
        price: cpu.priceRupees! + (gpu?.priceRupees ?? 0),
        score: useCase.gpuWeight * g + (1 - useCase.gpuWeight) * c,
      });
    }
  }
  return pairs;
}

function tryPair(catalog: Catalog, pair: Pair, useCase: UseCase, prebook: boolean, preferred: ReadonlySet<Fill>): Completed | null {
  const start: Build = pair.gpu ? { gpu: pair.gpu } : {};
  if (!fitsCleanly(start, "cpu", pair.cpu)) return null;
  return completeBuild(catalog, { ...start, cpu: pair.cpu }, useCase, prebook, preferred);
}

function fitBudget(catalog: Catalog, pair: Pair, useCase: UseCase, prebook: boolean, budgetRupees: number): Build | null {
  const preferred = new Set<Fill>(FILL_ORDER);
  let result = tryPair(catalog, pair, useCase, prebook, preferred);
  while (result && totalRupees(result.build) > budgetRupees) {
    const premiums = result.premiums;
    const [costliest] = [...preferred].sort((a, b) => (premiums[b] ?? 0) - (premiums[a] ?? 0));
    if (!costliest || !premiums[costliest]) return null;
    preferred.delete(costliest);
    result = tryPair(catalog, pair, useCase, prebook, preferred);
  }
  return result?.build ?? null;
}

export type Recommendation =
  | { ok: true; useCase: UseCaseId; budgetRupees: number; build: Build; totalRupees: number; issues: Issue[] }
  | { ok: false; reason: string; cheapestRupees: number | null };

export function recommendBuild(catalog: Catalog, useCaseId: UseCaseId, budgetRupees: number): Recommendation {
  const useCase = USE_CASES[useCaseId];

  for (const prebook of [false, true]) {
    const withinBudget = rankedPairs(catalog, useCase, prebook)
      .filter((p) => p.price < budgetRupees)
      .sort((a, b) => b.score - a.score || a.price - b.price);

    for (const pair of withinBudget.slice(0, MAX_ATTEMPTS)) {
      const build = fitBudget(catalog, pair, useCase, prebook, budgetRupees);
      if (build) {
        return { ok: true, useCase: useCaseId, budgetRupees, build, totalRupees: totalRupees(build), issues: checkBuild(build) };
      }
    }
  }

  let cheapest: number | null = null;
  for (const pair of rankedPairs(catalog, useCase, true).sort((a, b) => a.price - b.price).slice(0, 60)) {
    const build = tryPair(catalog, pair, useCase, true, NO_BRANDS)?.build;
    if (build) cheapest = Math.min(cheapest ?? Infinity, totalRupees(build));
  }

  return cheapest == null
    ? { ok: false, reason: `There aren't enough parts in stock to build a ${useCase.label.toLowerCase()} PC right now.`, cheapestRupees: null }
    : { ok: false, reason: `The cheapest ${useCase.label.toLowerCase()} build we can make right now costs ${rupees(cheapest)}.`, cheapestRupees: cheapest };
}

export type SuggestionOption = { slug: string; fits: boolean; meetsNeeds: boolean; problems: Issue[] };

export type Suggestions = {
  category: Category;
  recommendedSlug: string | null;
  reason: string | null;
  options: SuggestionOption[];
};

export function suggestParts(
  catalog: Catalog,
  build: Build,
  category: Category,
  useCaseId: UseCaseId,
  budgetRupees?: number,
): Suggestions {
  const useCase = USE_CASES[useCaseId];
  const parts = buyable(catalog[category] as AnyPart[], true);

  const options = parts.map((part) => {
    const problems = problemsIfChosen(build, category, part);
    return { part, fits: problems.length === 0, meetsNeeds: meetsNeeds(category, part, useCase), problems };
  });
  const candidates = options.filter((o) => o.fits && o.meetsNeeds).map((o) => o.part);

  const share = category === "monitor" ? undefined : useCase.split[category];
  const target = budgetRupees && share ? budgetRupees * share * 1.15 : Infinity;

  let recommended: AnyPart | undefined;
  let reason: string | null = null;

  if (category === "gpu" || category === "cpu") {
    const score = (p: AnyPart) =>
      (category === "gpu" ? (gpuScore(p as Gpu) ?? 0) : cpuScore(p as Cpu, useCase.gaming)) * brandFactor(category, p);
    const affordable = candidates.filter((p) => p.priceRupees! <= target);
    recommended = [...(affordable.length > 0 ? affordable : candidates)].sort(
      (a, b) => score(b) - score(a) || a.priceRupees! - b.priceRupees!,
    )[0];
    if (recommended) {
      reason =
        target === Infinity
          ? `The fastest option that fits your other parts, for ${useCase.label.toLowerCase()}.`
          : `The fastest option at around ${rupees(target)} or less, for ${useCase.label.toLowerCase()}.`;
    }
  } else {
    const clean = candidates.filter((p) => fitsCleanly(build, category, p));
    const byPrice = [...(clean.length > 0 ? clean : candidates)].sort((a, b) => a.priceRupees! - b.priceRupees!);
    recommended = preferredBrand(category, byPrice);
    if (recommended) {
      reason =
        recommended === byPrice[0]
          ? "The cheapest option that works with everything you've picked, with room to spare."
          : "A brand we recommend for this part, close in price to the cheapest option, and it works with everything you've picked.";
    }
  }

  const order = (o: (typeof options)[number]) => (o.part === recommended ? 0 : o.fits && o.meetsNeeds ? 1 : o.fits ? 2 : 3);
  options.sort((a, b) => order(a) - order(b) || brandRank(category, a.part) - brandRank(category, b.part) || a.part.priceRupees! - b.part.priceRupees!);

  return {
    category,
    recommendedSlug: recommended?.slug ?? null,
    reason,
    options: options.map((o) => ({ slug: o.part.slug, fits: o.fits, meetsNeeds: o.meetsNeeds, problems: o.problems })),
  };
}
