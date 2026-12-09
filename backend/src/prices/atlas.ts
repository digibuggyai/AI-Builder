import { eq } from "drizzle-orm";
import { MongoClient } from "mongodb";
import { type Db, sheetProducts } from "../db";

type Component = {
  _id: { toString(): string };
  name?: string;
  sale_price?: number;
  mrp_price?: number;
  isactive?: boolean;
  needReview?: boolean;
  urls?: ({ link?: string } | string)[];
};

type AtlasPrice = { id: string; pricePaise: number; mrpPaise: number | null };

export type AtlasRunResult = { ok: boolean; components: number; usable: number; matched: number; changed: number; error?: string };

function atlasUri() {
  const uri = process.env.ATLAS_URI;
  if (!uri) return null;
  const password = process.env.ATLAS_PASSWORD;
  return uri.includes("<db_password>") && password ? uri.replace("<db_password>", encodeURIComponent(password)) : uri;
}

export function linkKey(link: string | null | undefined) {
  if (!link) return null;
  try {
    const u = new URL(link);
    return (u.host.replace(/^www\./, "") + u.pathname).toLowerCase().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

const toPaise = (rupees: number | undefined) => (typeof rupees === "number" && rupees > 0 ? Math.round(rupees * 100) : null);

let client: MongoClient | null = null;
let running: Promise<AtlasRunResult> | null = null;

async function readComponents(): Promise<Component[]> {
  client ??= new MongoClient(atlasUri()!, { serverSelectionTimeoutMS: 15_000, readPreference: "secondaryPreferred", appName: "ai-pc-builder" });
  return client
    .db(process.env.ATLAS_DB || undefined)
    .collection<Component>(process.env.ATLAS_COLLECTION || "components")
    .find({}, { projection: { name: 1, sale_price: 1, mrp_price: 1, isactive: 1, needReview: 1, urls: 1 } })
    .toArray();
}

export function atlasEnabled() {
  return atlasUri() != null;
}

export function refreshAtlasPrices(db: Db): Promise<AtlasRunResult> {
  if (!atlasEnabled()) return Promise.resolve({ ok: false, components: 0, usable: 0, matched: 0, changed: 0, error: "ATLAS_URI is not set" });
  running ??= run(db).finally(() => {
    running = null;
  });
  return running;
}

async function run(db: Db): Promise<AtlasRunResult> {
  let components: Component[];
  try {
    components = await readComponents();
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`Atlas prices: could not read (${error}), keeping the last prices`);
    return { ok: false, components: 0, usable: 0, matched: 0, changed: 0, error };
  }

  const byLink = new Map<string, AtlasPrice>();
  let usable = 0;
  for (const c of components) {
    const pricePaise = toPaise(c.sale_price);
    if (c.isactive === false || c.needReview === true || pricePaise == null) continue;
    usable++;
    for (const u of c.urls ?? []) {
      const key = linkKey(typeof u === "string" ? u : u.link);
      if (key) byLink.set(key, { id: c._id.toString(), pricePaise, mrpPaise: toPaise(c.mrp_price) });
    }
  }

  const rows = await db
    .select({
      id: sheetProducts.id,
      url: sheetProducts.url,
      backupUrl: sheetProducts.backupUrl,
      atlasId: sheetProducts.atlasId,
      atlasPricePaise: sheetProducts.atlasPricePaise,
      atlasMrpPaise: sheetProducts.atlasMrpPaise,
    })
    .from(sheetProducts);

  const now = new Date();
  let matched = 0;
  let changed = 0;
  for (const row of rows) {
    const hit = [row.url, row.backupUrl].map(linkKey).map((k) => (k ? byLink.get(k) : undefined)).find(Boolean) ?? null;
    if (hit) matched++;
    const same =
      (hit?.id ?? null) === row.atlasId && (hit?.pricePaise ?? null) === row.atlasPricePaise && (hit?.mrpPaise ?? null) === row.atlasMrpPaise;
    if (same) {
      if (hit) await db.update(sheetProducts).set({ atlasCheckedAt: now }).where(eq(sheetProducts.id, row.id));
      continue;
    }
    changed++;
    await db
      .update(sheetProducts)
      .set({
        atlasId: hit?.id ?? null,
        atlasPricePaise: hit?.pricePaise ?? null,
        atlasMrpPaise: hit?.mrpPaise ?? null,
        atlasCheckedAt: hit ? now : null,
      })
      .where(eq(sheetProducts.id, row.id));
  }

  console.log(`Atlas prices: ${components.length} components, ${usable} usable, ${matched} matched to our parts, ${changed} changed`);
  return { ok: true, components: components.length, usable, matched, changed };
}

export function startAtlasSchedule(db: Db) {
  if (!atlasEnabled()) {
    console.log("Atlas prices: off (no ATLAS_URI)");
    return;
  }
  const minutes = Math.max(5, Number(process.env.ATLAS_MINUTES ?? 30));
  setTimeout(() => void refreshAtlasPrices(db), 10_000);
  setInterval(() => void refreshAtlasPrices(db), minutes * 60_000);
  console.log(`Atlas prices every ${minutes} minutes`);
}

export async function closeAtlas() {
  await client?.close();
  client = null;
}
