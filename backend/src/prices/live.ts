import { and, eq, isNotNull, isNull, or } from "drizzle-orm";
import { type Db, sheetProducts } from "../db";

export type LiveResult =
  | { status: "ok"; pricePaise: number; source: string }
  | { status: "out_of_stock" | "sku_mismatch" | "no_price" | "unsupported" | "error"; source: string | null; detail?: string };

const HEADERS = {
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
  accept: "text/html,application/json",
};

export const normSku = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function sameSku(expected: string, found: (string | null | undefined)[]) {
  const want = normSku(expected);
  if (want.length < 5) return false;
  return found.some((f) => {
    if (!f) return false;
    const got = normSku(f);
    return got.length >= 5 && (got === want || got.includes(want) || want.includes(got));
  });
}

const toPaise = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
};

type LdOffer = { price?: unknown; lowPrice?: unknown; availability?: string };
type LdProduct = { "@type"?: string | string[]; mpn?: string; model?: string; sku?: string; name?: string; offers?: LdOffer | LdOffer[] };

function ldProducts(html: string): LdProduct[] {
  const out: LdProduct[] = [];
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data: unknown = JSON.parse(m[1]!.trim());
      const items = (Array.isArray(data) ? data : [data]).flatMap((d) => (d && typeof d === "object" && "@graph" in d ? (d["@graph"] as unknown[]) : [d]));
      for (const it of items as LdProduct[]) {
        const t = it?.["@type"];
        if (t === "Product" || (Array.isArray(t) && t.includes("Product"))) out.push(it);
      }
    } catch {}
  }
  return out;
}

async function fromMd(url: string, mpn: string): Promise<LiveResult> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) return { status: "error", source: "md", detail: `HTTP ${res.status}` };
  const product = ldProducts(await res.text())[0];
  if (!product) return { status: "no_price", source: "md", detail: "no product data" };
  if (!sameSku(mpn, [product.mpn, product.model, product.sku, product.name])) {
    return { status: "sku_mismatch", source: "md", detail: product.mpn ?? product.model ?? product.name };
  }
  const offer = Array.isArray(product.offers) ? product.offers[0] : product.offers;
  if (offer?.availability && !/InStock/i.test(offer.availability)) return { status: "out_of_stock", source: "md" };
  const pricePaise = toPaise(offer?.price ?? offer?.lowPrice);
  return pricePaise ? { status: "ok", pricePaise, source: "md" } : { status: "no_price", source: "md" };
}

type ShopifyProduct = { title: string; description?: string | null; variants: { sku: string | null; price: number; available: boolean }[] };

async function fromShopify(url: string, mpn: string): Promise<LiveResult> {
  const u = new URL(url);
  u.search = "";
  u.hash = "";
  const res = await fetch(`${u.toString().replace(/\/$/, "")}.js`, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });
  const source = u.hostname.replace(/^www\./, "");
  if (!res.ok) return { status: "error", source, detail: `HTTP ${res.status}` };
  const product = (await res.json()) as ShopifyProduct;
  const variant = product.variants.find((v) => sameSku(mpn, [v.sku])) ?? (sameSku(mpn, [product.title, (product.description ?? "").replace(/<[^>]+>/g, " ")]) ? product.variants[0] : undefined);
  if (!variant) return { status: "sku_mismatch", source, detail: product.variants[0]?.sku ?? product.title };
  if (!variant.available) return { status: "out_of_stock", source };
  const pricePaise = variant.price > 0 ? variant.price : null;
  return pricePaise ? { status: "ok", pricePaise, source } : { status: "no_price", source };
}

function sourceFor(url: string) {
  const host = new URL(url).hostname;
  if (/mdcomputers\.in$/.test(host)) return fromMd;
  if (/vishalperipherals\.com$/.test(host) || /\/products\//.test(url)) return fromShopify;
  return null;
}

const BLOCKED = /HTTP (403|429|503)/;

export async function checkLivePrice(mpn: string, urls: (string | null)[], blocked = new Set<string>()): Promise<LiveResult> {
  let last: LiveResult = { status: "unsupported", source: null };
  for (const url of urls) {
    if (!url) continue;
    const fetcher = sourceFor(url);
    const host = new URL(url).hostname;
    if (!fetcher || blocked.has(host)) continue;
    let r: LiveResult;
    try {
      r = await fetcher(url, mpn);
    } catch (err) {
      r = { status: "error", source: host, detail: err instanceof Error ? err.message : String(err) };
    }
    if (r.status === "ok") return r;
    if (r.status === "error" && BLOCKED.test(r.detail ?? "")) blocked.add(host);
    if (last.status === "unsupported" || last.status === "error") last = r;
  }
  return last;
}

export type PriceRunResult = { checked: number; ok: number; changed: number; byStatus: Record<string, number> };

let running: Promise<PriceRunResult> | null = null;

export function refreshLivePrices(db: Db): Promise<PriceRunResult> {
  running ??= run(db).finally(() => {
    running = null;
  });
  return running;
}

async function run(db: Db): Promise<PriceRunResult> {
  const rows = await db
    .select({
      id: sheetProducts.id,
      mpn: sheetProducts.mpn,
      url: sheetProducts.url,
      backupUrl: sheetProducts.backupUrl,
      livePricePaise: sheetProducts.livePricePaise,
    })
    .from(sheetProducts)
    .where(
      and(
        eq(sheetProducts.active, true),
        isNull(sheetProducts.atlasPricePaise),
        isNotNull(sheetProducts.mpn),
        or(isNotNull(sheetProducts.url), isNotNull(sheetProducts.backupUrl)),
      ),
    );

  const result: PriceRunResult = { checked: 0, ok: 0, changed: 0, byStatus: {} };
  const blocked = new Set<string>();
  let next = 0;

  async function worker() {
    while (next < rows.length) {
      const row = rows[next++]!;
      const r = await checkLivePrice(row.mpn!, [row.url, row.backupUrl], blocked);
      result.checked++;
      result.byStatus[r.status] = (result.byStatus[r.status] ?? 0) + 1;
      if (r.status === "unsupported" || r.status === "error") continue;
      const pricePaise = r.status === "ok" ? r.pricePaise : null;
      if (r.status === "ok") result.ok++;
      if (pricePaise !== row.livePricePaise) result.changed++;
      await db
        .update(sheetProducts)
        .set({
          livePricePaise: pricePaise,
          liveSource: r.source,
          liveStatus: "detail" in r && r.detail ? `${r.status}: ${r.detail}`.slice(0, 200) : r.status,
          liveCheckedAt: new Date(),
        })
        .where(eq(sheetProducts.id, row.id));
      await new Promise((ok) => setTimeout(ok, 1_000));
    }
  }

  await Promise.all(Array.from({ length: 2 }, worker));
  console.log(`Live prices: ${result.checked} checked, ${result.ok} verified, ${result.changed} changed`, result.byStatus, blocked.size ? `blocked by ${[...blocked].join(", ")}` : "");
  return result;
}

export function startPriceSchedule(db: Db) {
  const minutes = Math.max(60, Number(process.env.PRICE_MINUTES ?? 360));
  setTimeout(() => void refreshLivePrices(db), 60_000);
  setInterval(() => void refreshLivePrices(db), minutes * 60_000);
  console.log(`Live price check every ${minutes} minutes`);
}
