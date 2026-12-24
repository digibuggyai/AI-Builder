import { BUILD_PARTS, READY_BUILDS, READY_RANGES, type ReadyBuild } from "@pcb/shared";
import { listedRupees, quotationPath, type ReadyPrices } from "./prebuilds";

type Slot = keyof ReadyBuild["parts"];

export type HeroLine = { slot: Slot; name: string; inStock: boolean | null };

export type HeroQuote = {
  id: string;
  tab: string;
  name: string;
  range: string;
  lines: HeroLine[];
  total: number;
  live: boolean;
  quotation: string;
  change: string;
};

const PICKS: [range: string, tab: string][] = [
  ["gaming", "Gaming"],
  ["editing", "Editing"],
  ["3d", "3D"],
  ["ai", "AI / ML"],
  ["architect", "Architect"],
  ["white", "White"],
];

const ORDER: Slot[] = ["cpu", "gpu", "motherboard", "ram", "storage", "cooler", "psu", "case"];

export function heroQuotes(prices: ReadyPrices | null): HeroQuote[] {
  return PICKS.flatMap(([range, tab]) => {
    const build = READY_BUILDS.find((b) => b.range === range && b.tier === "Pro");
    if (!build) return [];
    const price = prices?.[build.id];
    const lines = ORDER.map((slot) => {
      const line = price?.lines.find((l) => l.slot === slot);
      return {
        slot,
        name: line?.name ?? BUILD_PARTS.find((p) => p.id === build.parts[slot])?.name ?? build.parts[slot],
        inStock: line?.inStock ?? null,
      };
    });
    const live = price?.liveRupees ?? null;
    return [
      {
        id: build.id,
        tab,
        name: build.name,
        range: READY_RANGES.find((r) => r.slug === range)?.name ?? tab,
        lines,
        total: live ?? listedRupees(build.lakh),
        live: live != null,
        quotation: quotationPath(build.id),
        change: price?.query ? `/advanced?${price.query}` : "/advanced",
      },
    ];
  });
}
