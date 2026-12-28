import type { FormFactor } from "@pcb/shared";

export type GpuFit = { match: RegExp; lengthMm: number; thicknessMm: number; source: string };
export type CoolerFit = { match: RegExp; heightMm: number; tdpRatingW?: number; source: string };
export type CaseFit = {
  match: RegExp;
  maxGpuLengthMm: number;
  maxCoolerHeightMm: number;
  radiatorSupportMm: number[] | null;
  motherboardSupport?: FormFactor[];
  source: string;
};

const ATX: FormFactor[] = ["ATX", "Micro-ATX", "Mini-ITX"];
const MATX: FormFactor[] = ["Micro-ATX", "Mini-ITX"];

export const GPU_FITS: GpuFit[] = [
  { match: /MSI .*5070 TI .*SHADOW 3X/, lengthMm: 303, thicknessMm: 49, source: "msi.com GeForce-RTX-5070-Ti-16G-SHADOW-3X-OC" },
  { match: /MSI .*5070 TI .*VENTUS 3X/, lengthMm: 303, thicknessMm: 49, source: "msi.com GeForce-RTX-5070-Ti-16G-VENTUS-3X-OC" },
  { match: /MSI .*5080 .*VENTUS 3X/, lengthMm: 303, thicknessMm: 49, source: "msi.com GeForce-RTX-5080-16G-VENTUS-3X-OC" },
  { match: /MSI .*5070 .*GAMING TRIO/, lengthMm: 338, thicknessMm: 50, source: "msi.com GeForce-RTX-5070-12G-GAMING-TRIO-OC" },
  { match: /MSI .*5070 .*SHADOW 2X/, lengthMm: 231, thicknessMm: 50, source: "msi.com GeForce-RTX-5070-12G-SHADOW-2X-OC" },
  { match: /MSI .*5070 .*VENTUS 2X/, lengthMm: 236, thicknessMm: 50, source: "msi.com GeForce-RTX-5070-12G-VENTUS-2X-OC" },
  { match: /MSI .*5060 TI .*SHADOW 2X/, lengthMm: 226, thicknessMm: 41, source: "msi.com GeForce-RTX-5060-Ti-16G-SHADOW-2X-OC-PLUS" },
  { match: /MSI .*5060 TI .*VENTUS 2X/, lengthMm: 227, thicknessMm: 41, source: "msi.com GeForce-RTX-5060-Ti-16G-VENTUS-2X-OC-PLUS" },
  { match: /MSI .*5060 TI .*INSPIRE 2X/, lengthMm: 204, thicknessMm: 50, source: "msi.com GeForce-RTX-5060-Ti-8G-INSPIRE-2X-OC" },
  { match: /MSI .*5060 .*INSPIRE 2X/, lengthMm: 204, thicknessMm: 41, source: "msi.com GeForce-RTX-5060-8G-INSPIRE-2X-OC" },
  { match: /MSI .*5060 .*VENTUS 2X/, lengthMm: 197, thicknessMm: 41, source: "msi.com GeForce-RTX-5060-8G-VENTUS-2X-OC" },
  { match: /MSI .*5050 .*GAMING/, lengthMm: 202, thicknessMm: 41, source: "msi.com GeForce-RTX-5050-8G-GAMING-OC" },
  { match: /MSI .*5050 .*SHADOW 2X/, lengthMm: 197, thicknessMm: 40, source: "msi.com GeForce-RTX-5050-8G-SHADOW-2X-OC" },
  { match: /MSI .*5050 .*VENTUS 2X/, lengthMm: 197, thicknessMm: 41, source: "msi.com GeForce-RTX-5050-8G-VENTUS-2X-OC" },
  { match: /MSI .*3050 .*VENTUS 2X XS/, lengthMm: 205, thicknessMm: 45, source: "msi.com GeForce-RTX-3050-VENTUS-2X-XS-8G-OC" },
  { match: /MSI .*3060 .*VENTUS 2X/, lengthMm: 235, thicknessMm: 42, source: "msi.com GeForce-RTX-3060-VENTUS-2X-12G-OC" },
  { match: /ZOTAC .*5090 .*AMP EXTREME/, lengthMm: 332.1, thicknessMm: 69.6, source: "zotac.com RTX 5090 AMP Extreme INFINITY" },
  { match: /ZOTAC .*5080 .*AMP EXTREME/, lengthMm: 332.1, thicknessMm: 69.6, source: "zotac.com RTX 5080 AMP Extreme INFINITY" },
  { match: /ZOTAC .*5080 .*SOLID CORE/, lengthMm: 303.5, thicknessMm: 55.7, source: "zotac.com RTX 5080 SOLID CORE OC" },
  { match: /ZOTAC .*5080 .*SOLID/, lengthMm: 329.7, thicknessMm: 67.8, source: "zotac.com RTX 5080 SOLID OC" },
  { match: /ZOTAC .*5070 TI .*AMP EXTREME/, lengthMm: 332.1, thicknessMm: 69.6, source: "zotac.com RTX 5070 Ti AMP Extreme INFINITY ULTRA" },
  { match: /ZOTAC .*5070 TI .*SOLID CORE/, lengthMm: 303.5, thicknessMm: 55.7, source: "zotac.com RTX 5070 Ti SOLID CORE OC White" },
  { match: /ZOTAC .*5070 TI .*SOLID SFF/, lengthMm: 304.4, thicknessMm: 41.6, source: "zotac.com RTX 5070 Ti SOLID SFF OC" },
  { match: /ZOTAC .*5070 .*AMP/, lengthMm: 304.4, thicknessMm: 41.6, source: "zotac.com RTX 5070 AMP White Edition" },
  { match: /ZOTAC .*5070 .*SOLID/, lengthMm: 304.4, thicknessMm: 41.6, source: "zotac.com RTX 5070 SOLID OC" },
  { match: /ZOTAC .*5070 .*TWIN EDGE/, lengthMm: 241.5, thicknessMm: 40.6, source: "zotac.com RTX 5070 Twin Edge OC" },
  { match: /ZOTAC .*5060 .*SOLO/, lengthMm: 164.5, thicknessMm: 36.4, source: "zotac.com RTX 5060 SOLO" },
  { match: /ZOTAC .*50[56]0 .*(TWIN EDGE|AMP)/, lengthMm: 220.5, thicknessMm: 41.6, source: "zotac.com RTX 5060 / 5060 Ti / 5050 Twin Edge and AMP" },
  { match: /ZOTAC .*3050 .*TWIN EDGE .*\b6 ?GB?\b|ZOTAC .*3050 .*\b6 ?GB?\b.*TWIN EDGE/, lengthMm: 161.9, thicknessMm: 40.2, source: "zotac.com RTX 3050 6GB Twin Edge OC" },
  { match: /COLORFUL .*5070 TI .*BATTLE AX/, lengthMm: 330.6, thicknessMm: 60, source: "retailer listings (datablitz, tpstech) 330.6 x 140 x 60 mm" },
  { match: /COLORFUL .*50[5-7]0 .*(BATTLE AX|NB) DUO/, lengthMm: 231, thicknessMm: 42, source: "en.colorful.cn NB DUO release: 231 mm, two slots" },
  { match: /COLORFUL .*IGAME .*50[5-7]0 .*ULTRA (W )?DUO/, lengthMm: 231, thicknessMm: 49, source: "colorful.cn iGame Ultra DUO: 231 x 120 x 49 mm" },
  { match: /ASROCK .*9070 XT .*CHALLENGER/, lengthMm: 290, thicknessMm: 56, source: "asrock.com Radeon RX 9070 XT Challenger 16GB" },
  { match: /ASROCK .*9060 XT .*CHALLENGER/, lengthMm: 249, thicknessMm: 41, source: "asrock.com Radeon RX 9060 XT Challenger 16GB OC" },
];

export const COOLER_FITS: CoolerFit[] = [
  { match: /ARCTIC .*FREEZER 36/, heightMm: 159, source: "arctic.de Freezer 36 spec sheet" },
  { match: /DEEPCOOL .*AK400 DIGITAL/, heightMm: 157, source: "deepcool.com AK400 DIGITAL SE" },
  { match: /DEEPCOOL .*AK620/, heightMm: 159, source: "deepcool.com AK620 G2" },
  { match: /DEEPCOOL .*AG620/, heightMm: 161, source: "deepcool.com AG620 DIGITAL (tallest AG620 variant)" },
  { match: /HYPER 212 SPECTRUM/, heightMm: 159, source: "coolermaster.com Hyper 212 Spectrum: V1 158.8 mm, V3 152 mm; taller used" },
  { match: /HYPER 620S/, heightMm: 155, source: "coolermaster.com Hyper 620S" },
  { match: /COREFROZR AA13/, heightMm: 152, tdpRatingW: 240, source: "msi.com MAG COREFROZR AA13" },
  { match: /COREFROZR AR15/, heightMm: 155, source: "msi.com PRO COREFROZR AR15" },
  { match: /ANTEC .*F620/, heightMm: 157, tdpRatingW: 255, source: "antec F620 Digital Pro: 157 mm, 255 W" },
];

export const CASE_FITS: CaseFit[] = [
  { match: /MAG FORGE 120A/, maxGpuLengthMm: 330, maxCoolerHeightMm: 160, radiatorSupportMm: [120, 140, 240], motherboardSupport: ATX, source: "msi.com MAG FORGE 120A AIRFLOW" },
  { match: /MAG FORGE 130A/, maxGpuLengthMm: 330, maxCoolerHeightMm: 160, radiatorSupportMm: null, motherboardSupport: ATX, source: "msi.com MAG FORGE 130A AIRFLOW" },
  { match: /MAG FORGE 32[01]R/, maxGpuLengthMm: 390, maxCoolerHeightMm: 160, radiatorSupportMm: [120, 140, 240, 280, 360], motherboardSupport: ATX, source: "msi.com MAG FORGE 320R / 321R AIRFLOW" },
  { match: /MAG FORGE 340R/, maxGpuLengthMm: 390, maxCoolerHeightMm: 160, radiatorSupportMm: [120, 240, 360], motherboardSupport: ATX, source: "msi.com MAG FORGE 340R AIRFLOW" },
  { match: /MAG PANO 110R/, maxGpuLengthMm: 400, maxCoolerHeightMm: 160, radiatorSupportMm: null, motherboardSupport: ATX, source: "msi.com MAG PANO 110R PZ" },
  { match: /PRO FORGE M051A/, maxGpuLengthMm: 300, maxCoolerHeightMm: 160, radiatorSupportMm: null, motherboardSupport: MATX, source: "msi.com PRO FORGE M051A" },
  { match: /CC550/, maxGpuLengthMm: 317, maxCoolerHeightMm: 163, radiatorSupportMm: [120, 240], motherboardSupport: ATX, source: "deepcool.com CC550 4F" },
  { match: /CH160 PLUS/, maxGpuLengthMm: 328, maxCoolerHeightMm: 164, radiatorSupportMm: [120, 240], motherboardSupport: MATX, source: "deepcool.com CH160 PLUS (328 mm with front fan)" },
  { match: /CH160/, maxGpuLengthMm: 230, maxCoolerHeightMm: 172, radiatorSupportMm: [], motherboardSupport: ["Mini-ITX"], source: "deepcool.com CH160: 230 mm GPU with an ATX power supply" },
  { match: /HYTE .*Y70/, maxGpuLengthMm: 422, maxCoolerHeightMm: 180, radiatorSupportMm: [120, 140, 240, 280, 360], motherboardSupport: ATX, source: "hyte.com Y70" },
  { match: /HYTE .*Y60/, maxGpuLengthMm: 375, maxCoolerHeightMm: 160, radiatorSupportMm: [120, 140, 240, 280, 360], motherboardSupport: ATX, source: "hyte.com Y60" },
  { match: /ANTEC .*CX300/, maxGpuLengthMm: 420, maxCoolerHeightMm: 170, radiatorSupportMm: [120, 240, 360], motherboardSupport: ATX, source: "antec.com CX300 ARGB" },
  { match: /ANTEC .*C5\b/, maxGpuLengthMm: 410, maxCoolerHeightMm: 160, radiatorSupportMm: [120, 140, 240, 280, 360], motherboardSupport: ATX, source: "antec.com C5 ARGB" },
  { match: /ELITE 681/, maxGpuLengthMm: 410, maxCoolerHeightMm: 160, radiatorSupportMm: [120, 240, 280, 360], motherboardSupport: ATX, source: "coolermaster.com Elite 681" },
  { match: /QUBE 500/, maxGpuLengthMm: 360, maxCoolerHeightMm: 164, radiatorSupportMm: [120, 140, 240, 280], motherboardSupport: ATX, source: "coolermaster.com QUBE 500 (164 mm with water cooling bracket)" },
  { match: /H570/, maxGpuLengthMm: 375, maxCoolerHeightMm: 160, radiatorSupportMm: [120, 140, 240, 280, 360], motherboardSupport: ATX, source: "thermaltake.com H570 TG ARGB" },
  { match: /CRYSTAL X6/, maxGpuLengthMm: 420, maxCoolerHeightMm: 167, radiatorSupportMm: [120, 240, 280, 360], motherboardSupport: ATX, source: "antesports.com Crystal X6 (lower of the two cooler figures listed)" },
  { match: /CRYSTAL X3/, maxGpuLengthMm: 390, maxCoolerHeightMm: 165, radiatorSupportMm: [120, 240, 360], motherboardSupport: ATX, source: "retailer listings Crystal X3 LCD" },
  { match: /CRYSTAL Z2/, maxGpuLengthMm: 330, maxCoolerHeightMm: 155, radiatorSupportMm: null, motherboardSupport: MATX, source: "antesports.com Crystal Z2 and its manual" },
  { match: /ZEN WOOD C3/, maxGpuLengthMm: 410, maxCoolerHeightMm: 181, radiatorSupportMm: null, motherboardSupport: ATX, source: "retailer listing (elitehubs) Zen Wood C3" },
  { match: /CORSAIR .*(FE|FRAME) 5000/, maxGpuLengthMm: 425, maxCoolerHeightMm: 175, radiatorSupportMm: [120, 140, 240, 280, 360, 420], motherboardSupport: ATX, source: "corsair.com FRAME 5000D RS (425 mm with front fans)" },
  { match: /FT418/, maxGpuLengthMm: 400, maxCoolerHeightMm: 157, radiatorSupportMm: [120, 240, 360], motherboardSupport: ATX, source: "retailer listings darkFlash FT418 PRO" },
  { match: /ZOTAC .*ALLOY/, maxGpuLengthMm: 412, maxCoolerHeightMm: 170, radiatorSupportMm: [120, 140, 240, 280, 360], motherboardSupport: MATX, source: "zotac.com ZOTAC GAMING Alloy mATX" },
];

export function normalise(name: string): string {
  return ` ${name.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim()} `;
}

export function findFit<T extends { match: RegExp }>(table: T[], name: string): T | undefined {
  const key = normalise(name);
  return table.find((row) => row.match.test(key));
}

export function slotsFor(thicknessMm: number): string {
  if (thicknessMm <= 42) return "2";
  if (thicknessMm <= 56) return "2.5";
  if (thicknessMm <= 62) return "3";
  return "3.5";
}
