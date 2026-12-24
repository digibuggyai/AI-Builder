import { and, asc, desc, eq, ilike, isNotNull, isNull, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { type StaffEnv, requireSignedIn } from "../auth/session";
import { db } from "../context";
import { QUOTE_STATUSES, quoteRequests, sheetProducts, staffUsers, syncRuns } from "../db";
import { autoPricePaise, finalPricePaise } from "../catalog";
import { syncSheet } from "../sheet/sync";

export const adminRoutes = new Hono<StaffEnv>();

adminRoutes.use("/admin/*", requireSignedIn);
adminRoutes.use("/admin/*", async (c, next) => {
  if (c.get("staff").role !== "admin" && !c.req.path.startsWith("/admin/quotes")) return c.json({ error: "You do not have access to this." }, 403);
  await next();
});

const effective = finalPricePaise;

adminRoutes.get("/admin/summary", async (c) => {
  const rows = await db
    .select({
      category: sheetProducts.category,
      total: sql<number>`count(*)::int`,
      inStock: sql<number>`count(*) filter (where ${sheetProducts.inStock})::int`,
      missingPrice: sql<number>`count(*) filter (where ${effective} is null)::int`,
      overridden: sql<number>`count(*) filter (where ${sheetProducts.overridePricePaise} is not null)::int`,
    })
    .from(sheetProducts)
    .where(eq(sheetProducts.active, true))
    .groupBy(sheetProducts.category);
  const [lastRun] = await db.select().from(syncRuns).orderBy(desc(syncRuns.startedAt)).limit(1);
  const [lastOk] = await db.select().from(syncRuns).where(eq(syncRuns.ok, true)).orderBy(desc(syncRuns.startedAt)).limit(1);
  return c.json({ categories: rows, lastRun: lastRun ?? null, lastSuccess: lastOk ?? null });
});

const listQuery = z.object({
  category: z.string().min(1).max(20),
  filter: z.enum(["all", "missing", "override", "prebook"]).default("all"),
  q: z.string().max(100).optional(),
});

adminRoutes.get("/admin/products", async (c) => {
  const parsed = listQuery.safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: "Bad query" }, 400);
  const { category, filter, q } = parsed.data;

  const conditions = [eq(sheetProducts.active, true), eq(sheetProducts.category, category)];
  if (filter === "missing") conditions.push(sql`${effective} is null`);
  if (filter === "override") conditions.push(isNotNull(sheetProducts.overridePricePaise));
  if (filter === "prebook") conditions.push(eq(sheetProducts.inStock, false));
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    conditions.push(or(ilike(sheetProducts.name, like), ilike(sheetProducts.skuId, like))!);
  }

  const rows = await db
    .select({
      id: sheetProducts.id,
      name: sheetProducts.name,
      group: sheetProducts.group,
      skuId: sheetProducts.skuId,
      url: sheetProducts.url,
      sheetPricePaise: sheetProducts.sheetPricePaise,
      autoPricePaise,
      overridePricePaise: sheetProducts.overridePricePaise,
      inStock: sheetProducts.inStock,
      sheetUpdatedAt: sheetProducts.sheetUpdatedAt,
      sheetNotes: sheetProducts.sheetNotes,
    })
    .from(sheetProducts)
    .where(and(...conditions))
    .orderBy(asc(sql`${effective} is not null`), asc(sheetProducts.group), asc(sheetProducts.name))
    .limit(3000);
  return c.json({ products: rows });
});

const priceBody = z.object({
  priceRupees: z.number().int().positive().max(10_000_000).nullable(),
});

adminRoutes.patch("/admin/products/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Bad id" }, 400);
  const parsed = priceBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Price must be a whole number of rupees, or empty to clear" }, 400);

  const [row] = await db
    .update(sheetProducts)
    .set({
      overridePricePaise: parsed.data.priceRupees == null ? null : parsed.data.priceRupees * 100,
      updatedAt: new Date(),
    })
    .where(eq(sheetProducts.id, id))
    .returning({ id: sheetProducts.id, overridePricePaise: sheetProducts.overridePricePaise });
  if (!row) return c.json({ error: "Not found" }, 404);
  return c.json(row);
});

adminRoutes.post("/admin/sync", async (c) => {
  const result = await syncSheet(db, "admin");
  return c.json(result, result.ok ? 200 : 502);
});

const quoteList = z.object({
  status: z.enum([...QUOTE_STATUSES, "all"]).default("new"),
  view: z.enum(["leads", "taps"]).default("leads"),
  mine: z.enum(["1"]).optional(),
  hot: z.enum(["1"]).optional(),
});

adminRoutes.get("/admin/quotes", async (c) => {
  const parsed = quoteList.safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: "Unknown filter" }, 400);
  const { status, view, mine, hot } = parsed.data;
  const me = c.get("staff");

  const contactable = view === "leads" ? isNotNull(quoteRequests.phone) : isNull(quoteRequests.phone);
  const filters = and(
    contactable,
    view === "leads" && status !== "all" ? eq(quoteRequests.status, status) : undefined,
    mine ? eq(quoteRequests.assignedTo, me.id) : undefined,
    hot ? eq(quoteRequests.hot, true) : undefined,
  );

  const [quotes, counts, taps, team] = await Promise.all([
    db.select().from(quoteRequests).where(filters).orderBy(desc(quoteRequests.createdAt)).limit(500),
    db
      .select({ status: quoteRequests.status, count: sql<number>`count(*)::int` })
      .from(quoteRequests)
      .where(and(isNotNull(quoteRequests.phone), mine ? eq(quoteRequests.assignedTo, me.id) : undefined, hot ? eq(quoteRequests.hot, true) : undefined))
      .groupBy(quoteRequests.status),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(quoteRequests)
      .where(isNull(quoteRequests.phone)),
    db.select({ id: staffUsers.id, name: staffUsers.name, email: staffUsers.email, role: staffUsers.role }).from(staffUsers).orderBy(asc(staffUsers.id)),
  ]);
  return c.json({ quotes, counts: Object.fromEntries(counts.map((r) => [r.status, r.count])), taps: taps[0]?.count ?? 0, team, me: me.id });
});

const quoteUpdate = z
  .object({
    status: z.enum(QUOTE_STATUSES).optional(),
    adminNotes: z.string().max(2000).nullable().optional(),
    assignedTo: z.number().int().positive().nullable().optional(),
    hot: z.boolean().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to update");

adminRoutes.patch("/admin/quotes/:id", async (c) => {
  const id = z.uuid().safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "Bad id" }, 400);
  const parsed = quoteUpdate.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Bad request" }, 400);

  const { status, adminNotes, assignedTo, hot } = parsed.data;
  if (assignedTo != null && !(await db.select({ id: staffUsers.id }).from(staffUsers).where(eq(staffUsers.id, assignedTo)))[0]) {
    return c.json({ error: "That team member doesn't exist" }, 400);
  }
  const [row] = await db
    .update(quoteRequests)
    .set({
      ...(status && { status }),
      ...(adminNotes !== undefined && { adminNotes: adminNotes?.trim() || null }),
      ...(assignedTo !== undefined && { assignedTo }),
      ...(hot !== undefined && { hot }),
      updatedAt: new Date(),
    })
    .where(eq(quoteRequests.id, id.data))
    .returning();
  if (!row) return c.json({ error: "Not found" }, 404);
  return c.json(row);
});
