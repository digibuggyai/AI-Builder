import { boolean, index, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { Specs } from "../../sheet/read";

export const sheetProducts = pgTable(
  "sheet_products",
  {
    id: serial("id").primaryKey(),
    key: text("key").notNull().unique(),
    tab: text("tab").notNull(),
    category: text("category").notNull(),
    group: text("group"),
    name: text("name").notNull(),
    details: text("details"),
    skuId: text("sku_id"),
    mpn: text("mpn"),
    url: text("url"),
    backupUrl: text("backup_url"),
    sheetPricePaise: integer("sheet_price_paise"),
    livePricePaise: integer("live_price_paise"),
    liveSource: text("live_source"),
    liveStatus: text("live_status"),
    liveCheckedAt: timestamp("live_checked_at"),
    atlasId: text("atlas_id"),
    atlasPricePaise: integer("atlas_price_paise"),
    atlasMrpPaise: integer("atlas_mrp_paise"),
    atlasCheckedAt: timestamp("atlas_checked_at"),
    overridePricePaise: integer("override_price_paise"),
    inStock: boolean("in_stock").notNull().default(false),
    sheetColor: text("sheet_color"),
    sheetNotes: text("sheet_notes"),
    sheetUpdatedAt: timestamp("sheet_updated_at"),
    specs: jsonb("specs").$type<Specs>(),
    active: boolean("active").notNull().default(true),
    lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("sheet_products_category_idx").on(t.category)],
);

export const syncRuns = pgTable("sync_runs", {
  id: serial("id").primaryKey(),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  finishedAt: timestamp("finished_at"),
  ok: boolean("ok"),
  rows: integer("rows"),
  priceChanges: integer("price_changes"),
  error: text("error"),
  trigger: text("trigger").notNull(),
});
