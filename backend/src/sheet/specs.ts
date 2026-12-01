import type { Case, Category, Cooler, Cpu, FormFactor, Gpu, MemoryType, Monitor, Motherboard, PartBase, Psu, Ram, Storage } from "@pcb/shared";

export type SheetRow = {
  id: number;
  category: string;
  group: string | null;
  name: string;
  details: string | null;
  skuId: string | null;
  pricePaise: number | null;
  inStock: boolean;
};

const BRANDS: [RegExp, string][] = [
  [/\bg\.?\s?skill\b|\bgskill\b/i, "G.Skill"],
  [/\bxpg\b|\badata\b/i, "ADATA"],
  [/\bwestern digital\b|\bwd\b/i, "WD"],
  [/\bcooler ?master\b/i, "Cooler Master"],
  [/\blian ?li\b/i, "Lian Li"],
  [/\bsuper ?flower\b/i, "Super Flower"],
  [/\bant (?:esports|value)\b/i, "Ant Esports"],
  [/\bcosmic ?byte\b/i, "Cosmic Byte"],
  [/\bthermaltake\b/i, "Thermaltake"],
  [/\bdeep ?cool\b/i, "DeepCool"],
  [/\basrock\b/i, "ASRock"],
  [/\basus\b|\brog\b/i, "ASUS"],
  [/\bgigabyte\b|\baorus\b/i, "Gigabyte"],
  [/\bcolorful\b/i, "Colorful"],
  [/\bzotac\b/i, "Zotac"],
  [/\bcorsair\b/i, "Corsair"],
  [/\bcrucial\b/i, "Crucial"],
  [/\bsamsung\b/i, "Samsung"],
  [/\bkioxia\b/i, "Kioxia"],
  [/\bsandisk\b/i, "SanDisk"],
  [/\blexar\b/i, "Lexar"],
  [/\bnzxt\b/i, "NZXT"],
  [/\bevga\b/i, "EVGA"],
  [/\bantec\b/i, "Antec"],
  [/\bfsp\b/i, "FSP"],
  [/\barctic\b/i, "Arctic"],
  [/\bgamdias\b/i, "Gamdias"],
  [/\bhyte\b/i, "Hyte"],
  [/\bicemaster\b/i, "Icemaster"],
  [/\baigo\b/i, "Aigo"],
  [/\bzion\b/i, "Zion"],
  [/\bbenq\b/i, "BenQ"],
  [/\blogitech\b/i, "Logitech"],
  [/\baula\b/i, "Aula"],
  [/\bmsi\b|^(?:mag|mpg|meg|pro)\b/i, "MSI"],
  [/\bryzen\b|\bamd\b/i, "AMD"],
  [/\bintel\b|\bcore\b/i, "Intel"],
];

export function brandOf(name: string): string {
  return BRANDS.find(([re]) => re.test(name))?.[1] ?? name.split(/\s+/)[0] ?? "Other";
}

const PREFIX = /^(?:ram|ssd|cpu cooler|cpu|power supply|cabinet|motherboard|graphic card|graphics card|keyboard mouse combo|keyboard|mouse)\s+/i;
const KEEP_UPPER = /^(?:[A-Z]{2,4}\d*|[A-Z]*\d+[A-Z\d-]*|DDR\d|ARGB|RGB|NVME|SATA|SSD|ATX|RTX|GTX|RX|XT|TI|OC|LCD|II|III|IV|AIO|WIFI|PCIE\d?)$/;

export function cleanName(raw: string): string {
  let name = raw.replace(/\s+/g, " ").trim().replace(PREFIX, "");
  const letters = name.replace(/[^A-Za-z]/g, "");
  const upper = letters.replace(/[^A-Z]/g, "").length;
  if (letters.length > 6 && upper / letters.length > 0.8) {
    name = name
      .split(" ")
      .map((w) => (KEEP_UPPER.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase()))
      .join(" ");
  }
  return name;
}

type CpuSpec = [cores: number, threads: number, base: number, boost: number, tdp: number, igpu: boolean, pcie: number];

const CPU_TABLE: Record<string, CpuSpec> = {
  "3200G": [4, 4, 3.6, 4.0, 65, true, 3],
  "3400G": [4, 8, 3.7, 4.2, 65, true, 3],
  "5500GT": [6, 12, 3.6, 4.4, 65, true, 3],
  "5500": [6, 12, 3.6, 4.2, 65, false, 3],
  "5600F": [6, 12, 3.0, 4.0, 65, false, 4],
  "5600GT": [6, 12, 3.6, 4.6, 65, true, 3],
  "5600": [6, 12, 3.5, 4.4, 65, false, 4],
  "5600X": [6, 12, 3.7, 4.6, 65, false, 4],
  "5700G": [8, 16, 3.8, 4.6, 65, true, 3],
  "7500F": [6, 12, 3.7, 5.0, 65, false, 5],
  "7600": [6, 12, 3.8, 5.1, 65, true, 5],
  "7600X": [6, 12, 4.7, 5.3, 105, true, 5],
  "8500G": [6, 12, 3.5, 5.0, 65, true, 4],
  "8600G": [6, 12, 4.3, 5.0, 65, true, 4],
  "8700G": [8, 16, 4.2, 5.1, 65, true, 4],
  "9600X": [6, 12, 3.9, 5.4, 65, true, 5],
  "7700X": [8, 16, 4.5, 5.4, 105, true, 5],
  "7800X3D": [8, 16, 4.2, 5.0, 120, true, 5],
  "9700X": [8, 16, 3.8, 5.5, 65, true, 5],
  "9800X3D": [8, 16, 4.7, 5.2, 120, true, 5],
  "9900X": [12, 24, 4.4, 5.6, 120, true, 5],
  "9950X": [16, 32, 4.3, 5.7, 170, true, 5],
  "9950X3D": [16, 32, 4.3, 5.7, 170, true, 5],
  "9950X3D2": [16, 32, 4.3, 5.6, 200, true, 5],
  "10400": [6, 12, 2.9, 4.3, 65, true, 3],
  "11600KF": [6, 12, 3.9, 4.9, 125, false, 4],
  "12100": [4, 8, 3.3, 4.3, 60, true, 5],
  "12100F": [4, 8, 3.3, 4.3, 58, false, 5],
  "12400": [6, 12, 2.5, 4.4, 65, true, 5],
  "12400F": [6, 12, 2.5, 4.4, 65, false, 5],
  "12700": [12, 20, 2.1, 4.9, 65, true, 5],
  "12700F": [12, 20, 2.1, 4.9, 65, false, 5],
  "14100": [4, 8, 3.5, 4.7, 60, true, 5],
  "14100F": [4, 8, 3.5, 4.7, 58, false, 5],
  "14400": [10, 16, 2.5, 4.7, 65, true, 5],
  "14400F": [10, 16, 2.5, 4.7, 65, false, 5],
  "14600K": [14, 20, 3.5, 5.3, 125, true, 5],
  "14700": [20, 28, 2.1, 5.4, 65, true, 5],
  "14700F": [20, 28, 2.1, 5.4, 65, false, 5],
  "14700K": [20, 28, 3.4, 5.6, 125, true, 5],
  "14700KF": [20, 28, 3.4, 5.6, 125, false, 5],
  "14900K": [24, 32, 3.2, 6.0, 125, true, 5],
  "14900KF": [24, 32, 3.2, 6.0, 125, false, 5],
  "14900KS": [24, 32, 3.2, 6.2, 150, true, 5],
  "225F": [10, 10, 3.3, 4.9, 65, false, 5],
  "245K": [14, 14, 4.2, 5.2, 125, true, 5],
  "245KF": [14, 14, 4.2, 5.2, 125, false, 5],
  "250K PLUS": [18, 18, 4.2, 5.3, 125, true, 5],
  "265F": [20, 20, 2.4, 5.3, 65, false, 5],
  "265K": [20, 20, 3.9, 5.5, 125, true, 5],
  "265KF": [20, 20, 3.9, 5.5, 125, false, 5],
  "270K PLUS": [24, 24, 3.7, 5.5, 125, true, 5],
  "285K": [24, 24, 3.7, 5.7, 125, true, 5],
};

function cpuSocket(model: string, amd: boolean): { socket: string; memory: MemoryType[] } {
  if (amd) {
    const gen = Number(model[0]);
    return gen >= 7 ? { socket: "AM5", memory: ["DDR5"] } : { socket: "AM4", memory: ["DDR4"] };
  }
  if (/^(225|245|250|265|270|285)/.test(model)) return { socket: "LGA1851", memory: ["DDR5"] };
  if (/^1[01]\d{3}/.test(model)) return { socket: "LGA1200", memory: ["DDR4"] };
  return { socket: "LGA1700", memory: ["DDR4", "DDR5"] };
}

function toCpu(base: PartBase, raw: string): Cpu | null {
  const amd = /ryzen|amd/i.test(raw);
  const up = raw.toUpperCase().replace(/[-_]/g, " ");
  const m = amd
    ? up.match(/RYZEN \d\s+(\d{4}[A-Z0-9]*)/)
    : up.match(/(?:I[3579]\s*)(\d{4,5}[A-Z]*)|ULTRA \d\s+(\d{3}[A-Z]*(?: PLUS)?)/);
  const model = m ? (m[1] ?? m[2])!.trim() : null;
  const spec = model ? CPU_TABLE[model] : undefined;
  if (!model || !spec) return null;
  const [cores, threads, b, boost, tdp, igpu, pcie] = spec;
  const { socket, memory } = cpuSocket(model, amd);
  return {
    ...base,
    brand: amd ? "AMD" : "Intel",
    socket,
    cores,
    threads,
    baseClockGhz: b.toFixed(1),
    boostClockGhz: boost.toFixed(1),
    tdpW: tdp,
    memoryTypes: memory,
    maxMemorySpeedMts: null,
    hasIntegratedGraphics: igpu,
    pcieVersion: pcie,
  };
}

const GPU_TABLE: [RegExp, string, number, number][] = [
  [/RTX ?5090/, "RTX 5090", 575, 1000],
  [/RTX ?5080/, "RTX 5080", 360, 850],
  [/RTX ?5070 ?TI/, "RTX 5070 Ti", 300, 750],
  [/RTX ?5070/, "RTX 5070", 250, 650],
  [/RTX ?5060 ?TI/, "RTX 5060 Ti", 180, 600],
  [/RTX ?5060/, "RTX 5060", 145, 550],
  [/RTX ?5050/, "RTX 5050", 130, 550],
  [/RTX ?3060/, "RTX 3060", 170, 550],
  [/RTX ?3050.*\b6 ?G/, "RTX 3050 6GB", 70, 300],
  [/RTX ?3050/, "RTX 3050", 130, 550],
  [/RX ?9070 ?XT/, "RX 9070 XT", 304, 750],
  [/RX ?9070/, "RX 9070", 220, 650],
  [/RX ?9060 ?XT/, "RX 9060 XT", 160, 500],
  [/RX ?9050/, "RX 9050", 130, 450],
  [/RX ?7600/, "RX 7600", 165, 550],
];

function toGpu(base: PartBase, raw: string): Gpu | null {
  const up = raw.toUpperCase().replace(/[-_]/g, " ");
  const hit = GPU_TABLE.find(([re]) => re.test(up));
  if (!hit) return null;
  const [, chipset, tdp, psu] = hit;
  const vram = up.match(/\b(\d{1,2}) ?G(?:B)?\b/);
  const amd = chipset.startsWith("RX");
  return {
    ...base,
    brand: /^(?:RTX|RX|GTX|AMD|NVIDIA|GEFORCE|RADEON)/i.test(base.brand) ? "Other" : base.brand,
    chipMaker: amd ? "AMD" : "NVIDIA",
    chipset,
    vramGb: vram ? Number(vram[1]) : chipset === "RTX 5070" ? 12 : 8,
    lengthMm: null,
    slotWidth: null,
    tdpW: tdp,
    recommendedPsuW: psu,
    powerConnectors: null,
    pcieVersion: /RTX ?50|RX ?90/.test(up) ? 5 : 4,
  };
}

const CHIPSET_SOCKET: [RegExp, string][] = [
  [/^(A320|A520|B350|B450|B550|X370|X470|X570)/, "AM4"],
  [/^(A620|B650|B840|B850|X670|X870)/, "AM5"],
  [/^(H810|B860|Z890)/, "LGA1851"],
  [/^(H610|B660|H670|Z690|B760|H770|Z790)/, "LGA1700"],
  [/^(H410|B460|H470|Z490|H510|B560|H570|Z590)/, "LGA1200"],
  [/^(H310|B360|H370|Z370|Z390|B250|H270|Z270|Q270|Q370)/, "LGA1151"],
];

function toMotherboard(base: PartBase, raw: string): Motherboard | null {
  const up = raw.toUpperCase();
  const m = up.match(/\b([ABHXZQ]\d{3})[ES]?(M|I)?(?=[\s\-/]|$)/);
  if (!m) return null;
  const chipset = m[1]!;
  const socket = CHIPSET_SOCKET.find(([re]) => re.test(chipset))?.[1];
  if (!socket) return null;
  const memoryType: MemoryType =
    socket === "AM4" || socket === "LGA1200" || socket === "LGA1151" ? "DDR4" : socket === "LGA1700" ? (/DDR4/.test(up) ? "DDR4" : "DDR5") : "DDR5";
  const formFactor: FormFactor = /\bE-?ATX\b/.test(up)
    ? "E-ATX"
    : /\bITX\b/.test(up) || m[2] === "I"
      ? "Mini-ITX"
      : /\bM-?ATX\b|MICRO/.test(up) || m[2] === "M"
        ? "Micro-ATX"
        : "ATX";
  return {
    ...base,
    socket,
    chipset: chipset,
    formFactor,
    memoryType,
    ramSlots: formFactor === "Mini-ITX" ? 2 : null,
    maxRamGb: null,
    maxRamSpeedMts: null,
    m2Slots: null,
    sataPorts: null,
    pcieVersion: null,
    hasWifi: /WI-?FI|WIFI/.test(up),
  };
}

function toRam(base: PartBase, raw: string): Ram | null {
  const up = raw.toUpperCase();
  if (/\bLT\b|SO-?DIMM|LAPTOP|NOTEBOOK/.test(up)) return null;
  const kit = up.match(/(\d)\s*X\s*(\d{1,3})\s*GB|(\d{1,3})\s*GB?\s*X\s*(\d)|\((\d{1,3})\s*X\s*(\d)\)/);
  const total = up.match(/(\d{1,3})\s*GB/);
  const speed = up.match(/(?<![\d.])(2[1-9]\d{2}|[3-9]\d{3})\s*(?:MHZ|MT\/S)/) ?? up.match(/(?<![\dA-Z.])(2[1-9]\d{2}|[3-9]\d{3})(?!\d)/);
  if (!total || !speed) return null;
  let modules = 1;
  let capacity = Number(total[1]);
  if (kit) {
    if (kit[1]) {
      modules = Number(kit[1]);
      capacity = modules * Number(kit[2]);
    } else if (kit[3]) {
      modules = Number(kit[4]);
      capacity = Math.max(capacity, modules * Number(kit[3]));
    } else if (kit[5]) {
      modules = Number(kit[6]);
      capacity = Math.max(capacity, modules * Number(kit[5]));
    }
  }
  const speedMts = Number(speed[1]);
  const type: MemoryType = /DDR4/.test(up) ? "DDR4" : /DDR5/.test(up) ? "DDR5" : speedMts <= 4000 ? "DDR4" : "DDR5";
  const cl = up.match(/\bCL ?(\d{2})\b/);
  return {
    ...base,
    memoryType: type,
    modules,
    capacityGb: capacity,
    speedMts,
    casLatency: cl ? Number(cl[1]) : null,
    heightMm: null,
    rgb: /RGB/.test(up),
  };
}

function toStorage(base: PartBase, raw: string): Storage | null {
  const up = raw.toUpperCase();
  if (/EXTERNAL|PORTABLE|\bEXT\b|\bX9\b|\bX10\b/.test(up)) return null;
  const cap = up.match(/(\d+(?:\.\d+)?)\s*(TB|GB)/);
  if (!cap) return null;
  const capacityGb = Math.round(Number(cap[1]) * (cap[2] === "TB" ? 1000 : 1));
  const gen = up.match(/GEN ?(\d)/);
  const nvme = /NVME|M\.2|GEN ?\d|990|9100|SN\d{4}|P3|P310|P510|T700|E100|S60|S70|MP\d{3}|980B/.test(up);
  const hdd = /\bHDD\b|BARRACUDA|\bRPM\b/.test(up);
  return {
    ...base,
    type: hdd ? "HDD" : nvme ? "NVMe" : "SATA SSD",
    capacityGb,
    pcieVersion: gen ? Number(gen[1]) : null,
    readMbps: null,
    writeMbps: null,
  };
}

function toPsu(base: PartBase, raw: string): Psu | null {
  const up = raw.toUpperCase();
  const w =
    up.match(/(\d{3,4})\s*(?:W\b|WATT)/) ??
    up.match(/\b(?:CX|RM|HX|SF|AX|WS|PN|PL|PX|C|ECO|V|AI|A)(\d{3,4})(?:[A-Z]{0,2})?\b/);
  if (!w) return null;
  const wattage = Number(w[1]);
  if (wattage < 300 || wattage > 3000) return null;
  const efficiency = /TITANIUM/.test(up)
    ? "80+ Titanium"
    : /PLATINUM|\d{3,4}P\b|\bP5\b/.test(up)
      ? "80+ Platinum"
      : /GOLD|\d{3,4}G[LN]?\b|PX\d{3,4}G/.test(up)
        ? "80+ Gold"
        : /BRONZE|\d{3,4}BN\b/.test(up)
          ? "80+ Bronze"
          : "Standard";
  return {
    ...base,
    wattage,
    efficiency,
    modular: /SEMI/.test(up) ? "Semi" : /MODULAR/.test(up) ? "Full" : null,
    formFactor: /\bSFX\b|\bSF\d{3,4}\b/.test(up) ? "SFX" : "ATX",
    has12v2x6: /ATX ?3\.[01]|PCIE ?5/.test(up),
  };
}

const MODERN_SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851", "LGA1200"];

function toCooler(base: PartBase, raw: string): Cooler | null {
  const up = raw.toUpperCase();
  if (/SP5|WORK ?STATION/.test(up)) return null;
  const liquid = /LIQUID|\bAIO\b|CORELIQUID|NAUTILUS|VORTEX|MYSTIQUE|\bL[EMT]\d{3}\b/.test(up);
  const rad = up.match(/\b(120|240|280|360|420)(?:\s*MM)?\b/);
  return {
    ...base,
    type: liquid ? "Liquid" : "Air",
    sockets: MODERN_SOCKETS,
    tdpRatingW: null,
    heightMm: null,
    radiatorMm: liquid && rad ? Number(rad[1]) : null,
  };
}

function toCase(base: PartBase, raw: string): Case {
  const up = raw.toUpperCase();
  const support: FormFactor[] | null = /\bE-?ATX\b/.test(up)
    ? ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"]
    : /\bM-?ITX\b|\bMINI-?ITX\b/.test(up)
      ? ["Mini-ITX"]
      : /\bM-?ATX\b|MICRO/.test(up)
        ? ["Micro-ATX", "Mini-ITX"]
        : /\bATX\b/.test(up)
          ? ["ATX", "Micro-ATX", "Mini-ITX"]
          : null;
  const color = /WHITE|SNOW/.test(up) ? "White" : /BLACK/.test(up) ? "Black" : /GR[AE]Y|TITANIUM|SILVER/.test(up) ? "Grey" : null;
  return {
    ...base,
    motherboardSupport: support,
    psuSupport: /\bSFX\b/.test(up) && !/\bATX\b/.test(up) ? ["SFX"] : ["ATX", "SFX"],
    maxGpuLengthMm: null,
    maxCoolerHeightMm: null,
    radiatorSupportMm: null,
    drives25: 0,
    drives35: 0,
    color,
  };
}

const RESOLUTIONS: [RegExp, number, number][] = [
  [/3840\s*[x×]\s*2560/, 3840, 2560],
  [/3840\s*[x×]\s*2160|\b4K\b|\bUHD\b/, 3840, 2160],
  [/3440\s*[x×]\s*1440|UWQHD/, 3440, 1440],
  [/2560\s*[x×]\s*1600|WQXGA/, 2560, 1600],
  [/2560\s*[x×]\s*1440|\bQHD\b|\b2K\b|WQHD/, 2560, 1440],
  [/1920\s*[x×]\s*1080|\bFHD\b|1080P|FULL HD/, 1920, 1080],
  [/5K/, 5120, 2880],
];

function toMonitor(base: PartBase, raw: string, details: string | null): Monitor {
  const up = `${raw} ${details ?? ""}`.toUpperCase();
  const size = up.match(/(\d{2}(?:\.\d)?)\s*(?:"|″|INCH|”)/) ?? up.match(/(\d{2}(?:\.\d)?)\s*\(/);
  const res = RESOLUTIONS.find(([re]) => re.test(up));
  const hz = up.match(/(\d{2,3})\s*HZ/);
  const panel = /OLED/.test(up) ? "OLED" : /\bIPS\b/.test(up) ? "IPS" : /\bVA\b/.test(up) ? "VA" : /\bTN\b/.test(up) ? "TN" : null;
  const resp = up.match(/(\d+(?:\.\d+)?)\s*MS\b/);
  return {
    ...base,
    sizeInch: size ? size[1]! : null,
    widthPx: res ? res[1] : null,
    heightPx: res ? res[2] : null,
    refreshHz: hz ? Number(hz[1]) : null,
    panel,
    responseMs: resp ? resp[1]! : null,
  };
}

export function toPart(row: SheetRow): { category: Category; part: PartBase } | null {
  const name = cleanName(row.name);
  const base: PartBase = {
    id: row.id,
    slug: `${row.category}-${row.id}`,
    brand: brandOf(name),
    name,
    priceRupees: row.pricePaise == null ? null : Math.round(row.pricePaise / 100),
    inStock: row.inStock,
    buyUrl: null,
    imageUrl: null,
    group: row.group,
    details: row.details,
    sku: row.skuId,
  };
  const raw = row.name;
  const wrap = <T extends PartBase>(category: Category, part: T | null) => (part ? { category, part } : null);
  switch (row.category) {
    case "cpu":
      return wrap("cpu", toCpu(base, raw));
    case "gpu":
      return wrap("gpu", toGpu(base, raw));
    case "motherboard":
      return wrap("motherboard", toMotherboard(base, raw));
    case "ram":
      return wrap("ram", toRam(base, raw));
    case "storage":
      return wrap("storage", toStorage(base, raw));
    case "psu":
      return wrap("psu", toPsu(base, raw));
    case "cooler":
      return wrap("cooler", toCooler(base, raw));
    case "case":
      return wrap("case", toCase(base, raw));
    case "monitor":
      return wrap("monitor", toMonitor(base, raw, row.details));
    default:
      return null;
  }
}
