import { type Prebuild, type PrebuildPage, type PrebuildRange, PREBUILD_PAGES, PREBUILDS } from "@pcb/shared";

export { PREBUILD_PAGES, PREBUILDS, type Prebuild, type PrebuildPage, type PrebuildRange };

export const lakhLabel = (lakh: number) => `₹${lakh.toFixed(2)}L`;

export const prebuildImage = (slug: string, index: number) => `/builds/ready/${slug}/${index + 1}.webp`;
export const prebuildCover = (slug: string) => `/builds/ready/${slug}/0.webp`;
export const prebuildPdf = (slug: string) => `/builds/ready/${slug}/brochure.pdf`;

export function prebuildMessage(range: PrebuildRange, build: Prebuild) {
  return [
    `Hi Digibuggy, I'm interested in the ${lakhLabel(build.lakh)} ${range.name} build:`,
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
    "Is it available, and what's today's price?",
  ].join("\n");
}

export const pageForRange = (range: string) => PREBUILD_PAGES.find((p) => p.range === range);
export const rangeFor = (page: PrebuildPage) => PREBUILDS.find((r) => r.slug === page.range)!;
