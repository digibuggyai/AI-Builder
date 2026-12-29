import type { Category, PartByCategory } from "@pcb/shared";

type AnyPart = PartByCategory[Category];

export type Facet = {
  id: string;
  label: string;
  get: (part: AnyPart) => string | string[] | null;
  order?: string[];
  shared?: boolean;
};

export type Selected = Record<string, string[]>;
export type FacetOption = { value: string; count: number; selected: boolean };
export type FacetView = { facet: Facet; options: FacetOption[] };

const as = <C extends Category>(get: (p: PartByCategory[C]) => string | string[] | null) => get as Facet["get"];

function bucket(n: number | null, edges: [number, string][], last: string): string | null {
  if (n == null) return null;
  for (const [max, label] of edges) if (n <= max) return label;
  return last;
}

const platformOf = (socket: string) => (socket.startsWith("AM") ? "AMD" : "Intel");

const availability: Facet = {
  id: "availability",
  label: "Availability",
  get: (p) => (p.inStock ? "In stock" : "On demand"),
  order: ["In stock", "On demand"],
};
const brand: Facet = { id: "brand", label: "Brand", get: (p) => p.brand };

const RESOLUTION: Record<string, string> = {
  "1920x1080": "Full HD",
  "2560x1440": "QHD (2K)",
  "2560x1600": "WQXGA",
  "3440x1440": "Ultrawide QHD",
  "3840x2160": "4K",
  "3840x2560": "4K+ (3:2)",
  "5120x2880": "5K",
};

export const FACETS: Record<Category, Facet[]> = {
  cpu: [
    { id: "platform", label: "Platform", get: as<"cpu">((p) => p.brand), order: ["AMD", "Intel"], shared: true },
    availability,
    { id: "socket", label: "Socket", get: as<"cpu">((p) => p.socket) },
    {
      id: "cores",
      label: "Cores",
      get: as<"cpu">((p) => bucket(p.cores, [[4, "4 cores"], [6, "6 cores"], [8, "8 cores"], [14, "10–14 cores"], [20, "16–20 cores"]], "24+ cores")),
      order: ["4 cores", "6 cores", "8 cores", "10–14 cores", "16–20 cores", "24+ cores"],
    },
    { id: "igpu", label: "Built-in graphics", get: as<"cpu">((p) => (p.hasIntegratedGraphics ? "Yes" : "No, needs a GPU")), order: ["Yes", "No, needs a GPU"] },
  ],
  motherboard: [
    { id: "platform", label: "Platform", get: as<"motherboard">((p) => platformOf(p.socket)), order: ["AMD", "Intel"], shared: true },
    availability,
    brand,
    { id: "socket", label: "Socket", get: as<"motherboard">((p) => p.socket) },
    { id: "chipset", label: "Chipset", get: as<"motherboard">((p) => p.chipset) },
    { id: "size", label: "Board size", get: as<"motherboard">((p) => p.formFactor), order: ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"] },
    { id: "memory", label: "Memory", get: as<"motherboard">((p) => p.memoryType), order: ["DDR4", "DDR5"] },
    { id: "wifi", label: "Wi-Fi", get: as<"motherboard">((p) => (p.hasWifi ? "Wi-Fi" : "No Wi-Fi")), order: ["Wi-Fi", "No Wi-Fi"] },
  ],
  ram: [
    availability,
    { id: "type", label: "Type", get: as<"ram">((p) => p.memoryType), order: ["DDR4", "DDR5"] },
    { id: "capacity", label: "Capacity", get: as<"ram">((p) => `${p.capacityGb} GB`) },
    {
      id: "speed",
      label: "Speed",
      get: as<"ram">((p) => bucket(p.speedMts, [[3200, "Up to 3200"], [3600, "3600"], [5200, "4800–5200"], [5600, "5600"], [6000, "6000"]], "6400+")),
      order: ["Up to 3200", "3600", "4800–5200", "5600", "6000", "6400+"],
    },
    { id: "sticks", label: "Sticks", get: as<"ram">((p) => (p.modules === 1 ? "Single stick" : `Kit of ${p.modules}`)) },
    { id: "rgb", label: "Lighting", get: as<"ram">((p) => (p.rgb ? "RGB" : "No RGB")), order: ["RGB", "No RGB"] },
    brand,
  ],
  gpu: [
    { id: "chip", label: "Chip", get: as<"gpu">((p) => (p.chipMaker === "AMD" ? "AMD Radeon" : p.chipMaker === "Intel" ? "Intel Arc" : "NVIDIA GeForce")), order: ["NVIDIA GeForce", "AMD Radeon", "Intel Arc"] },
    availability,
    { id: "series", label: "Model", get: as<"gpu">((p) => p.chipset) },
    { id: "vram", label: "Video memory", get: as<"gpu">((p) => `${p.vramGb} GB`) },
    brand,
  ],
  storage: [
    availability,
    { id: "type", label: "Type", get: as<"storage">((p) => p.type), order: ["NVMe", "SATA SSD", "HDD"] },
    {
      id: "capacity",
      label: "Capacity",
      get: as<"storage">((p) => bucket(p.capacityGb, [[512, "Up to 512 GB"], [1000, "1 TB"], [2000, "2 TB"]], "4 TB+")),
      order: ["Up to 512 GB", "1 TB", "2 TB", "4 TB+"],
    },
    { id: "gen", label: "PCIe", get: as<"storage">((p) => (p.pcieVersion ? `Gen ${p.pcieVersion}` : null)) },
    brand,
  ],
  psu: [
    availability,
    {
      id: "watts",
      label: "Wattage",
      get: as<"psu">((p) => bucket(p.wattage, [[550, "Up to 550 W"], [650, "650 W"], [750, "750 W"], [850, "850 W"], [1000, "1000 W"]], "1200 W+")),
      order: ["Up to 550 W", "650 W", "750 W", "850 W", "1000 W", "1200 W+"],
    },
    { id: "rating", label: "Efficiency", get: as<"psu">((p) => p.efficiency), order: ["80+ Titanium", "80+ Platinum", "80+ Gold", "80+ Bronze", "Standard"] },
    { id: "modular", label: "Cables", get: as<"psu">((p) => (p.modular ? `${p.modular} modular` : null)), order: ["Full modular", "Semi modular", "Non modular"] },
    { id: "form", label: "Size", get: as<"psu">((p) => p.formFactor) },
    brand,
  ],
  cooler: [
    availability,
    { id: "type", label: "Type", get: as<"cooler">((p) => (p.type === "Air" ? "Air cooler" : "Liquid (AIO)")), order: ["Air cooler", "Liquid (AIO)"] },
    { id: "radiator", label: "Radiator", get: as<"cooler">((p) => (p.radiatorMm ? `${p.radiatorMm} mm` : null)) },
    brand,
  ],
  case: [
    availability,
    { id: "board", label: "Fits boards up to", get: as<"case">((p) => p.motherboardSupport?.[0] ?? null), order: ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"] },
    { id: "color", label: "Colour", get: as<"case">((p) => p.color), order: ["Black", "White", "Grey"] },
    brand,
  ],
  monitor: [
    { id: "segment", label: "Made for", get: as<"monitor">((p) => p.group ?? null) },
    brand,
    {
      id: "size",
      label: "Size",
      get: as<"monitor">((p) => (p.sizeInch ? bucket(Number(p.sizeInch), [[22, "Up to 22″"], [24.5, "24″"], [27, "27″"], [28, "28″"], [32, "32″"]], "34″+") : null)),
      order: ["Up to 22″", "24″", "27″", "28″", "32″", "34″+"],
    },
    { id: "resolution", label: "Resolution", get: as<"monitor">((p) => (p.widthPx ? RESOLUTION[`${p.widthPx}x${p.heightPx}`] ?? `${p.widthPx}×${p.heightPx}` : null)), order: Object.values(RESOLUTION) },
    {
      id: "refresh",
      label: "Refresh rate",
      get: as<"monitor">((p) => bucket(p.refreshHz, [[75, "60–75 Hz"], [120, "100–120 Hz"], [180, "144–180 Hz"], [240, "200–240 Hz"]], "360 Hz+")),
      order: ["60–75 Hz", "100–120 Hz", "144–180 Hz", "200–240 Hz", "360 Hz+"],
    },
    { id: "panel", label: "Panel", get: as<"monitor">((p) => p.panel), order: ["OLED", "IPS", "VA", "TN"] },
  ],
};

function valuesOf(facet: Facet, part: AnyPart): string[] {
  const v = facet.get(part);
  return v == null ? [] : Array.isArray(v) ? v : [v];
}

function passes(part: AnyPart, facets: Facet[], selected: Selected, skip?: string): boolean {
  return facets.every((f) => {
    if (f.id === skip) return true;
    const want = selected[f.id];
    if (!want?.length) return true;
    return valuesOf(f, part).some((v) => want.includes(v));
  });
}

const rupees = new Intl.NumberFormat("en-IN");

function roundNice(n: number): number {
  const step = 10 ** Math.floor(Math.log10(n)) / 2;
  return Math.max(step, Math.round(n / step) * step);
}

export function priceFacet(parts: AnyPart[]): Facet | null {
  const prices = parts
    .map((p) => p.priceRupees)
    .filter((n): n is number => n != null && n > 0)
    .sort((a, b) => a - b);
  if (prices.length < 4) return null;
  const lowest = prices[0];
  const highest = prices[prices.length - 1];
  const edges = [...new Set([0.25, 0.5, 0.75].map((q) => roundNice(prices[Math.floor(q * (prices.length - 1))])))].filter(
    (e) => e > lowest && e <= highest,
  );
  if (edges.length === 0) return null;
  const labels = [
    `Under ₹${rupees.format(edges[0])}`,
    ...edges.slice(1).map((e, i) => `₹${rupees.format(edges[i])} – ${rupees.format(e)}`),
    `₹${rupees.format(edges[edges.length - 1])} and up`,
  ];
  return {
    id: "price",
    label: "Price",
    order: labels,
    get: (p) => {
      if (p.priceRupees == null) return null;
      const price = p.priceRupees;
      const i = edges.findIndex((e) => price < e);
      return labels[i === -1 ? edges.length : i];
    },
  };
}

export function facetsFor(category: Category, parts: AnyPart[]): Facet[] {
  const price = priceFacet(parts);
  return price ? [price, ...FACETS[category]] : FACETS[category];
}

export function applyFilters<P extends AnyPart>(parts: P[], facets: Facet[], selected: Selected): P[] {
  return parts.filter((p) => passes(p, facets, selected));
}

const natural = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export function facetViews(parts: AnyPart[], facets: Facet[], selected: Selected): FacetView[] {
  return facets
    .map((facet) => {
      const counts = new Map<string, number>();
      for (const p of parts) for (const v of valuesOf(facet, p)) if (!counts.has(v)) counts.set(v, 0);
      for (const p of parts) {
        if (!passes(p, facets, selected, facet.id)) continue;
        for (const v of valuesOf(facet, p)) counts.set(v, (counts.get(v) ?? 0) + 1);
      }
      const chosen = selected[facet.id] ?? [];
      const rank = (v: string) => {
        const i = facet.order?.indexOf(v) ?? -1;
        return i === -1 ? Number.MAX_SAFE_INTEGER : i;
      };
      const options = [...counts.entries()]
        .map(([value, count]) => ({ value, count, selected: chosen.includes(value) }))
        .sort((a, b) => rank(a.value) - rank(b.value) || (facet.id === "brand" ? b.count - a.count : 0) || natural.compare(a.value, b.value));
      return { facet, options };
    })
    .filter((v) => v.options.length > 1 || v.options.some((o) => o.selected));
}

export function toggle(selected: Selected, facetId: string, value: string): Selected {
  const current = selected[facetId] ?? [];
  const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  const out = { ...selected, [facetId]: next };
  if (next.length === 0) delete out[facetId];
  return out;
}

export function activeCount(selected: Selected): number {
  return Object.values(selected).reduce((n, v) => n + v.length, 0);
}
