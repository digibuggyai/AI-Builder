import { Hono } from "hono";
import { z } from "zod";
import { createLead } from "../leads/service";
import { indianMobile } from "./quotes";

export const leadRoutes = new Hono();

function limiter(requests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (ip: string) => {
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= requests) return false;
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) hits.clear();
    return true;
  };
}

const leadLimit = limiter(40, 60 * 60_000);
const tapLimit = limiter(60, 60 * 60_000);
const ipOf = (h: string | undefined) => h?.split(",")[0]?.trim() ?? "local";

const short = (max: number) => z.string().trim().max(max);

const details = z
  .object({
    buildName: short(120).optional(),
    buildId: short(60).optional(),
    quotationId: short(40).optional(),
    totalRupees: z.number().int().nonnegative().max(10_000_000).optional(),
    priceIsLive: z.boolean().optional(),
    items: z.array(short(160)).max(14).optional(),
    page: short(200).optional(),
    link: short(1500).optional(),
  })
  .strict();

const leadBody = z
  .object({
    source: z.enum(["quotation", "booking", "callback", "chat"]),
    name: z.string().trim().min(2, "Enter your name").max(80).optional(),
    phone: indianMobile,
    email: z.string().trim().toLowerCase().email("Enter a valid email").max(120).optional(),
    note: short(500).optional(),
    details,
    company: z.string().optional(),
  })
  .refine((d) => d.source !== "quotation" || d.email, { message: "Enter your email", path: ["email"] });

leadRoutes.post("/leads", async (c) => {
  const parsed = leadBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Check your details and try again" }, 400);
  const { company, note, ...data } = parsed.data;
  if (company) return c.json({ ok: true }, 201);
  if (!leadLimit(ipOf(c.req.header("x-forwarded-for")))) return c.json({ ok: true }, 202);

  await createLead({ ...data, message: note || undefined, contactVia: data.source === "callback" ? "call" : "whatsapp" });
  return c.json({ ok: true }, 201);
});

const TAP_REF = /^DB-[2-9A-HJKMNP-Z]{5}$/;

const tapBody = z.object({
  page: short(200),
  text: z.string().max(4000).optional(),
  label: short(120).optional(),
  ref: z.string().regex(TAP_REF).optional().catch(undefined),
  phone: indianMobile.optional().catch(undefined),
  email: z.string().trim().toLowerCase().email().max(120).optional().catch(undefined),
});

leadRoutes.post("/leads/tap", async (c) => {
  const raw = await c.req.text().catch(() => "");
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {
    return c.body(null, 204);
  }
  const parsed = tapBody.safeParse(json);
  if (!parsed.success || !tapLimit(ipOf(c.req.header("x-forwarded-for")))) return c.body(null, 204);

  const { page, text, label, ref, phone, email } = parsed.data;
  const build = text?.match(/(?:for the|in the|book the|about the) (.{3,80}?) build/i)?.[1];
  await createLead({
    source: "whatsapp",
    details: { page, text: text?.slice(0, 1500), buildName: label ?? build, ref, contact: phone ? { phone, email } : undefined },
  });
  return c.body(null, 204);
});
