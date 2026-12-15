import ExcelJS from "exceljs";

export type ProductCategory =
  | "cpu"
  | "gpu"
  | "motherboard"
  | "ram"
  | "storage"
  | "psu"
  | "cooler"
  | "case"
  | "monitor"
  | "peripheral";

export type SpecValue = string | number | boolean | string[] | number[];
export type Specs = Record<string, SpecValue>;

export type SheetProduct = {
  key: string;
  tab: string;
  category: ProductCategory;
  group: string | null;
  name: string;
  details: string | null;
  skuId: string | null;
  mpn: string | null;
  url: string | null;
  backupUrl: string | null;
  pricePaise: number | null;
  inStock: boolean;
  color: string | null;
  notes: string | null;
  updatedAt: Date | null;
  specs: Specs | null;
};

type Parse = (raw: string) => SpecValue | null;

const num: Parse = (v) => {
  const m = v.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
};
const str: Parse = (v) => v || null;
const bool: Parse = (v) => (/^(yes|y|true|1)$/i.test(v) ? true : /^(no|n|false|0)$/i.test(v) ? false : null);
const nums: Parse = (v) => {
  const list = v.match(/\d+/g)?.map(Number) ?? [];
  return list.length ? list : null;
};
const list: Parse = (v) => {
  const items = v.split(/[,/|]/).map((x) => x.trim()).filter(Boolean);
  return items.length ? items : null;
};
const gb: Parse = (v) => {
  const m = v.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(TB|GB)?/i);
  return m ? Math.round(Number(m[1]) * (/tb/i.test(m[2] ?? "") ? 1000 : 1)) : null;
};

type Column = [key: string, headers: string[], parse: Parse];

const COMMON_SPECS: Column[] = [["brand", ["brand"], str]];

const SPECS: Record<ProductCategory, Column[]> = {
  cpu: [
    ["socket", ["socket"], str],
    ["cores", ["cores"], num],
    ["threads", ["threads"], num],
    ["baseClockGhz", ["baseclockghz", "baseclock"], num],
    ["boostClockGhz", ["boostclockghz", "boostclock"], num],
    ["tdpW", ["tdpw", "tdp"], num],
    ["memoryTypes", ["memorytype", "memorytypes", "ramtype"], list],
    ["maxMemorySpeedMts", ["maxmemoryspeedmts", "maxmemoryspeed"], num],
    ["hasIntegratedGraphics", ["integratedgraphics"], bool],
    ["pcieVersion", ["pcieversion", "pcie"], num],
  ],
  gpu: [
    ["chipMaker", ["chipmaker"], str],
    ["chipset", ["chipset"], str],
    ["vramGb", ["memorysize", "vramgb", "vram"], num],
    ["lengthMm", ["lengthmm", "length"], num],
    ["slotWidth", ["slotwidth"], str],
    ["tdpW", ["tdpw", "tdp"], num],
    ["recommendedPsuW", ["recommendedpsuw", "recommendedpsu"], num],
    ["powerConnectors", ["powerconnectors"], str],
    ["pcieVersion", ["pcieversion", "pcie"], num],
  ],
  motherboard: [
    ["socket", ["socket"], str],
    ["chipset", ["chipset"], str],
    ["memoryType", ["ramtype", "memorytype"], str],
    ["formFactor", ["formfactor"], str],
    ["ramSlots", ["ramslots"], num],
    ["maxRamGb", ["maxramgb"], num],
    ["maxRamSpeedMts", ["maxramspeedmts"], num],
    ["m2Slots", ["m2slots"], num],
    ["sataPorts", ["sataports"], num],
    ["pcieVersion", ["pcieversion", "pcie"], num],
    ["hasWifi", ["wifi"], bool],
  ],
  ram: [
    ["memoryType", ["ramtype", "memorytype"], str],
    ["capacityGb", ["capacity", "totalcapacitygb", "capacitygb"], gb],
    ["speedMts", ["speed", "speedmts"], num],
    ["modules", ["sticks", "modules"], num],
    ["casLatency", ["caslatency", "cl"], num],
    ["heightMm", ["heightmm"], num],
    ["rgb", ["rgb"], bool],
  ],
  storage: [
    ["storageType", ["storagetype", "type"], str],
    ["interface", ["interface"], str],
    ["placement", ["placement"], str],
    ["capacityGb", ["capacity", "capacitygb"], gb],
    ["pcieVersion", ["pcieversion", "pcie"], num],
    ["readMbps", ["readmbps"], num],
    ["writeMbps", ["writembps"], num],
  ],
  psu: [
    ["wattage", ["wattage"], num],
    ["efficiency", ["efficiencyrating", "efficiency"], str],
    ["modular", ["modularity", "modular"], str],
    ["formFactor", ["formfactor"], str],
    ["has12v2x6", ["16pin12v2x6connector", "12v2x6", "16pinconnector"], bool],
  ],
  cooler: [
    ["coolerType", ["coolertype", "type"], str],
    ["radiatorMm", ["radiatorsize", "radiatormm"], num],
    ["sockets", ["supportedsockets"], list],
    ["tdpRatingW", ["tdpratingw", "tdprating"], num],
    ["heightMm", ["heightmm"], num],
    ["color", ["variant", "colour", "color"], str],
  ],
  case: [
    ["motherboardSupport", ["motherboardsupport"], list],
    ["psuSupport", ["psusupport"], list],
    ["maxGpuLengthMm", ["maxgpulengthmm"], num],
    ["maxCoolerHeightMm", ["maxcoolerheightmm"], num],
    ["radiatorSupportMm", ["radiatorsupportmm", "radiatorsupport"], nums],
    ["drives25", ["25drivebays"], num],
    ["drives35", ["35drivebays"], num],
    ["color", ["colour", "color"], str],
  ],
  monitor: [
    ["sizeInch", ["sizeinch", "size"], num],
    ["widthPx", ["resolutionwidthpx", "widthpx"], num],
    ["heightPx", ["resolutionheightpx", "heightpx"], num],
    ["refreshHz", ["refreshratehz", "refreshrate"], num],
    ["panel", ["panel"], str],
    ["responseMs", ["responsetimems", "responsetime"], num],
  ],
  peripheral: [["type", ["type"], str]],
};

export const TABS: { names: string[]; category: ProductCategory; required: boolean }[] = [
  { names: ["Processor", "CPU"], category: "cpu", required: true },
  { names: ["GPU", "Graphics Card"], category: "gpu", required: true },
  { names: ["Motherboard"], category: "motherboard", required: true },
  { names: ["RAM"], category: "ram", required: true },
  { names: ["Storage"], category: "storage", required: true },
  { names: ["PSU", "Power Supply"], category: "psu", required: true },
  { names: ["Cooler", "CPU Cooler"], category: "cooler", required: true },
  { names: ["Cabinet", "Cabinets", "Case"], category: "case", required: true },
  { names: ["Monitor", "Monitors"], category: "monitor", required: false },
  { names: ["Peripheral", "Peripherals"], category: "peripheral", required: false },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function text(cell: ExcelJS.Cell): string {
  const v = cell.value;
  if (v == null) return "";
  if (typeof v === "string") return v.replace(/\s+/g, " ").trim();
  if (typeof v === "number") return String(v);
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((t) => t.text).join("").replace(/\s+/g, " ").trim();
    if ("text" in v && typeof v.text === "string") return v.text.trim();
    if ("hyperlink" in v && typeof v.hyperlink === "string") return v.hyperlink.trim();
    if ("result" in v && v.result != null) return String(v.result).trim();
  }
  return String(cell.text ?? "").trim();
}

function rupeesToPaise(raw: string): number | null {
  const n = Number(raw.replace(/[^\d.]/g, ""));
  return raw && Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function readTab(ws: ExcelJS.Worksheet, category: ProductCategory, taken: Set<string>): SheetProduct[] | null {
  const header = new Map<string, number>();
  ws.getRow(1).eachCell((cell, col) => {
    const h = norm(text(cell));
    if (h && !header.has(h)) header.set(h, col);
  });
  const col = (...names: string[]) => names.map((n) => header.get(n)).find((c) => c != null) ?? 0;

  const nameCol = col("name", "productname");
  const priceCol = col("saleprice", "sellingprice", "price");
  const stockCol = col("availability", "status", "stock");
  if (!nameCol || !priceCol || !stockCol) return null;
  const skuCol = col("skuid", "sku");
  const mpnCol = col("mpn", "model", "partnumber");
  const showCol = col("showonwebsite");
  const imageCol = col("imagelink", "image");
  const specCols = [...COMMON_SPECS, ...SPECS[category]]
    .map(([key, headers, parse]) => ({ key, parse, col: col(...headers) }))
    .filter((s) => s.col > 0);

  const out: SheetProduct[] = [];
  ws.eachRow((row, r) => {
    if (r === 1) return;
    const name = text(row.getCell(nameCol));
    if (!name) return;
    if (showCol && bool(text(row.getCell(showCol))) === false) return;

    const specs: Specs = {};
    for (const s of specCols) {
      const raw = text(row.getCell(s.col));
      const value = raw && !/^(na|n\/a|-)$/i.test(raw) ? s.parse(raw) : null;
      if (value != null) specs[s.key] = value;
    }
    if (imageCol) {
      const image = text(row.getCell(imageCol));
      if (/^https:\/\//i.test(image)) specs.imageUrl = image;
    }

    const external = category === "storage" && /external/i.test(String(specs.placement ?? ""));
    const finalCategory: ProductCategory = external ? "peripheral" : category;
    const group = external ? "External storage" : finalCategory === "peripheral" ? (typeof specs.type === "string" ? specs.type : null) : null;

    const sku = skuCol ? text(row.getCell(skuCol)) || null : null;
    const base = `${finalCategory}:${slugify(sku ?? name) || r}`;
    let key = base;
    for (let n = 2; taken.has(key); n++) key = `${base}#${n}`;
    taken.add(key);

    out.push({
      key,
      tab: ws.name,
      category: finalCategory,
      group,
      name,
      details: null,
      skuId: sku,
      mpn: mpnCol ? text(row.getCell(mpnCol)) || null : null,
      url: null,
      backupUrl: null,
      pricePaise: rupeesToPaise(text(row.getCell(priceCol))),
      inStock: /^(in ?stock|available|yes)\b/i.test(text(row.getCell(stockCol))),
      color: null,
      notes: text(row.getCell(stockCol)) || null,
      updatedAt: null,
      specs: Object.keys(specs).length ? specs : null,
    });
  });
  return out;
}

export async function downloadSheet(sheetId: string): Promise<ArrayBuffer> {
  const res = await fetch(`https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`, {
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`Sheet download failed: HTTP ${res.status}. Is the sheet shared as "Anyone with the link"?`);
  return res.arrayBuffer();
}

export async function readSheet(data: ArrayBuffer): Promise<{ products: SheetProduct[]; missingTabs: string[] }> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(data);
  const byName = new Map(wb.worksheets.map((ws) => [norm(ws.name), ws]));
  const products: SheetProduct[] = [];
  const missingTabs: string[] = [];
  const taken = new Set<string>();
  for (const t of TABS) {
    const ws = t.names.map((n) => byName.get(norm(n))).find(Boolean);
    const rows = ws ? readTab(ws, t.category, taken) : null;
    if (!rows) {
      if (t.required) missingTabs.push(ws ? `${ws.name} (needs Name, Sale Price and Availability columns)` : t.names[0]!);
      continue;
    }
    products.push(...rows);
  }
  return { products, missingTabs };
}
