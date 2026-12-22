import { checkBuild } from "./check";
import type { Build, Catalog, Category, Issue, PartBase } from "./types";

export type BuildPart = {
  id: string;
  category: Category;
  name: string;
  match: string[];
  not?: string[];
  similar?: string[];
  note?: string;
};

const p = (id: string, category: Category, name: string, match: string[], extra: Omit<BuildPart, "id" | "category" | "name" | "match"> = {}): BuildPart => ({
  id,
  category,
  name,
  match,
  ...extra,
});

export const BUILD_PARTS: BuildPart[] = [
  p("r5-5600x", "cpu", "AMD Ryzen 5 5600X", ["\\b5600x\\b"]),
  p("r5-7500f", "cpu", "AMD Ryzen 5 7500F", ["\\b7500f\\b"]),
  p("r5-7500x", "cpu", "AMD Ryzen 5 7500X", ["\\b7500x\\b"], { note: "Confirm the exact model: AMD sells the 7500F and the 7500X3D." }),
  p("r5-7600x", "cpu", "AMD Ryzen 5 7600X", ["\\b7600x\\b"]),
  p("r7-7700x", "cpu", "AMD Ryzen 7 7700X", ["\\b7700x\\b"]),
  p("r7-9700x", "cpu", "AMD Ryzen 7 9700X", ["\\b9700x\\b"]),
  p("u5-245k", "cpu", "Intel Core Ultra 5 245K", ["\\bultra 5 245k\\b"]),

  p("b550m-pro-vdh", "motherboard", "MSI B550M Pro-VDH WiFi", ["\\bb550m pro vdh\\b"]),
  p("b850m-gaming-plus", "motherboard", "MSI B850M Gaming Plus WiFi 6E", ["\\bb850m gaming plus\\b"]),
  p("b850m-gaming-pro", "motherboard", "MSI B850M Gaming Pro WiFi6E (M-ATX)", ["\\bb850m gaming pro\\b"], { similar: ["\\bb850 gaming pro\\b"] }),
  p("b850-gaming-plus", "motherboard", "MSI B850 Gaming Plus WiFi 6E (ATX)", ["\\bb850 gaming plus\\b"], { similar: ["\\bb850m gaming plus\\b"] }),
  p("b850-tomahawk-max", "motherboard", "MSI MAG B850 Tomahawk Max WiFi", ["\\bb850 tomahawk max\\b"], { similar: ["\\btomahawk max\\b"] }),
  p("b860m-gaming-plus", "motherboard", "MSI B860M Gaming Plus WiFi6E", ["\\bb860m gaming plus\\b"]),

  p("lpx-16-3200", "ram", "Corsair Vengeance LPX 16GB 3200MHz CL16 DDR4", ["\\bvengeance lpx\\b", "\\b16gb\\b", "\\b3200"], { not: ["\\b32gb\\b"] }),
  p("crucial-pro-oc-16-6000", "ram", "Crucial Pro OC Black 16GB DDR5 6000 CL36", ["\\bcrucial pro oc\\b", "\\b16gb\\b", "\\b6000", "\\bcl36\\b"], {
    not: ["\\b32gb\\b"],
    similar: ["\\bcrucial pro oc\\b", "\\bddr5\\b"],
  }),
  p("crucial-pro-16-6000-cl48", "ram", "Crucial Pro 16GB DDR5 6000 CL48", ["\\bcrucial pro 16gb\\b", "\\b6000", "\\bcl48\\b"]),
  p("vengeance-16-6000", "ram", "Corsair Vengeance 16GB DDR5 6000 CL36", ["\\bvengeance 16gb\\b", "\\b6000", "\\bcl36\\b"]),
  p("lancer-white-16", "ram", "ADATA XPG Lancer Blade White 16GB DDR5 6000 CL36", ["\\blancer blade\\b", "\\bwhite\\b", "\\b16gb\\b"], {
    not: ["\\b32gb\\b"],
    similar: ["\\blancer blade\\b"],
  }),

  p("msi-3050-ventus-6", "gpu", "MSI RTX 3050 Ventus 2X OC 6GB", ["\\bmsi\\b", "\\b3050\\b", "\\bventus\\b", "\\b6gb?\\b"], { similar: ["\\bmsi\\b", "\\b3050\\b", "\\bventus\\b"] }),
  p("msi-5050-gaming-oc", "gpu", "MSI RTX 5050 Gaming OC 8GB", ["\\bmsi\\b", "\\b5050\\b", "\\bgaming\\b"], { not: ["\\bshadow\\b", "\\bventus\\b"] }),
  p("msi-5050-shadow", "gpu", "MSI RTX 5050 Shadow 2X OC 8GB", ["\\bmsi\\b", "\\b5050\\b", "\\bshadow\\b"]),
  p("msi-5060-ventus-8", "gpu", "MSI RTX 5060 Ventus 2X OC 8GB", ["\\bmsi\\b", "\\b5060\\b", "\\bventus\\b"], { not: ["\\bti\\b", "\\b16gb?\\b"] }),
  p("msi-5060-ventus-16", "gpu", "MSI RTX 5060 Ventus 2X OC 16GB", ["\\bmsi\\b", "\\b5060\\b", "\\bventus\\b", "\\b16gb?\\b"], {
    not: ["\\bti\\b"],
    similar: ["\\bmsi\\b", "\\b5060 ti\\b", "\\bventus\\b", "\\b16gb?\\b"],
    note: "This card doesn't exist: the RTX 5060 is 8GB only. Probably the RTX 5060 Ti Ventus 16GB.",
  }),
  p("msi-5060ti-ventus-8", "gpu", "MSI RTX 5060 Ti Ventus 2X OC Plus 8GB", ["\\bmsi\\b", "\\b5060 ti\\b", "\\bventus\\b", "\\b8gb?\\b"]),
  p("msi-5060ti-ventus-16", "gpu", "MSI RTX 5060 Ti Ventus 2X OC Plus 16GB", ["\\bmsi\\b", "\\b5060 ti\\b", "\\bventus\\b", "\\b16gb?\\b"]),
  p("colorful-5060ti-duo-16", "gpu", "Colorful RTX 5060 Ti Gaming Duo 16GB", ["\\bcolorful\\b", "\\b5060 ti\\b", "\\bgaming duo\\b", "\\b16gb?\\b"], {
    similar: ["\\bcolorful\\b", "\\b5060 ti\\b", "\\bgaming duo\\b"],
  }),

  p("e100-1tb", "storage", "Crucial E100 1TB NVMe Gen4", ["\\be100 1tb\\b"]),
  p("sn7100-1tb", "storage", "WD Black SN7100 1TB NVMe Gen4", ["\\bsn7100\\b", "\\b1tb\\b"]),
  p("mp600-pro-nh-1tb", "storage", "Corsair MP600 Pro NH 1TB NVMe Gen4", ["\\bmp600 pro nh 1tb\\b"]),

  p("a650bn", "psu", "MSI MAG A650BN 650W 80+ Bronze", ["\\ba650bn\\b"]),
  p("a750bn", "psu", "MSI MAG A750BN PCIe5 750W 80+ Bronze", ["\\ba750bn\\b"]),
  p("a750gl", "psu", "MSI MAG A750GL PCIe5 750W Gold Fully Modular", ["\\ba750gl\\b"], { not: ["\\bwhite\\b"] }),
  p("a750gn", "psu", "MSI MAG A750GN PCIe5 750W Gold ATX 3.1", ["\\ba750gn\\b"]),
  p("a850gl", "psu", "MSI MAG A850GL PCIe5 850W Gold Fully Modular", ["\\ba850gl\\b"], { not: ["\\bwhite\\b"] }),
  p("a850gl-white", "psu", "MSI MAG A850GL PCIe5 White 850W Gold ATX 3.1", ["\\ba850gl\\b", "\\bwhite\\b"]),

  p("ak400", "cooler", "DeepCool AK400 Black", ["\\bak400\\b"], { not: ["\\bdigital\\b", "\\bwhite\\b"], similar: ["\\bak400\\b"] }),
  p("le360-v2", "cooler", "DeepCool LE360 V2 ARGB 360mm Liquid", ["\\ble360\\b"]),
  p("aa13-black", "cooler", "MSI MAG Corefrozr AA13 ARGB (Black)", ["\\bcorefrozr aa13\\b"], { not: ["\\bwhite\\b"], similar: ["\\bcorefrozr aa13\\b"] }),
  p("aa13-white", "cooler", "MSI MAG Corefrozr AA13 White ARGB", ["\\bcorefrozr aa13\\b", "\\bwhite\\b"]),
  p("coreliquid-white", "cooler", "MSI MAG Coreliquid A13 360 ARGB White", ["\\bcoreliquid a13 360\\b", "\\bwhite\\b"]),
  p("freezer36-argb", "cooler", "Arctic Freezer 36 ARGB Black", ["\\bfreezer 36 argb\\b"], { not: ["\\bwhite\\b"] }),

  p("forge-120a", "case", "MSI MAG Forge 120A Airflow", ["\\bforge 120a\\b"]),
  p("forge-130a", "case", "MSI MAG Forge 130A Airflow ARGB", ["\\bforge 130a\\b"]),
  p("elite-681", "case", "Cooler Master Elite 681 ARGB", ["\\belite 681\\b"]),
  p("crystal-z2", "case", "Ant Esports Crystal Z2 ARGB White", ["\\bcrystal z2\\b"]),
  p("h570-white", "case", "Thermaltake H570 TG ARGB White", ["\\bh570\\b"]),
];

type Slots = Record<"cpu" | "motherboard" | "ram" | "gpu" | "storage" | "psu" | "cooler" | "case", string>;

export type ReadyBuild = { id: string; range: string; name: string; tier: "Starter" | "Pro" | "Elite"; lakh: number; parts: Slots };

export const READY_RANGES: { slug: string; name: string }[] = [
  { slug: "budget", name: "Budget" },
  { slug: "gaming", name: "Gaming" },
  { slug: "editing", name: "Editing" },
  { slug: "content", name: "Content creation" },
  { slug: "3d", name: "3D & animation" },
  { slug: "vfx", name: "VFX & graphic design" },
  { slug: "ai", name: "AI / ML" },
  { slug: "architect", name: "Architect" },
  { slug: "streaming", name: "Streaming" },
  { slug: "white", name: "Aesthetic white" },
];

const slots = (cpu: string, motherboard: string, ram: string, gpu: string, storage: string, psu: string, cooler: string, kase: string): Slots => ({
  cpu,
  motherboard,
  ram,
  gpu,
  storage,
  psu,
  cooler,
  case: kase,
});

const STARTER = slots("r5-7500f", "b850m-gaming-plus", "crucial-pro-oc-16-6000", "msi-5060-ventus-8", "e100-1tb", "a650bn", "ak400", "forge-130a");
const PRO = slots("r7-7700x", "b850m-gaming-plus", "crucial-pro-oc-16-6000", "msi-5060-ventus-8", "sn7100-1tb", "a750gl", "le360-v2", "elite-681");
const ELITE = slots("r7-9700x", "b850m-gaming-plus", "crucial-pro-oc-16-6000", "colorful-5060ti-duo-16", "sn7100-1tb", "a850gl", "le360-v2", "elite-681");

const b = (range: string, tier: ReadyBuild["tier"], name: string, lakh: number, parts: Slots): ReadyBuild => ({
  id: `${range}-${tier.toLowerCase()}`,
  range,
  name,
  tier,
  lakh,
  parts,
});

export const READY_BUILDS: ReadyBuild[] = [
  b("budget", "Starter", "Budget Starter", 1.1, slots("r5-5600x", "b550m-pro-vdh", "lpx-16-3200", "msi-3050-ventus-6", "mp600-pro-nh-1tb", "a750bn", "aa13-black", "forge-120a")),
  b("budget", "Pro", "Budget Pro", 1.25, slots("r5-5600x", "b550m-pro-vdh", "lpx-16-3200", "msi-5050-shadow", "mp600-pro-nh-1tb", "a750bn", "aa13-black", "forge-120a")),
  b("budget", "Elite", "Budget Elite", 1.5, slots("r5-7600x", "b850m-gaming-pro", "crucial-pro-16-6000-cl48", "msi-5050-shadow", "mp600-pro-nh-1tb", "a750bn", "aa13-black", "elite-681")),

  b("gaming", "Starter", "Gaming Starter", 1.55, { ...STARTER, cpu: "r5-7600x", gpu: "msi-5050-gaming-oc" }),
  b("gaming", "Pro", "Gaming Pro", 1.85, { ...PRO, motherboard: "b850-gaming-plus", storage: "e100-1tb" }),
  b("gaming", "Elite", "Gaming Elite", 2.1, { ...ELITE, motherboard: "b850-tomahawk-max", gpu: "msi-5060ti-ventus-8" }),

  b("editing", "Starter", "Edit Starter", 1.55, STARTER),
  b("editing", "Pro", "Edit Pro", 1.8, PRO),
  b("editing", "Elite", "Edit Elite", 2.3, ELITE),

  b("content", "Starter", "Creator Starter", 1.6, STARTER),
  b("content", "Pro", "Creator Pro", 1.8, PRO),
  b("content", "Elite", "Creator Elite", 2.35, { ...ELITE, gpu: "msi-5060ti-ventus-16" }),

  b("3d", "Starter", "3D Starter", 1.6, STARTER),
  b("3d", "Pro", "Animation Pro", 1.85, { ...PRO, motherboard: "b850-gaming-plus" }),
  b("3d", "Elite", "Animation Elite", 2.34, { ...ELITE, motherboard: "b850-gaming-plus" }),

  b("vfx", "Starter", "Visual Starter", 1.6, { ...STARTER, cpu: "r5-7500x" }),
  b("vfx", "Pro", "VFX Pro", 1.8, { ...PRO, psu: "a750bn" }),
  b("vfx", "Elite", "VFX Elite", 2.35, { ...ELITE, gpu: "msi-5060ti-ventus-16" }),

  b("ai", "Starter", "AI Starter", 1.5, STARTER),
  b("ai", "Pro", "AI Pro", 1.75, PRO),
  b("ai", "Elite", "AI Elite", 2.25, { ...ELITE, gpu: "msi-5060-ventus-16" }),

  b("architect", "Starter", "Architect Studio", 1.5, STARTER),
  b("architect", "Pro", "Architect Pro", 1.8, PRO),
  b("architect", "Elite", "Architect Elite", 2.25, ELITE),

  b("streaming", "Pro", "Stream Pro", 2.2, slots("u5-245k", "b860m-gaming-plus", "vengeance-16-6000", "msi-5060ti-ventus-16", "mp600-pro-nh-1tb", "a750gn", "freezer36-argb", "forge-120a")),

  b("white", "Starter", "Snow Starter", 1.6, slots("r5-7600x", "b850m-gaming-plus", "lancer-white-16", "msi-5060-ventus-8", "e100-1tb", "a750gl", "aa13-white", "crystal-z2")),
  b("white", "Pro", "Arctic Pro", 1.9, slots("r7-7700x", "b850m-gaming-plus", "lancer-white-16", "msi-5060ti-ventus-8", "e100-1tb", "a850gl", "coreliquid-white", "h570-white")),
  b("white", "Elite", "White Elite", 2.2, slots("r7-9700x", "b850-gaming-plus", "lancer-white-16", "colorful-5060ti-duo-16", "sn7100-1tb", "a850gl-white", "coreliquid-white", "h570-white")),
];

export const READY_SCORES: Record<string, { cpu: [number, number]; gpu: number }> = {
  "gaming-starter": { cpu: [2592, 13590], gpu: 93511 },
  "gaming-pro": { cpu: [2500, 14950], gpu: 121307 },
  "gaming-elite": { cpu: [3006, 17640], gpu: 136261 },
};

export type PartStatus = "ready" | "no-price" | "similar" | "missing";

type CatalogPart = PartBase;

export type CheckedPart = {
  part: BuildPart;
  status: PartStatus;
  found: CatalogPart | null;
  similar: CatalogPart[];
  usedIn: ReadyBuild[];
};

export type CheckedBuild = {
  build: ReadyBuild;
  parts: { slot: Category; checked: CheckedPart }[];
  complete: boolean;
  totalRupees: number;
  onDemand: boolean;
  issues: Issue[];
};

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const all = (patterns: string[], name: string) => patterns.every((re) => new RegExp(re).test(name));
const none = (patterns: string[] | undefined, name: string) => !patterns?.some((re) => new RegExp(re).test(name));

function rank(part: CatalogPart) {
  return (part.priceRupees != null ? 2 : 0) + (part.inStock ? 1 : 0);
}

export function findPart(def: BuildPart, catalog: Catalog) {
  const pool = (catalog[def.category] ?? []) as CatalogPart[];
  const named = pool.map((part) => ({ part, name: normalize(part.name) }));
  const found = named.filter(({ name }) => all(def.match, name) && none(def.not, name)).map(({ part }) => part);
  found.sort((a, b) => rank(b) - rank(a));
  const similar = found.length || !def.similar ? [] : named.filter(({ name }) => all(def.similar!, name)).map(({ part }) => part);
  return { found: found[0] ?? null, similar };
}

export function checkReadyBuilds(catalog: Catalog) {
  const parts = new Map<string, CheckedPart>();
  for (const def of BUILD_PARTS) {
    const { found, similar } = findPart(def, catalog);
    const status: PartStatus = found ? (found.priceRupees != null ? "ready" : "no-price") : similar.length ? "similar" : "missing";
    parts.set(def.id, { part: def, status, found, similar, usedIn: READY_BUILDS.filter((rb) => Object.values(rb.parts).includes(def.id)) });
  }

  const builds: CheckedBuild[] = READY_BUILDS.map((build) => {
    const list = (Object.entries(build.parts) as [Category, string][]).map(([slot, id]) => ({ slot, checked: parts.get(id)! }));
    const picked = Object.fromEntries(list.filter(({ checked }) => checked.found).map(({ slot, checked }) => [slot, checked.found])) as Build;
    return {
      build,
      parts: list,
      complete: list.every(({ checked }) => checked.status === "ready"),
      totalRupees: list.reduce((sum, { checked }) => sum + (checked.found?.priceRupees ?? 0), 0),
      onDemand: list.some(({ checked }) => checked.found && !checked.found.inStock),
      issues: checkBuild(picked).filter((i) => i.level !== "info"),
    };
  });

  return { parts: [...parts.values()], builds };
}
