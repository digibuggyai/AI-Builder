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

export const autoPricePaise = sql<number | null>`${sheetProducts.sheetPricePaise}`;

export const finalPricePaise = sql<number | null>`coalesce(${sheetProducts.overridePricePaise}, ${autoPricePaise})`;

const columns = {
  id: sheetProducts.id,
  category: sheetProducts.category,
  group: sheetProducts.group,
  name: sheetProducts.name,
  details: sheetProducts.details,
  skuId: sheetProducts.skuId,
  pricePaise: finalPricePaise,
  inStock: sheetProducts.inStock,
  specs: sheetProducts.specs,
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

export async function loadHidden(db: Db): Promise<{ category: string; name: string }[]> {
  const rows = await db
    .select(columns)
    .from(sheetProducts)
    .where(and(eq(sheetProducts.active, true), ne(sheetProducts.category, "peripheral")));
  return rows.filter((r) => !toPart(r)).map((r) => ({ category: r.category, name: r.name }));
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
