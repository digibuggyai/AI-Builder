import type { Cpu, Gpu } from "./types";

const GPU_SCORES: [string, number][] = [
  ["RTX 5090", 140],
  ["RTX 4090", 115],
  ["RTX 5080", 100],
  ["RTX 4080 SUPER", 95],
  ["RTX 4080", 92],
  ["RTX 5070 TI", 82],
  ["RTX 4070 TI SUPER", 78],
  ["RTX 4070 TI", 72],
  ["RTX 5070", 67],
  ["RTX 4070 SUPER", 66],
  ["RTX 4070", 58],
  ["RTX 5060 TI", 52],
  ["RTX 4060 TI", 46],
  ["RTX 5060", 45],
  ["RTX 4060", 38],
  ["RTX 5050", 34],
  ["RTX 3060 TI", 40],
  ["RTX 3060", 33],
  ["RTX 3050 6GB", 17],
  ["RTX 3050", 22],
  ["GTX 1650", 14],
  ["RX 7900 XTX", 98],
  ["RX 7900 XT", 85],
  ["RX 7900 GRE", 73],
  ["RX 9070 XT", 86],
  ["RX 9070", 78],
  ["RX 7800 XT", 68],
  ["RX 7700 XT", 55],
  ["RX 9060 XT", 52],
  ["RX 7600 XT", 40],
  ["RX 7600", 38],
  ["RX 6600", 32],
  ["RX 9050", 26],
  ["RX 6500 XT", 15],
  ["RX 6400", 11],
  ["ARC B580", 42],
  ["ARC B570", 36],
  ["ARC A750", 34],
];

const LONGEST_FIRST = [...GPU_SCORES].sort((a, b) => b[0].length - a[0].length);

function normalise(text: string): string {
  return ` ${text.toUpperCase().replace(/GEFORCE|RADEON|NVIDIA|INTEL/g, " ").replace(/[^A-Z0-9]+/g, " ").trim()} `;
}

function lookup(text: string): number | null {
  const haystack = normalise(text);
  for (const [chip, score] of LONGEST_FIRST) {
    if (haystack.includes(` ${chip} `)) return score;
  }
  return null;
}

export function gpuScore(gpu: Pick<Gpu, "chipset" | "name">): number | null {
  return lookup(gpu.chipset) ?? lookup(gpu.name);
}

const CPU_PERF: Record<string, [gaming: number, work: number]> = {
  "3200G": [34, 250],
  "3400G": [38, 380],
  "5500": [55, 560],
  "5500GT": [54, 560],
  "5600": [60, 600],
  "5600F": [58, 580],
  "5600GT": [56, 590],
  "5600X": [62, 630],
  "5700G": [58, 800],
  "7500F": [72, 800],
  "7500X3D": [80, 760],
  "7600": [73, 830],
  "7600X": [75, 880],
  "8500G": [58, 650],
  "8600G": [64, 750],
  "8700G": [66, 1000],
  "9600X": [79, 920],
  "7700X": [77, 1200],
  "9700X": [82, 1150],
  "7800X3D": [89, 1100],
  "9800X3D": [100, 1350],
  "7900X": [78, 1600],
  "9900X": [83, 1700],
  "9950X": [85, 2250],
  "9950X3D": [98, 2200],
  "9950X3D2": [99, 2200],
  "10400": [48, 600],
  "11600KF": [58, 760],
  "12100": [56, 480],
  "12100F": [56, 480],
  "12400": [64, 720],
  "12400F": [64, 720],
  "12700": [72, 1250],
  "12700F": [72, 1250],
  "14100": [58, 520],
  "14100F": [58, 520],
  "14400": [70, 1050],
  "14400F": [70, 1050],
  "14600K": [78, 1450],
  "14700": [78, 1650],
  "14700F": [78, 1650],
  "14700K": [82, 1950],
  "14700KF": [82, 1950],
  "14900K": [85, 2150],
  "14900KF": [85, 2150],
  "14900KS": [87, 2200],
  "225": [70, 1100],
  "225F": [70, 1100],
  "245K": [76, 1450],
  "245KF": [76, 1450],
  "250K PLUS": [79, 1800],
  "265F": [77, 2050],
  "265K": [80, 2150],
  "265KF": [80, 2150],
  "270K PLUS": [85, 2350],
  "285K": [82, 2400],
};

export function cpuModel(name: string): string | null {
  const up = name.toUpperCase().replace(/[-_]/g, " ");
  const m = up.match(/RYZEN \d\s+(\d{4}[A-Z0-9]*)/) ?? up.match(/ULTRA \d\s+(\d{3}[A-Z]*(?: PLUS)?)/) ?? up.match(/I[3579]\s*(\d{4,5}[A-Z]*)/);
  return m ? m[1]!.trim() : null;
}

export function cpuScore(cpu: Pick<Cpu, "name" | "cores" | "threads" | "boostClockGhz" | "baseClockGhz">, gaming: boolean): number {
  const model = cpuModel(cpu.name);
  const known = model ? CPU_PERF[model] : undefined;
  if (known) return gaming ? known[0] : known[1];
  const clock = Number(cpu.boostClockGhz ?? cpu.baseClockGhz ?? 3.5);
  if (gaming) {
    const cache = /X3D/i.test(cpu.name) ? 1.25 : 1;
    return Math.min(cpu.cores, 8) * clock * cache * 1.75;
  }
  return (cpu.cores + (cpu.threads - cpu.cores) * 0.3) * clock * 13;
}

export function gpuWorkScore(gpu: Pick<Gpu, "chipset" | "name" | "vramGb">): number | null {
  const base = gpuScore(gpu);
  return base == null ? null : base * (1 + (Math.min(gpu.vramGb, 32) - 8) / 40);
}
