import type { Category } from "@pcb/shared";

export type Region = { left: number; top: number; width: number; height: number };
export type PcPart = Exclude<Category, "monitor">;

export const WHITE_PC = {
  src: "/builds/white.jpg",
  alt: "A white Digibuggy build with lit fans",
  regions: {
    case: { left: 19, top: 19, width: 66, height: 76 },
    motherboard: { left: 33, top: 26, width: 29, height: 30 },
    cpu: { left: 40, top: 40, width: 8, height: 10 },
    cooler: { left: 38, top: 37, width: 12, height: 15 },
    ram: { left: 46, top: 36, width: 6, height: 17 },
    gpu: { left: 25, top: 55, width: 37, height: 13 },
    storage: { left: 35, top: 67, width: 20, height: 4 },
    psu: { left: 22, top: 70, width: 38, height: 10 },
  } satisfies Record<PcPart, Region>,
};

export const clipFor = (r: Region) => `inset(${r.top}% ${100 - r.left - r.width}% ${100 - r.top - r.height}% ${r.left}% round 10px)`;
