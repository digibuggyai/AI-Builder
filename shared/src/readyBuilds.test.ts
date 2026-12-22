import { describe, expect, it } from "vitest";
import { BUILD_PARTS, READY_BUILDS, findPart } from "./readyBuilds";
import type { Catalog } from "./types";

const part = (category: string, name: string, priceRupees: number | null = 1000, inStock = true) => ({
  id: Math.floor(Math.random() * 1e9),
  slug: name,
  brand: "",
  name,
  priceRupees,
  inStock,
  category,
});

const catalog = (items: ReturnType<typeof part>[]) => {
  const c: Record<string, unknown[]> = { cpu: [], motherboard: [], ram: [], gpu: [], storage: [], psu: [], cooler: [], case: [], monitor: [] };
  for (const item of items) c[item.category]!.push(item);
  return c as unknown as Catalog;
};

const def = (id: string) => BUILD_PARTS.find((p) => p.id === id)!;

describe("ready build part matching", () => {
  it("every build points at known parts", () => {
    const ids = new Set(BUILD_PARTS.map((p) => p.id));
    for (const build of READY_BUILDS) for (const id of Object.values(build.parts)) expect(ids.has(id), `${build.id}: ${id}`).toBe(true);
    expect(READY_BUILDS).toHaveLength(28);
  });

  it("keeps the ATX B850 board apart from the B850M", () => {
    const c = catalog([part("motherboard", "Motherboard MSI B850M Gaming Plus Wifi 6E")]);
    expect(findPart(def("b850-gaming-plus"), c).found).toBeNull();
    expect(findPart(def("b850-gaming-plus"), c).similar).toHaveLength(1);
    expect(findPart(def("b850m-gaming-plus"), c).found?.name).toContain("B850M");
  });

  it("does not take a 32GB kit for a single 16GB stick", () => {
    const c = catalog([part("ram", "Crucial Pro OC 32GB (16GBx2) 6000MHz CL36 DDR5 RAM Black")]);
    expect(findPart(def("crucial-pro-oc-16-6000"), c).found).toBeNull();
  });

  it("tells the RTX 5060 and 5060 Ti apart", () => {
    const c = catalog([part("gpu", "MSI RTX 5060 Ti Ventus 2X OC Plus 8GB GDDR7"), part("gpu", "MSI GeForce RTX 5060 8G Ventus 2X OC")]);
    expect(findPart(def("msi-5060-ventus-8"), c).found?.name).toBe("MSI GeForce RTX 5060 8G Ventus 2X OC");
    expect(findPart(def("msi-5060ti-ventus-8"), c).found?.name).toContain("5060 Ti");
  });

  it("prefers a priced, in-stock listing when several match", () => {
    const c = catalog([part("psu", "MSI MAG A750GL PCIE5 750W", null, false), part("psu", "MSI MAG A750GL PCIe5 Gold 750W", 9000, true)]);
    expect(findPart(def("a750gl"), c).found?.priceRupees).toBe(9000);
  });
});
