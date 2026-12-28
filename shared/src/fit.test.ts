import { describe, expect, it } from "vitest";
import { buildRules, choiceImpact, fitChecks } from "./fit";
import type { Case, Cooler, Cpu, Gpu, Motherboard, PartBase, Psu, Ram } from "./types";

const base: PartBase = { id: 1, slug: "x", brand: "Test", name: "Test part", priceRupees: 1000, inStock: true, buyUrl: null, imageUrl: null };

const cpu = (o: Partial<Cpu> = {}): Cpu => ({
  ...base, brand: "AMD", name: "Ryzen 5 7600", socket: "AM5", cores: 6, threads: 12,
  baseClockGhz: "3.8", boostClockGhz: "5.1", tdpW: 65, memoryTypes: ["DDR5"],
  maxMemorySpeedMts: 5200, hasIntegratedGraphics: true, pcieVersion: 5, ...o,
});
const board = (o: Partial<Motherboard> = {}): Motherboard => ({
  ...base, socket: "AM5", chipset: "B650", formFactor: "Micro-ATX", memoryType: "DDR5",
  ramSlots: 4, maxRamGb: 192, maxRamSpeedMts: 7200, m2Slots: 2, sataPorts: 4, pcieVersion: 4, hasWifi: true, ...o,
});
const ram = (o: Partial<Ram> = {}): Ram => ({
  ...base, memoryType: "DDR5", modules: 2, capacityGb: 32, speedMts: 6000, casLatency: 30, heightMm: 33, rgb: false, ...o,
});
const gpu = (o: Partial<Gpu> = {}): Gpu => ({
  ...base, chipMaker: "NVIDIA", chipset: "RTX 4060", vramGb: 8, lengthMm: 199, slotWidth: "2.0",
  tdpW: 115, recommendedPsuW: 550, powerConnectors: "1x 8-pin", pcieVersion: 4, ...o,
});
const psu = (o: Partial<Psu> = {}): Psu => ({
  ...base, wattage: 750, efficiency: "80+ Gold", modular: "Full", formFactor: "ATX", has12v2x6: false, ...o,
});
const cooler = (o: Partial<Cooler> = {}): Cooler => ({
  ...base, type: "Air", sockets: ["AM5", "LGA1700"], tdpRatingW: 220, heightMm: 155, radiatorMm: null, ...o,
});
const pcCase = (o: Partial<Case> = {}): Case => ({
  ...base, motherboardSupport: ["ATX", "Micro-ATX", "Mini-ITX"], psuSupport: ["ATX"],
  maxGpuLengthMm: 360, maxCoolerHeightMm: 170, radiatorSupportMm: [240, 360], drives25: 2, drives35: 2, color: "Black", ...o,
});

const intel = cpu({ brand: "Intel", name: "Core i5-14400F", socket: "LGA1700", memoryTypes: ["DDR4", "DDR5"], hasIntegratedGraphics: false });

describe("choiceImpact", () => {
  it("removes a later part that stops fitting when the processor changes", () => {
    const impact = choiceImpact({ cpu: cpu(), motherboard: board() }, "cpu", intel);
    expect(impact).toEqual({ removes: ["motherboard"], blocking: [] });
  });

  it("removes only the power supply when a bigger card needs more power", () => {
    const impact = choiceImpact(
      { cpu: cpu(), gpu: gpu(), psu: psu({ wattage: 450 }), case: pcCase() },
      "gpu",
      gpu({ tdpW: 320, recommendedPsuW: 850 }),
    );
    expect(impact.removes).toEqual(["psu"]);
  });

  it("never removes an earlier part, it reports the clash instead", () => {
    const impact = choiceImpact({ cpu: cpu({ tdpW: 170 }) }, "cooler", cooler({ tdpRatingW: 65 }));
    expect(impact.removes).toEqual([]);
    expect(impact.blocking.map((i) => i.code)).toContain("cooler-tdp");
  });

  it("changes nothing when the part fits", () => {
    expect(choiceImpact({ cpu: cpu() }, "motherboard", board())).toEqual({ removes: [], blocking: [] });
  });
});

describe("fitChecks", () => {
  it("passes every check for a good build", () => {
    const checks = fitChecks({ cpu: cpu(), motherboard: board(), ram: ram(), gpu: gpu(), psu: psu(), cooler: cooler(), case: pcCase() });
    const byId = Object.fromEntries(checks.map((c) => [c.id, c]));
    expect(byId.socket!.status).toBe("pass");
    expect(byId.socket!.detail).toBe("Both AM5");
    expect(byId.drive!.status).toBe("waiting");
    expect(checks.filter((c) => c.id !== "drive").every((c) => c.status === "pass")).toBe(true);
  });

  it("marks a socket clash as an error with the reason", () => {
    const check = fitChecks({ cpu: intel, motherboard: board() }).find((c) => c.id === "socket")!;
    expect(check.status).toBe("error");
    expect(check.detail).toContain("LGA1700");
  });

  it("waits for the parts a check needs", () => {
    const check = fitChecks({ gpu: gpu() }).find((c) => c.id === "case-gpu")!;
    expect(check).toMatchObject({ status: "waiting", missing: ["case"] });
  });
});

describe("buildRules", () => {
  it("tells the motherboard and cooler what the processor needs", () => {
    const rules = buildRules({ cpu: cpu() });
    const texts = (target: string) => rules.filter((r) => r.target === target).map((r) => r.text);
    expect(texts("motherboard")).toEqual(["AM5 socket", "DDR5 memory"]);
    expect(texts("cooler")).toEqual(["AM5 mount", "Handles 65 W of heat"]);
    expect(texts("psu")[0]).toMatch(/^At least \d+ W/);
  });

  it("tells the case how much room the card needs", () => {
    const rules = buildRules({ gpu: gpu({ lengthMm: 320 }) });
    expect(rules).toContainEqual({ target: "case", text: "Room for a 320 mm card", from: "gpu" });
  });
});
