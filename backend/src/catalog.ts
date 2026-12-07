import { CATEGORIES, type Catalog } from "@pcb/shared";
import { and, eq, ne, sql } from "drizzle-orm";
import { type Db, sheetProducts } from "./db";
import { toPart } from "./sheet/specs";

export type Extra = {
  id: number;
  slug: string;
  name: string;
  group: string | null;
  priceRupees: number | null;
  inStock: boolean;
};

const columns = {
  id: sheetProducts.id,
  category: sheetProducts.category,
  group: sheetProducts.group,
  name: sheetProducts.name,
  details: sheetProducts.details,
  skuId: sheetProducts.skuId,
  pricePaise: sql<number | null>`coalesce(${sheetProducts.overridePricePaise}, case when split_part(${sheetProducts.liveStatus}, ':', 1) in ('ok', 'out_of_stock', 'sku_mismatch', 'no_price') then ${sheetProducts.livePricePaise} else ${sheetProducts.sheetPricePaise} end)`,
  inStock: sheetProducts.inStock,
};

export async function loadCatalog(db: Db): Promise<Catalog> {
  const rows = await db
    .select(columns)
    .from(sheetProducts)
    .where(and(eq(sheetProducts.active, true), ne(sheetProducts.category, "peripheral")));

  const catalog = Object.fromEntries(CATEGORIES.map((c) => [c, []])) as unknown as Catalog;
  for (const row of rows) {
    const parsed = toPart(row);
    if (parsed) (catalog[parsed.category] as unknown[]).push(parsed.part);
  }
  return catalog;
}

export async function loadExtras(db: Db): Promise<Extra[]> {
  const rows = await db
    .select(columns)
    .from(sheetProducts)
    .where(and(eq(sheetProducts.active, true), eq(sheetProducts.category, "peripheral")));
  return rows.map((r) => ({
    id: r.id,
    slug: `peripheral-${r.id}`,
    name: r.name,
    group: r.group,
    priceRupees: r.pricePaise == null ? null : Math.round(r.pricePaise / 100),
    inStock: r.inStock,
  }));
}
