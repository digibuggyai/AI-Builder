import { brandFactor, brandRank } from "./brands";
import { checkBuild, problemsIfChosen } from "./check";
import { USE_CASES, type UseCase, type UseCaseId } from "./profiles";
import { cpuScore, gpuScore, gpuWorkScore } from "./scores";
import type { Build, Catalog, Category, Cooler, Cpu, Gpu, Issue, Monitor, Motherboard, PartByCategory, Psu, Ram, Storage } from "./types";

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
  const gpuValue = (g: Gpu) => (useCase.gaming ? gpuScore(g) : gpuWorkScore(g)) ?? ((g.priceRupees ?? 0) / maxGpuPrice) * 100;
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

export const PLATFORMS = ["Intel", "AMD"] as const;
export type Platform = (typeof PLATFORMS)[number];

export type RecommendOptions = { platform?: Platform | null; monitor?: boolean };

type MonitorNeed = { minWidth: number; minHz: number; share: number; fast: boolean };

const MONITOR_NEEDS: Record<UseCaseId, MonitorNeed> = {
  esports: { minWidth: 1920, minHz: 144, share: 0.12, fast: true },
  "gaming-1080p": { minWidth: 1920, minHz: 144, share: 0.12, fast: true },
  "gaming-1440p": { minWidth: 2560, minHz: 144, share: 0.13, fast: true },
  "gaming-4k": { minWidth: 3840, minHz: 60, share: 0.15, fast: true },
  streaming: { minWidth: 1920, minHz: 144, share: 0.12, fast: true },
  "video-editing": { minWidth: 2560, minHz: 60, share: 0.13, fast: false },
  "3d-design": { minWidth: 2560, minHz: 60, share: 0.13, fast: false },
  "ai-ml": { minWidth: 2560, minHz: 60, share: 0.1, fast: false },
  coding: { minWidth: 1920, minHz: 60, share: 0.1, fast: false },
  office: { minWidth: 1920, minHz: 60, share: 0.08, fast: false },
};

function monitorScore(m: Monitor, need: MonitorNeed): number {
  const hz = m.refreshHz ?? 60;
  const width = m.widthPx ?? 0;
  const goodPanel = m.panel === "IPS" || m.panel === "OLED" ? 1 : 0;
  return need.fast ? hz * 2 + width / 40 + goodPanel * 20 : width / 10 + goodPanel * 80 + hz / 4;
}

export function pickMonitor(catalog: Catalog, useCaseId: UseCaseId, budgetRupees: number): Monitor | undefined {
  const need = MONITOR_NEEDS[useCaseId];
  for (const prebook of [false, true]) {
    const pool = buyable(catalog.monitor ?? [], prebook);
    if (pool.length === 0) continue;
    const suits = pool.filter((m) => (m.widthPx ?? 0) >= need.minWidth && (m.refreshHz ?? 60) >= need.minHz);
    const cap = budgetRupees * need.share;
    const affordable = suits.filter((m) => m.priceRupees! <= cap);
    if (affordable.length > 0) {
      return affordable.sort((a, b) => monitorScore(b, need) - monitorScore(a, need) || a.priceRupees! - b.priceRupees!)[0];
    }
    const fallback = suits.length > 0 ? suits : pool;
    return [...fallback].sort((a, b) => a.priceRupees! - b.priceRupees!)[0];
  }
  return undefined;
}

export type Recommendation =
  | { ok: true; useCase: UseCaseId; budgetRupees: number; build: Build; totalRupees: number; issues: Issue[] }
  | { ok: false; reason: string; cheapestRupees: number | null };

export function recommendBuild(catalog: Catalog, useCaseId: UseCaseId, budgetRupees: number, options: RecommendOptions = {}): Recommendation {
  const useCase = USE_CASES[useCaseId];
  const platform = options.platform ?? null;
  const parts = platform ? { ...catalog, cpu: catalog.cpu.filter((c) => c.brand === platform) } : catalog;
  const monitor = options.monitor ? pickMonitor(catalog, useCaseId, budgetRupees) : undefined;
  const extra = monitor?.priceRupees ?? 0;
  const pcBudget = budgetRupees - extra;
  const withMonitor = (build: Build): Build => (monitor ? { ...build, monitor } : build);

  for (const prebook of [false, true]) {
    const withinBudget = rankedPairs(parts, useCase, prebook)
      .filter((p) => p.price < pcBudget)
      .sort((a, b) => b.score - a.score || a.price - b.price);

    for (const pair of withinBudget.slice(0, MAX_ATTEMPTS)) {
      const found = fitBudget(parts, pair, useCase, prebook, pcBudget);
      if (found) {
        const build = withMonitor(found);
        return { ok: true, useCase: useCaseId, budgetRupees, build, totalRupees: totalRupees(build), issues: checkBuild(build) };
      }
    }
  }

  let cheapest: number | null = null;
  for (const pair of rankedPairs(parts, useCase, true).sort((a, b) => a.price - b.price).slice(0, 60)) {
    const build = tryPair(parts, pair, useCase, true, NO_BRANDS)?.build;
    if (build) cheapest = Math.min(cheapest ?? Infinity, totalRupees(build) + extra);
  }

  const what = `${platform ? `${platform} ` : ""}${useCase.label.toLowerCase()} PC${monitor ? " with a monitor" : ""}`;
  return cheapest == null
    ? { ok: false, reason: `There aren't enough parts in stock to build ${/^[aeiouAEIO]/.test(what) ? "an" : "a"} ${what} right now.`, cheapestRupees: null }
    : { ok: false, reason: `The cheapest ${what} we can make right now costs ${rupees(cheapest)}.`, cheapestRupees: cheapest };
}
