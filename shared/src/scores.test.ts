import { describe, expect, it } from "vitest";
import { cpuModel, cpuScore, gpuScore, gpuWorkScore } from "./scores";

const cpu = (name: string, cores = 6, threads = 12) => ({ name, cores, threads, boostClockGhz: "5.0", baseClockGhz: "3.5" });

describe("cpuScore", () => {
  it("reads the model from shop names", () => {
    expect(cpuModel("Intel Core i5-14400F Processor")).toBe("14400F");
    expect(cpuModel("Intel Core Ultra 7 270K Plus")).toBe("270K PLUS");
    expect(cpuModel("AMD Ryzen 7 5700G")).toBe("5700G");
  });

  it("ranks a newer 6-core above an older 8-core for gaming", () => {
    expect(cpuScore(cpu("AMD Ryzen 5 7600X"), true)).toBeGreaterThan(cpuScore(cpu("AMD Ryzen 7 5700G", 8, 16), true));
  });

  it("shows the real gap between an i9 and an i5 for work", () => {
    const i9 = cpuScore(cpu("Intel Core i9-14900K", 24, 32), false);
    const i5 = cpuScore(cpu("Intel Core i5-14400F", 10, 16), false);
    expect(i5 / i9).toBeLessThan(0.55);
  });

  it("falls back to a formula for unknown chips", () => {
    expect(cpuScore(cpu("Mystery CPU 9000"), true)).toBeGreaterThan(0);
  });
});

describe("gpuWorkScore", () => {
  it("values more graphics memory for work", () => {
    const small = { name: "RTX 5060 Ti 8GB", chipset: "RTX 5060 Ti", vramGb: 8 };
    const big = { ...small, name: "RTX 5060 Ti 16GB", vramGb: 16 };
    expect(gpuScore(small)).toBe(gpuScore(big));
    expect(gpuWorkScore(big)!).toBeGreaterThan(gpuWorkScore(small)!);
  });
});
