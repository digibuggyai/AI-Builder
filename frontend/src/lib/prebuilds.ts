import { type Category, type Prebuild, type PrebuildPage, type PrebuildRange, PREBUILD_PAGES, PREBUILDS } from "@pcb/shared";
import { formatINR } from "./parts";

export { PREBUILD_PAGES, PREBUILDS, type Prebuild, type PrebuildPage, type PrebuildRange };

export const lakhLabel = (lakh: number) => `₹${lakh.toFixed(2)}L`;

export const prebuildImage = (slug: string, index: number) => `/builds/ready/${slug}/${index + 1}.webp`;
export const prebuildCover = (slug: string) => `/builds/ready/${slug}/0.webp`;
export const prebuildPdf = (slug: string) => `/builds/ready/${slug}/brochure.pdf`;
export const quotationPath = (id: string) => `/quotation/${id}`;

export function prebuildMessage(build: Prebuild, price: { rupees: number; live: boolean }) {
  return [
    `Hi Digibuggy, I'm interested in the ${build.name} build (${formatINR(price.rupees)}${price.live ? " today" : " listed"}):`,
    "",
    `• CPU: ${build.cpu}`,
    `• GPU: ${build.gpu}`,
    `• RAM: ${build.ram}`,
    `• Storage: ${build.storage}`,
    `• Motherboard: ${build.board}`,
    `• PSU: ${build.psu}`,
    `• Cooler: ${build.cooler}`,
    `• Case: ${build.case}`,
    "",
    price.live ? "Is it available?" : "Is it available, and what's today's price?",
  ].join("\n");
}

export const pageForRange = (range: string) => PREBUILD_PAGES.find((p) => p.range === range);
export const rangeFor = (page: PrebuildPage) => PREBUILDS.find((r) => r.slug === page.range)!;

export type ReadyLine = { slot: Category; name: string; priceRupees: number | null; inStock: boolean | null };

export type ReadyPrice = {
  lines: ReadyLine[];
  liveRupees: number | null;
  listedRupees: number;
  onDemand: boolean;
  query: string;
};

export type ReadyPrices = Record<string, ReadyPrice>;

export const listedRupees = (lakh: number) => Math.round(lakh * 100_000);

export function readyPrice(prices: ReadyPrices | null, id: string, lakh: number) {
  const live = prices?.[id]?.liveRupees ?? null;
  return live != null ? { rupees: live, live: true } : { rupees: listedRupees(lakh), live: false };
}
