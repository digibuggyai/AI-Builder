import { quoteUseLabel } from "@pcb/shared";
import { and, asc, desc, eq, gte, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "../context";
import { type LeadSource, type QuoteRequest, quoteRequests, staffUsers } from "../db";
import { type EmailBlock, sendEmail, teamInbox } from "./email";

export const SITE_URL = process.env.SITE_URL ?? "https://aipcbuilder.digibuggy.com";

export const SOURCE_LABEL: Record<LeadSource, string> = {
  form: "Get a quote form",
  quotation: "Quotation download",
  booking: "Book now",
  chat: "Chatbot",
  whatsapp: "WhatsApp chat",
  callback: "Call me back",
  consultation: "Paid consultation",
};

export type NewLead = Omit<typeof quoteRequests.$inferInsert, "id" | "hot" | "assignedTo" | "status" | "remindedAt" | "createdAt" | "updatedAt">;

const HOT_BUDGETS = new Set(["₹1.5 – 2.5 lakh", "₹2.5 – 4 lakh", "Above ₹4 lakh"]);
const HOT_RUPEES = 200_000;
const DEDUPE_MS = 30 * 60_000;

export function isHot(lead: Pick<NewLead, "source" | "budget" | "details">) {
  if (lead.source === "quotation" || lead.source === "booking" || lead.source === "callback" || lead.source === "consultation") return true;
  if (lead.budget && HOT_BUDGETS.has(lead.budget)) return true;
  const rupees = lead.details?.budgetRupees ?? lead.details?.totalRupees;
  return rupees != null && rupees >= HOT_RUPEES;
}

async function nextSalesperson() {
  const team = await db.select().from(staffUsers).where(eq(staffUsers.role, "sales")).orderBy(asc(staffUsers.id));
  if (team.length === 0) return null;
  const [last] = await db
    .select({ assignedTo: quoteRequests.assignedTo })
    .from(quoteRequests)
    .where(isNotNull(quoteRequests.assignedTo))
    .orderBy(desc(quoteRequests.createdAt))
    .limit(1);
  const i = team.findIndex((s) => s.id === last?.assignedTo);
  return team[(i + 1) % team.length]!;
}

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export function leadTitle(lead: Pick<QuoteRequest, "source" | "details" | "useCase">) {
  const d = lead.details;
  if (d?.buildName) return `${d.buildName}${d.totalRupees ? ` · ${rupees(d.totalRupees)}${d.priceIsLive === false ? " listed" : ""}` : ""}`;
  if (lead.useCase) return quoteUseLabel(lead.useCase);
  return SOURCE_LABEL[lead.source];
}

export function leadRows(lead: QuoteRequest, assignee: string | null): EmailBlock[] {
  const d = lead.details ?? {};
  return [
    {
      rows: [
        ["Name", lead.name],
        ["Phone", lead.phone],
        ["Email", lead.email],
        ["From", SOURCE_LABEL[lead.source]],
        ["Build", d.buildName],
        ["Price", d.totalRupees ? `${rupees(d.totalRupees)}${d.priceIsLive === false ? " (listed price)" : ""}` : null],
        ["Quotation", d.quotationId],
        ["Paid", d.paidRupees ? `${rupees(d.paidRupees)} by UPI, customer says` : null],
        ["UPI reference", d.utr ? `${d.utr} (check it in the bank before the call)` : null],
        ["Chat ref", d.ref],
        ["Use", lead.useCase ? quoteUseLabel(lead.useCase) : null],
        ["Budget", lead.budget ?? (d.budgetRupees ? rupees(d.budgetRupees) : null)],
        ["Needs", lead.extras.length ? lead.extras.join(", ") : null],
        ["When", lead.timeline],
        ["Prefers", lead.phone ? (lead.contactVia === "call" ? "A call" : "WhatsApp") : null],
        ["Assigned to", assignee ?? "Nobody yet"],
      ],
    },
    ...(d.items?.length ? [{ heading: "Parts", lines: d.items }] : []),
    ...(lead.message || d.summary ? [{ heading: "Their words", lines: [lead.message ?? d.summary!] }] : []),
    ...(lead.phone ? [{ link: { label: "Open WhatsApp chat", href: waLink(lead.phone) } }] : []),
    { link: { label: "Open leads in admin", href: `${SITE_URL}/admin` } },
  ];
}

async function alert(lead: QuoteRequest) {
  const assignee = lead.assignedTo ? (await db.select().from(staffUsers).where(eq(staffUsers.id, lead.assignedTo)))[0] : undefined;
  const earlier = lead.phone
    ? (await db.select({ id: quoteRequests.id }).from(quoteRequests).where(eq(quoteRequests.phone, lead.phone))).length - 1
    : 0;
  const who = lead.name ?? lead.phone ?? "Customer";
  const subject = `${lead.hot ? "[HOT] " : ""}${earlier > 0 ? `Returning customer (${earlier + 1} leads)` : "New lead"}: ${who} · ${leadTitle(lead)}`;
  await sendEmail([...teamInbox(), ...(assignee ? [assignee.email] : [])], subject, leadRows(lead, assignee ? (assignee.name ?? assignee.email) : null));
}

const buildKey = (d: NewLead["details"]) => d?.buildId ?? d?.link?.replace(/[?&]print=1/, "") ?? null;

export async function previousOwner(phone: string) {
  const [last] = await db
    .select({ assignedTo: quoteRequests.assignedTo })
    .from(quoteRequests)
    .where(and(eq(quoteRequests.phone, phone), isNotNull(quoteRequests.assignedTo)))
    .orderBy(desc(quoteRequests.createdAt))
    .limit(1);
  if (!last?.assignedTo) return null;
  const [owner] = await db.select().from(staffUsers).where(eq(staffUsers.id, last.assignedTo));
  return owner ?? null;
}

export async function paymentUsed(utr: string, phone: string) {
  const [row] = await db
    .select({ id: quoteRequests.id })
    .from(quoteRequests)
    .where(and(eq(quoteRequests.source, "consultation"), sql`${quoteRequests.details}->>'utr' = ${utr}`, ne(quoteRequests.phone, phone)))
    .limit(1);
  return Boolean(row);
}

export async function createLead(input: NewLead) {
  if (input.phone) {
    const recent = await db
      .select()
      .from(quoteRequests)
      .where(and(eq(quoteRequests.phone, input.phone), eq(quoteRequests.source, input.source ?? "form"), gte(quoteRequests.createdAt, new Date(Date.now() - DEDUPE_MS))))
      .orderBy(desc(quoteRequests.createdAt))
      .limit(20);
    const key = buildKey(input.details);
    const same = recent.find((r) => buildKey(r.details) === key);
    if (same) {
      const [row] = await db
        .update(quoteRequests)
        .set({
          name: input.name ?? same.name,
          email: input.email ?? same.email,
          message: input.message ?? same.message,
          details: { ...same.details, ...input.details },
          updatedAt: new Date(),
        })
        .where(eq(quoteRequests.id, same.id))
        .returning();
      return row!;
    }
  }

  const assignee = input.phone ? ((await previousOwner(input.phone)) ?? (await nextSalesperson())) : null;
  const [row] = await db
    .insert(quoteRequests)
    .values({ ...input, hot: isHot(input), assignedTo: assignee?.id ?? null })
    .returning();
  if (row!.phone) void alert(row!).catch((err) => console.error("Lead alert failed:", err));
  return row!;
}
