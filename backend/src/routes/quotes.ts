import { QUOTE_BUDGETS, QUOTE_CONTACT, QUOTE_EXTRAS, QUOTE_TIMELINES, QUOTE_USES } from "@pcb/shared";
import { Hono } from "hono";
import { z } from "zod";
import { clientIp, requestCounter } from "../auth/limits";
import { createLead } from "../leads/service";

export const quoteRoutes = new Hono();

const allowed = requestCounter({ windowMs: 60 * 60_000, max: 5 });

export const indianMobile = z
  .string()
  .transform((v) => v.replace(/[\s()-]/g, "").replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, ""))
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a 10-digit Indian mobile number")
  .refine((v) => !/^(\d)\1{9}$/.test(v) && !["9876543210", "9123456789", "6789012345"].includes(v), "Enter your real mobile number")
  .transform((v) => `+91${v}`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

export const quoteBody = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: indianMobile,
  email: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => v || null)
    .refine((v) => v == null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Check the email address"),
  useCase: z.enum(QUOTE_USES),
  budget: z.enum(QUOTE_BUDGETS),
  extras: z.array(z.enum(QUOTE_EXTRAS)).max(QUOTE_EXTRAS.length).default([]),
  timeline: z.enum(QUOTE_TIMELINES).optional(),
  contactVia: z.enum(QUOTE_CONTACT).default("whatsapp"),
  message: optionalText(1500),
  company: z.string().optional(),
});

quoteRoutes.post("/quotes", async (c) => {
  const parsed = quoteBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Check the form and try again" }, 400);

  const { company, ...data } = parsed.data;
  if (company) return c.json({ ok: true }, 201);

  if (!allowed(clientIp(c))) return c.json({ error: "You've sent a few requests already. We'll be in touch, or message us on WhatsApp." }, 429);

  await createLead({ ...data, source: "form", extras: [...new Set(data.extras)], timeline: data.timeline ?? null });
  return c.json({ ok: true }, 201);
});
