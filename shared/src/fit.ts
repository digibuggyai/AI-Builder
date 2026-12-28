import { checkBuild, estimateWattage, problemsIfChosen } from "./check";
import type { Build, Category, Issue, PartByCategory } from "./types";

export const BUILD_ORDER: Category[] = ["cpu", "motherboard", "ram", "gpu", "storage", "psu", "cooler", "case", "monitor"];

const rank = (c: Category) => BUILD_ORDER.indexOf(c);

export type ChoiceImpact = { removes: Category[]; blocking: Issue[] };

export function choiceImpact<C extends Category>(build: Build, category: C, part: PartByCategory[C]): ChoiceImpact {
  const current: Build = { ...build };
  const removes: Category[] = [];
  for (;;) {
    const errors = problemsIfChosen(current, category, part);
    if (errors.length === 0) return { removes, blocking: [] };
    const later = errors
      .flatMap((e) => e.parts)
      .filter((p) => p !== category && current[p] && rank(p) > rank(category))
      .sort((a, b) => rank(b) - rank(a));
    const drop = later[0];
    if (!drop) return { removes, blocking: errors };
    delete current[drop];
    removes.push(drop);
  }
}

export type FitStatus = "pass" | "error" | "warning" | "info" | "waiting";

export type FitCheck = {
  id: string;
  label: string;
  status: FitStatus;
  detail: string;
  missing: Category[];
};

type Definition = {
  id: string;
  label: string;
  needs: Category[];
  anyOf?: Category[];
  codes: string[];
  pass: (b: Required<Build>) => string;
};

const DEFINITIONS: Definition[] = [
  {
    id: "socket",
    label: "Processor and motherboard",
    needs: ["cpu", "motherboard"],
    codes: ["cpu-socket"],
    pass: (b) => `Both ${b.cpu.socket}`,
  },
  {
    id: "memory",
    label: "Memory and motherboard",
    needs: ["ram", "motherboard"],
    codes: ["ram-type", "ram-slots", "ram-capacity"],
    pass: (b) =>
      b.motherboard.ramSlots != null
        ? `Both ${b.ram.memoryType} · ${b.ram.modules} of ${b.motherboard.ramSlots} slots used`
        : `Both ${b.ram.memoryType}`,
  },
  {
    id: "cpu-memory",
    label: "Processor and memory",
    needs: ["cpu", "ram"],
    codes: ["cpu-ram-type"],
    pass: (b) => `Processor supports ${b.ram.memoryType}`,
  },
  {
    id: "drive",
    label: "Drive and motherboard",
    needs: ["storage", "motherboard"],
    codes: ["storage-m2"],
    pass: (b) =>
      b.storage.type === "NVMe"
        ? b.motherboard.m2Slots != null
          ? `Goes in one of ${b.motherboard.m2Slots} M.2 slots`
          : "Goes in an M.2 slot"
        : "Connects with a SATA cable",
  },
  {
    id: "case-board",
    label: "Motherboard and case",
    needs: ["motherboard", "case"],
    codes: ["case-board", "verify-case-board"],
    pass: (b) => `Case takes ${b.motherboard.formFactor} boards`,
  },
  {
    id: "case-gpu",
    label: "Graphics card and case",
    needs: ["gpu", "case"],
    codes: ["case-gpu", "case-gpu-tight", "verify-case-gpu"],
    pass: (b) => `${b.gpu.lengthMm} mm card, room for ${b.case.maxGpuLengthMm} mm`,
  },
  {
    id: "cooler-mount",
    label: "Cooler and processor",
    needs: ["cooler", "cpu"],
    codes: ["cooler-socket", "cooler-tdp", "cooler-tdp-tight", "verify-cooler-tdp"],
    pass: (b) =>
      b.cooler.tdpRatingW != null
        ? `Mounts on ${b.cpu.socket} · handles ${b.cooler.tdpRatingW} W, CPU makes ${b.cpu.tdpW} W`
        : `Mounts on ${b.cpu.socket} · fine for a ${b.cpu.tdpW} W processor`,
  },
  {
    id: "case-cooler",
    label: "Cooler and case",
    needs: ["cooler", "case"],
    codes: ["case-cooler", "case-radiator", "verify-case-radiator"],
    pass: (b) =>
      b.cooler.type === "Liquid" && b.cooler.radiatorMm != null
        ? `Room for the ${b.cooler.radiatorMm} mm radiator`
        : b.cooler.heightMm != null && b.case.maxCoolerHeightMm != null
          ? `${b.cooler.heightMm} mm tall, room for ${b.case.maxCoolerHeightMm} mm`
          : "Fits inside",
  },
  {
    id: "case-psu",
    label: "Power supply and case",
    needs: ["psu", "case"],
    codes: ["case-psu"],
    pass: (b) => `Case takes ${b.psu.formFactor} power supplies`,
  },
  {
    id: "power",
    label: "Power for the whole build",
    needs: ["psu"],
    anyOf: ["cpu", "gpu"],
    codes: ["psu-low", "psu-gpu-recommended", "psu-headroom"],
    pass: (b) => `Draws about ${estimateWattage(b)} W of ${b.psu.wattage} W`,
  },
  {
    id: "display",
    label: "Picture on your screen",
    needs: ["cpu"],
    codes: ["cpu-no-graphics"],
    pass: (b) => (b.gpu ? "Through the graphics card" : "Through the processor's built-in graphics"),
  },
];

const SEVERITY: Record<Issue["level"], number> = { error: 3, warning: 2, info: 1 };

export function fitChecks(build: Build, issues: Issue[] = checkBuild(build)): FitCheck[] {
  return DEFINITIONS.map((d) => {
    const missing = d.needs.filter((c) => !build[c]);
    if (d.anyOf && !d.anyOf.some((c) => build[c])) missing.push(d.anyOf[0]!);
    if (missing.length > 0) return { id: d.id, label: d.label, status: "waiting", detail: "", missing };
    const worst = issues
      .filter((i) => d.codes.includes(i.code))
      .sort((a, b) => SEVERITY[b.level] - SEVERITY[a.level])[0];
    if (worst) return { id: d.id, label: d.label, status: worst.level, detail: worst.message, missing };
    return { id: d.id, label: d.label, status: "pass", detail: d.pass(build as Required<Build>), missing };
  });
}

export type Rule = { target: Category; text: string; from: Category };

const roundUp = (w: number, step = 50) => Math.ceil(w / step) * step;

export function buildRules(build: Build): Rule[] {
  const { cpu, motherboard: board, ram, gpu, psu, cooler, case: pcCase } = build;
  const rules: Rule[] = [];
  const add = (target: Category, text: string, from: Category) => rules.push({ target, text, from });

  if (cpu) {
    add("motherboard", `${cpu.socket} socket`, "cpu");
    add("cooler", `${cpu.socket} mount`, "cpu");
    add("cooler", `Handles ${cpu.tdpW} W of heat`, "cpu");
    if (cpu.memoryTypes.length === 1 && !board && !ram) add("ram", cpu.memoryTypes[0]!, "cpu");
    if (cpu.memoryTypes.length === 1 && !board) add("motherboard", `${cpu.memoryTypes[0]} memory`, "cpu");
  }
  if (board) {
    add("cpu", `${board.socket} socket`, "motherboard");
    add("ram", board.memoryType, "motherboard");
    if (board.ramSlots != null) add("ram", `Up to ${board.ramSlots} sticks`, "motherboard");
    if (board.maxRamGb != null) add("ram", `Up to ${board.maxRamGb} GB`, "motherboard");
    if (board.m2Slots === 0) add("storage", "SATA drives only", "motherboard");
    add("case", `Takes ${board.formFactor} boards`, "motherboard");
  }
  if (ram && !board) add("motherboard", `${ram.memoryType} memory`, "ram");
  if (gpu?.lengthMm != null) add("case", `Room for a ${gpu.lengthMm} mm card`, "gpu");
  if (cpu || gpu) {
    const need = estimateWattage(build);
    const suggested = Math.max(gpu?.recommendedPsuW ?? 0, roundUp(need * 1.3));
    add("psu", `At least ${need} W · ${suggested} W or more is better`, gpu ? "gpu" : "cpu");
  }
  if (cooler) {
    add("cpu", "Fits your cooler's mount", "cooler");
    if (cooler.tdpRatingW != null) add("cpu", `Up to ${cooler.tdpRatingW} W of heat`, "cooler");
    if (cooler.type === "Air" && cooler.heightMm != null) add("case", `Room for a ${cooler.heightMm} mm cooler`, "cooler");
    if (cooler.type === "Liquid" && cooler.radiatorMm != null) add("case", `Takes a ${cooler.radiatorMm} mm radiator`, "cooler");
  }
  if (psu) add("case", `Takes ${psu.formFactor} power supplies`, "psu");
  if (pcCase) {
    if (pcCase.motherboardSupport) add("motherboard", `${pcCase.motherboardSupport.join(", ")} size`, "case");
    if (pcCase.maxGpuLengthMm != null) add("gpu", `Up to ${pcCase.maxGpuLengthMm} mm long`, "case");
    if (pcCase.maxCoolerHeightMm != null) add("cooler", `Up to ${pcCase.maxCoolerHeightMm} mm tall if air`, "case");
    if (!pcCase.psuSupport.includes("ATX")) add("psu", `${pcCase.psuSupport.join(", ")} size`, "case");
  }
  return rules;
}
