import type { Category } from "./types";

export const BRAND_PRIORITY: Partial<Record<Category, string[][]>> = {
  cpu: [["AMD"], ["Intel"]],
  gpu: [["MSI"], ["Colorful"], ["ASRock"], ["Zotac"]],
  motherboard: [["MSI"], ["ASRock"]],
  ram: [["Crucial", "Corsair", "G.Skill"], ["ADATA", "XPG"]],
  storage: [["ADATA", "XPG", "G.Skill"], ["SanDisk"]],
  cooler: [["MSI"], ["DeepCool"]],
  case: [["MSI"], ["Antec"], ["Ant Esports"], ["DeepCool"], ["Cooler Master"]],
  psu: [["MSI"], ["DeepCool"], ["Corsair"], ["EVGA"], ["Thermaltake"], ["Super Flower"]],
};

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const RANKS = new Map<Category, Map<string, number>>(
  (Object.entries(BRAND_PRIORITY) as [Category, string[][]][]).map(([category, tiers]) => [
    category,
    new Map(tiers.flatMap((tier, i) => tier.map((brand) => [key(brand), i] as const))),
  ]),
);

export function brandRank(category: Category, part: { brand: string; name: string }): number {
  const ranks = RANKS.get(category);
  if (!ranks) return 0;
  const byBrand = ranks.get(key(part.brand));
  if (byBrand != null) return byBrand;
  const name = key(part.name);
  for (const [brand, rank] of ranks) {
    if (name.startsWith(brand)) return rank;
  }
  return BRAND_PRIORITY[category]!.length;
}

export const BRAND_STEP = 0.03;

export const brandFactor = (category: Category, part: { brand: string; name: string }) => 1 - BRAND_STEP * brandRank(category, part);
