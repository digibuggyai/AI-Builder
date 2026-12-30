import type { FormFactor } from "@pcb/shared";

export type GpuFit = { match: RegExp; lengthMm: number; thicknessMm: number; psuW?: number; source: string };
export type CoolerFit = { match: RegExp; heightMm: number; tdpRatingW?: number; source: string };
export type BoardFit = {
  match: RegExp;
  ramSlots: number | null;
  maxRamGb: number | null;
  m2Slots: number | null;
  sataPorts: number | null;
  formFactor?: FormFactor;
};
export type SsdSpeed = { match: RegExp; readMbps: number; writeMbps?: number };
export type RamLatency = { match: RegExp; casLatency: number };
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
  { match: /ASROCK .*RX 9070 XT .*TAICHI/, lengthMm: 330, thicknessMm: 67, psuW: 850, source: "asrock.com RX 9070 XT Taichi 16GB OC" },
  { match: /ASROCK .*RX 9070 XT .*STEEL LEGEND/, lengthMm: 298, thicknessMm: 58, psuW: 800, source: "asrock.com RX 9070 XT Steel Legend 16GB" },
  { match: /ASROCK .*RX 9070 (?!XT).*CHALLENGER/, lengthMm: 290, thicknessMm: 51, source: "asrock.com RX 9070 Challenger 16GB" },
  { match: /ASROCK .*RX 9070 (?!XT).*STEEL LEGEND/, lengthMm: 298, thicknessMm: 58, source: "asrock.com RX 9070 Steel Legend 16GB OC" },
  { match: /ASROCK .*RX 9060 XT .*STEEL LEGEND .*16GB/, lengthMm: 298, thicknessMm: 51, psuW: 550, source: "asrock.com RX 9060 XT Steel Legend 16GB OC" },
  { match: /ASROCK .*RX 9050 .*CHALLENGER/, lengthMm: 249, thicknessMm: 41, source: "asrock.com RX 9050 Challenger 8GB" },
  { match: /ASROCK .*RX 7900 XTX .*AQUA/, lengthMm: 275, thicknessMm: 22, psuW: 1000, source: "asrock.com RX 7900 XTX Aqua 24GB OC" },
  { match: /ASROCK .*RX 7900 XTX .*TAICHI/, lengthMm: 345, thicknessMm: 61, source: "asrock.com RX 7900 XTX Taichi 24GB OC" },
  { match: /ASROCK .*RX 7900 XT .*TAICHI/, lengthMm: 345, thicknessMm: 61, source: "RX 7900 XT Taichi, same cooler as the XTX Taichi (vortez.net)" },
  { match: /ASROCK .*RX 7900 GRE .*CHALLENGER/, lengthMm: 269, thicknessMm: 51, psuW: 750, source: "asrock.com RX 7900 GRE Challenger 16GB OC" },
  { match: /ASROCK .*RX 7800 XT .*CHALLENGER/, lengthMm: 267, thicknessMm: 51, psuW: 750, source: "asrock.com RX 7800 XT Challenger 16GB OC" },
  { match: /ASROCK .*RX 7800 XT .*STEEL LEGEND/, lengthMm: 304, thicknessMm: 56, psuW: 750, source: "asrock.com RX 7800 XT Steel Legend 16GB OC" },
  { match: /ASROCK .*RX 7800 XT .*PHANTOM GAMING/, lengthMm: 328, thicknessMm: 53, psuW: 750, source: "asrock.com RX 7800 XT Phantom Gaming 16GB OC" },
  { match: /ASROCK .*RX 7700 XT .*CHALLENGER/, lengthMm: 267, thicknessMm: 51, psuW: 750, source: "asrock.com RX 7700 XT Challenger 12GB OC" },
  { match: /ASROCK .*RX 7700 XT .*STEEL LEGEND/, lengthMm: 306, thicknessMm: 56, psuW: 750, source: "asrock.com RX 7700 XT Steel Legend 12GB OC" },
  { match: /ASROCK .*RX 7700 XT .*PHANTOM GAMING/, lengthMm: 328, thicknessMm: 52, psuW: 750, source: "asrock.com RX 7700 XT Phantom Gaming 12GB OC" },
  { match: /ASROCK .*RX 7600 XT .*STEEL LEGEND/, lengthMm: 304, thicknessMm: 51, psuW: 650, source: "asrock.com RX 7600 XT Steel Legend 16GB OC" },
  { match: /ASROCK .*RX 7600 (?!XT).*CHALLENGER/, lengthMm: 269, thicknessMm: 41, source: "asrock.com RX 7600 Challenger 8GB OC" },
  { match: /ASROCK .*RX 7600 (?!XT).*PHANTOM GAMING/, lengthMm: 305, thicknessMm: 48, source: "asrock.com RX 7600 Phantom Gaming 8GB OC" },
  { match: /ASROCK .*RX 6600 .*CHALLENGER D/, lengthMm: 269, thicknessMm: 41, psuW: 500, source: "asrock.com RX 6600 Challenger D 8GB" },
  { match: /ASROCK .*RX 6500 XT .*PHANTOM GAMING D/, lengthMm: 240, thicknessMm: 42, source: "asrock.com RX 6500 XT Phantom Gaming D 4GB OC" },
  { match: /ASROCK .*RX 6400 .*CHALLENGER ITX/, lengthMm: 162, thicknessMm: 39, source: "asrock.com RX 6400 Challenger ITX 4GB" },
  { match: /COLORFUL .*IGAME .*5070 .*ULTRA W OC/, lengthMm: 300.5, thicknessMm: 50, source: "colorful iGame RTX 5070 Ultra W OC" },
  { match: /COLORFUL .*3060 .*(BATTLE AX|NB) DUO/, lengthMm: 253.4, thicknessMm: 41, source: "retailer listings, V2-V: 253.4 x 132.5 x 41 mm" },
  { match: /COLORFUL .*3050 .*NB DUO/, lengthMm: 255, thicknessMm: 41, source: "colorful RTX 3050 NB DUO V2-V" },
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
  { match: /GAMDIAS .*BOREAS M2 51D/, heightMm: 159, tdpRatingW: 180, source: "gamdias BOREAS M2-51D" },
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
  { match: /ANT VALUE VM41/, maxGpuLengthMm: 290, maxCoolerHeightMm: 155, radiatorSupportMm: [120, 240, 360], motherboardSupport: ATX, source: "retailer listings Ant Value VM41" },
];

export const BOARD_FITS: BoardFit[] = [
  { match: / ANT VALUE B450MAD4/, ramSlots: 2, maxRamGb: null, m2Slots: 1, sataPorts: 4, formFactor: "Micro-ATX" },
  { match: / A620M HDV M 2/, ramSlots: 2, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / B450M STEEL LEGEND/, ramSlots: 4, maxRamGb: 64, m2Slots: 2, sataPorts: 4 },
  { match: / B760M PG LIGHTNING WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / ASROCK B850 PRO A WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / X870 PRO RS WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 3, sataPorts: 4 },
  { match: / X870 STEEL LEGEND WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 3, sataPorts: null },
  { match: / PRIME B650M A WIFI II/, ramSlots: 4, maxRamGb: null, m2Slots: null, sataPorts: 4 },
  { match: / PRIME H610M CS/, ramSlots: 2, maxRamGb: null, m2Slots: 1, sataPorts: null },
  { match: / PRIME Z790 A WIFI/, ramSlots: 4, maxRamGb: 192, m2Slots: 4, sataPorts: 4 },
  { match: / PROART X670E CREATOR/, ramSlots: 4, maxRamGb: 128, m2Slots: 4, sataPorts: 4 },
  { match: / COLORFUL .*B450M K/, ramSlots: null, maxRamGb: null, m2Slots: 1, sataPorts: null },
  { match: / COLORFUL .*B850M T/, ramSlots: null, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / COLORFUL .*H610M D/, ramSlots: 2, maxRamGb: 64, m2Slots: 1, sataPorts: 4 },
  { match: / COLORFUL .*H810M A/, ramSlots: null, maxRamGb: 96, m2Slots: null, sataPorts: 4 },
  { match: / GIGABYTE A520M K V2/, ramSlots: null, maxRamGb: null, m2Slots: 1, sataPorts: null },
  { match: / B550M AORUS ELITE AX/, ramSlots: 4, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / MSI A520M A PRO/, ramSlots: 2, maxRamGb: 64, m2Slots: 1, sataPorts: 4 },
  { match: / MSI PRO A620M E/, ramSlots: 2, maxRamGb: 128, m2Slots: 1, sataPorts: 4 },
  { match: / MSI B450M PRO VDH MAX/, ramSlots: 4, maxRamGb: 128, m2Slots: 1, sataPorts: 4 },
  { match: / MSI B450M A PRO MAX II/, ramSlots: 2, maxRamGb: 64, m2Slots: 1, sataPorts: 4 },
  { match: / MSI PRO B550M P /, ramSlots: 4, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / MSI B550 A PRO/, ramSlots: 4, maxRamGb: null, m2Slots: 2, sataPorts: 6 },
  { match: / MSI B550M PRO VDH WIFI/, ramSlots: 4, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / MSI B550M A PRO/, ramSlots: 2, maxRamGb: null, m2Slots: 1, sataPorts: 4 },
  { match: / B550 TOMAHAWK MAX WIFI/, ramSlots: 4, maxRamGb: 128, m2Slots: 2, sataPorts: 6 },
  { match: / B550M MORTAR MAX WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 2, sataPorts: 6 },
  { match: / MPG B550 GAMING PLUS/, ramSlots: 4, maxRamGb: null, m2Slots: 2, sataPorts: 6 },
  { match: / MSI (MAG|MPG) B650 EDGE WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 6 },
  { match: / MSI B650M GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / B650 CARBON WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 6 },
  { match: / MSI PRO B650 P WIFI/, ramSlots: null, maxRamGb: null, m2Slots: 2, sataPorts: 6 },
  { match: / MSI PRO B650 VC WIFI II/, ramSlots: 2, maxRamGb: 128, m2Slots: 3, sataPorts: 4 },
  { match: / MSI PRO B650M A WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / MSI PRO B650M P /, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / B760M GAMING PLUS WIFI DDR4/, ramSlots: 4, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / B760M GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / PRO B760M A WIFI DDR4/, ramSlots: 4, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / PRO B760M A WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / PRO B760M P DDR4/, ramSlots: 4, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / PRO B760M P /, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / B760M BOMBER WIFI/, ramSlots: 2, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / B760M E DDR4/, ramSlots: 2, maxRamGb: null, m2Slots: 1, sataPorts: 4 },
  { match: / B760M E /, ramSlots: 2, maxRamGb: 128, m2Slots: 1, sataPorts: 4 },
  { match: / B840 GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / B840M GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / B840M GAMING WIFI/, ramSlots: 2, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / PRO B840 P WIFI/, ramSlots: null, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / PRO B840M B /, ramSlots: 2, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / PRO B840M P WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / B850 GAMING PRO WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / MSI (PRO )?B850 S WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / MAG B850 GAMING PLUS MAX WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / MSI B850 GAMING PLUS WIFI (?!6E)/, ramSlots: 4, maxRamGb: null, m2Slots: 3, sataPorts: 4 },
  { match: / B850M GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / B850M GAMING WIFI6E/, ramSlots: 2, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / B850M GAMING WIFI /, ramSlots: 2, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / B850 TOMAHAWK MAX WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 4, sataPorts: 4 },
  { match: / B850 TOMAHAWK WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 3, sataPorts: 4 },
  { match: / B850M MORTAR WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / B850 EDGE TI WIFI/, ramSlots: null, maxRamGb: null, m2Slots: 4, sataPorts: 4 },
  { match: / B850I EDGE TI WIFI/, ramSlots: 2, maxRamGb: 128, m2Slots: 2, sataPorts: 2 },
  { match: / MSI PRO B850 P WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / MSI PRO B850M A WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 2, sataPorts: 4 },
  { match: / MSI PRO B850M P WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / B860 GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 3, sataPorts: 4 },
  { match: / B860 TOMAHAWK WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / B860M GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / B860M GAMING WIFI/, ramSlots: 2, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / MSI (PRO )?B860M A WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / MSI (PRO )?B860M P WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 2, sataPorts: 4 },
  { match: / MSI (PRO )?B860M S /, ramSlots: 2, maxRamGb: 128, m2Slots: 1, sataPorts: 4 },
  { match: / MSI (PRO )?B860M E /, ramSlots: 2, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / MSI (PRO )?B860M B WIFI/, ramSlots: 2, maxRamGb: 128, m2Slots: 2, sataPorts: 4 },
  { match: / H410M A PRO/, ramSlots: 2, maxRamGb: 64, m2Slots: 1, sataPorts: 4 },
  { match: / H610M S (WIFI DDR4|DDR4 WIFI)/, ramSlots: 2, maxRamGb: 64, m2Slots: 1, sataPorts: 2 },
  { match: / H610M S DDR4/, ramSlots: 2, maxRamGb: 64, m2Slots: null, sataPorts: 2 },
  { match: / H610M S /, ramSlots: 2, maxRamGb: 128, m2Slots: 1, sataPorts: 2 },
  { match: / H610M E DDR4/, ramSlots: 2, maxRamGb: 64, m2Slots: 1, sataPorts: 4 },
  { match: / H610M E /, ramSlots: 2, maxRamGb: 96, m2Slots: 1, sataPorts: 4 },
  { match: / H610M G /, ramSlots: 2, maxRamGb: null, m2Slots: 1, sataPorts: 4 },
  { match: / H810M GAMING WIFI/, ramSlots: 2, maxRamGb: 128, m2Slots: 1, sataPorts: 4 },
  { match: / MSI PRO H810M [BE] /, ramSlots: 2, maxRamGb: 128, m2Slots: 1, sataPorts: 4 },
  { match: / X570S CARBON MAX WIFI/, ramSlots: 4, maxRamGb: 128, m2Slots: 4, sataPorts: 8 },
  { match: / MSI PRO X670 P WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: null, sataPorts: null },
  { match: / X670E TOMAHAWK WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 4 },
  { match: / X670E CARBON WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 4, sataPorts: 6 },
  { match: / X670E GODLIKE/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 8, formFactor: "E-ATX" },
  { match: / X670E ACE/, ramSlots: null, maxRamGb: null, m2Slots: null, sataPorts: null, formFactor: "E-ATX" },
  { match: / X870 TOMAHAWK WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 4 },
  { match: / MSI PRO X870 P WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / X870I EDGE TI EVO WIFI/, ramSlots: 2, maxRamGb: 128, m2Slots: null, sataPorts: 2 },
  { match: / X870E GAMING PLUS MAX WIFI/, ramSlots: null, maxRamGb: null, m2Slots: 3, sataPorts: 4 },
  { match: / X870E GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / X870E TOMAHAWK (MAX )?WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 4 },
  { match: / X870E GODLIKE/, ramSlots: 4, maxRamGb: 256, m2Slots: 5, sataPorts: 4, formFactor: "E-ATX" },
  { match: / X870E CARBON WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: null },
  { match: / X870E EDGE TI WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 4 },
  { match: / MSI PRO X870E P WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / MSI (PRO )?Z790 P WIFI DDR4/, ramSlots: 4, maxRamGb: 128, m2Slots: 4, sataPorts: 6 },
  { match: / MSI (PRO )?Z790 A MAX WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 6 },
  { match: / MSI (PRO )?Z790 A WIFI II/, ramSlots: 4, maxRamGb: null, m2Slots: 4, sataPorts: 6 },
  { match: / Z790 GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 6 },
  { match: / Z790 TOMAHAWK WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 4, sataPorts: 7 },
  { match: / Z790I EDGE WIFI/, ramSlots: 2, maxRamGb: 128, m2Slots: null, sataPorts: 4 },
  { match: / Z890 TOMAHAWK WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 4, sataPorts: 4 },
  { match: / PRO Z890 P WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 4, sataPorts: 4 },
  { match: / Z890 GAMING PLUS WIFI/, ramSlots: 4, maxRamGb: null, m2Slots: 4, sataPorts: 4 },
  { match: / Z890 GAMING WIFI/, ramSlots: 4, maxRamGb: 256, m2Slots: 3, sataPorts: 4 },
  { match: / N7 B650E/, ramSlots: 4, maxRamGb: 128, m2Slots: 3, sataPorts: 4 },
];

export const SSD_SPEEDS: SsdSpeed[] = [
  { match: / MARS 980 BLADE 1TB/, readMbps: 14000, writeMbps: 10000 },
  { match: / MARS 980 BLADE 2TB/, readMbps: 14000, writeMbps: 13000 },
  { match: / MP600 PRO NH 2TB/, readMbps: 7000, writeMbps: 6500 },
  { match: / MP600 PRO NH/, readMbps: 7000 },
  { match: / MP600 ELITE 2TB/, readMbps: 7000, writeMbps: 6500 },
  { match: / MP600 MICRO 2TB/, readMbps: 7000, writeMbps: 6200 },
  { match: / MP600 MINI 2TB/, readMbps: 7000, writeMbps: 6200 },
  { match: / MP700 PRO 2TB/, readMbps: 12400, writeMbps: 11800 },
  { match: / CRUCIAL E100 480GB/, readMbps: 4700, writeMbps: 2500 },
  { match: / CRUCIAL E100 1TB/, readMbps: 5000 },
  { match: / CRUCIAL P310 .*[12]TB/, readMbps: 7100, writeMbps: 6000 },
  { match: / CRUCIAL P3 PLUS 1TB/, readMbps: 5000 },
  { match: / CRUCIAL P510 1TB/, readMbps: 11000, writeMbps: 9500 },
  { match: / CRUCIAL (1TB .*T700|T700 1TB)/, readMbps: 11700, writeMbps: 9500 },
  { match: / CRUCIAL .*BX500/, readMbps: 540, writeMbps: 500 },
  { match: / KIOXIA EXCERIA 480GB/, readMbps: 555, writeMbps: 540 },
  { match: / KIOXIA EXCERIA G3 2 ?TB/, readMbps: 10000, writeMbps: 9600 },
  { match: / SAMSUNG 9100 PRO 1TB/, readMbps: 14700, writeMbps: 13300 },
  { match: / SAMSUNG 990 PRO 2TB/, readMbps: 7450, writeMbps: 6900 },
  { match: / SAMSUNG 870 EVO/, readMbps: 560, writeMbps: 530 },
  { match: / SN5100 1TB/, readMbps: 7100, writeMbps: 6700 },
  { match: / SN7100 1TB/, readMbps: 7250, writeMbps: 6900 },
];

export const RAM_LATENCIES: RamLatency[] = [
  { match: / CRUCIAL PRO DT .* 5600 /, casLatency: 46 },
  { match: / CRUCIAL PRO DT .* 6000 /, casLatency: 48 },
  { match: / AD4U3200\d+G22 /, casLatency: 22 },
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
