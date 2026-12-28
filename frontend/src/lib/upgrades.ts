import { type Build, type Catalog, type Cpu, cpuScore, type Gpu, gpuScore, gpuWorkScore, problemsIfChosen } from "@pcb/shared";

export type SpeedFor = "gaming" | "work";
export type Alternative<T> = { part: T; deltaRupees: number; deltaPercent: number };
export type Alternatives<T> = { upgrade: Alternative<T> | null; downgrade: Alternative<T> | null };

type Priceable = { slug: string; priceRupees: number | null; inStock: boolean };

function pick<T extends Priceable>(current: T, candidates: T[], score: (p: T) => number | null, allowDown: (p: T) => boolean = () => true): Alternatives<T> {
  const base = score(current);
  const price = current.priceRupees;
  if (base == null || price == null) return { upgrade: null, downgrade: null };

  const scored = candidates
    .filter((p) => p.slug !== current.slug && p.priceRupees != null && p.inStock)
    .map((p) => ({ part: p, s: score(p), price: p.priceRupees! }))
    .filter((x): x is { part: T; s: number; price: number } => x.s != null);

  const upgrade = scored
    .filter((x) => x.price > price && x.s >= base * 1.08)
    .sort((a, b) => (b.s - base) / (b.price - price) - (a.s - base) / (a.price - price) || a.price - b.price)[0];

  const downgrade = scored
    .filter((x) => x.price <= price - 2_000 && x.s >= base * 0.7 && allowDown(x.part))
    .sort((a, b) => b.s / b.price - a.s / a.price)[0];

  const toAlt = (x: (typeof scored)[number] | undefined) =>
    x ? { part: x.part, deltaRupees: x.price - price, deltaPercent: Math.round(((x.s - base) / base) * 100) } : null;
  return { upgrade: toAlt(upgrade), downgrade: toAlt(downgrade) };
}

export function cpuAlternatives(catalog: Catalog, build: Build, current: Cpu, speedFor: SpeedFor): Alternatives<Cpu> {
  const rest: Build = { ...build, cpu: undefined };
  const fits = catalog.cpu.filter((p) => p.brand === current.brand && p.priceRupees != null && problemsIfChosen(rest, "cpu", p).length === 0);
  return pick(current, fits, (p) => cpuScore(p, speedFor === "gaming"));
}

export function gpuAlternatives(catalog: Catalog, build: Build, current: Gpu, speedFor: SpeedFor): Alternatives<Gpu> {
  const rest: Build = { ...build, gpu: undefined };
  const work = speedFor === "work";
  const fits = catalog.gpu.filter(
    (p) =>
      p.priceRupees != null &&
      problemsIfChosen(rest, "gpu", p).length === 0 &&
      (!work || p.vramGb >= current.vramGb) &&
      (!work || current.chipMaker !== "NVIDIA" || p.chipMaker === "NVIDIA"),
  );
  return pick(current, fits, work ? gpuWorkScore : gpuScore, (p) => p.vramGb >= current.vramGb);
}
