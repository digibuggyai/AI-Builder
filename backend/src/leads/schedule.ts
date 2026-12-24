import { and, asc, eq, gte, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { db } from "../context";
import { appState, LEAD_SOURCES, QUOTE_STATUSES, quoteRequests, staffUsers } from "../db";
import { type EmailBlock, emailReady, sendEmail, teamInbox } from "./email";
import { leadTitle, SITE_URL, SOURCE_LABEL, waLink } from "./service";

const IST_MS = 5.5 * 60 * 60_000;
const OPEN_MIN = 11 * 60;
const CLOSE_MIN = 19 * 60;
const SUMMARY_MIN = 19 * 60 + 30;
const REMIND_AFTER_MS = 60 * 60_000;
const TICK_MS = 5 * 60_000;

function ist(now = Date.now()) {
  const d = new Date(now + IST_MS);
  return {
    weekday: d.getUTCDay(),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
    date: d.toISOString().slice(0, 10),
    dayStart: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - IST_MS),
  };
}

async function staffNames() {
  const rows = await db.select({ id: staffUsers.id, name: staffUsers.name, email: staffUsers.email }).from(staffUsers);
  return new Map(rows.map((r) => [r.id, r]));
}

const ago = (d: Date) => {
  const mins = Math.round((Date.now() - d.getTime()) / 60_000);
  return mins < 90 ? `${mins} min ago` : mins < 36 * 60 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} days ago`;
};

async function remind() {
  const now = ist();
  if (now.weekday === 0 || now.minutes < OPEN_MIN || now.minutes >= CLOSE_MIN) return;
  const overdue = await db
    .select()
    .from(quoteRequests)
    .where(
      and(
        eq(quoteRequests.status, "new"),
        isNotNull(quoteRequests.phone),
        isNull(quoteRequests.remindedAt),
        lt(quoteRequests.createdAt, new Date(Date.now() - REMIND_AFTER_MS)),
      ),
    )
    .orderBy(asc(quoteRequests.createdAt))
    .limit(50);
  if (overdue.length === 0) return;

  const staff = await staffNames();
  const owners = overdue.map((l) => (l.assignedTo ? staff.get(l.assignedTo) : undefined)).filter((s) => s != null);
  const blocks: EmailBlock[] = overdue.map((l) => ({
    heading: `${l.hot ? "HOT · " : ""}${l.name ?? "Customer"} · ${ago(l.createdAt)}`,
    rows: [
      ["Phone", l.phone],
      ["Wants", leadTitle(l)],
      ["From", SOURCE_LABEL[l.source]],
      ["Assigned to", l.assignedTo ? (staff.get(l.assignedTo)?.name ?? staff.get(l.assignedTo)?.email) : "Nobody"],
    ],
    link: { label: "WhatsApp them", href: waLink(l.phone!) },
  }));
  blocks.push({ lines: ["Mark them Contacted in the admin panel once you've reached them."], link: { label: "Open leads", href: `${SITE_URL}/admin` } });

  const sent = await sendEmail(
    [...teamInbox(), ...owners.map((o) => o.email)],
    `Reminder: ${overdue.length} lead${overdue.length === 1 ? " is" : "s are"} still waiting for a reply`,
    blocks,
  );
  if (sent) {
    await db
      .update(quoteRequests)
      .set({ remindedAt: new Date() })
      .where(inArray(quoteRequests.id, overdue.map((l) => l.id)));
  }
}

async function summary() {
  const now = ist();
  if (now.minutes < SUMMARY_MIN) return;
  const [state] = await db.select().from(appState).where(eq(appState.key, "daily-summary"));
  if (state?.value === now.date) return;

  const today = await db.select().from(quoteRequests).where(gte(quoteRequests.createdAt, now.dayStart));
  const open = await db
    .select({ status: quoteRequests.status, count: sql<number>`count(*)::int` })
    .from(quoteRequests)
    .where(isNotNull(quoteRequests.phone))
    .groupBy(quoteRequests.status);
  const waiting = await db
    .select()
    .from(quoteRequests)
    .where(and(eq(quoteRequests.status, "new"), isNotNull(quoteRequests.phone)))
    .orderBy(asc(quoteRequests.createdAt))
    .limit(30);
  const staff = await staffNames();

  const leads = today.filter((l) => l.phone);
  const taps = today.filter((l) => !l.phone);
  const bySource = LEAD_SOURCES.map((s) => [SOURCE_LABEL[s], leads.filter((l) => l.source === s).length] as const).filter(([, n]) => n > 0);
  const statusCount = Object.fromEntries(open.map((r) => [r.status, r.count]));

  const blocks: EmailBlock[] = [
    {
      heading: "Today",
      rows: [
        ["New leads", String(leads.length)],
        ["Hot", String(leads.filter((l) => l.hot).length)],
        ...bySource.map(([label, n]) => [`  ${label}`, String(n)] as [string, string]),
        ["WhatsApp taps", String(taps.filter((t) => t.source === "whatsapp").length)],
      ],
    },
    {
      heading: "All leads by status",
      rows: QUOTE_STATUSES.map((s) => [s[0]!.toUpperCase() + s.slice(1), String(statusCount[s] ?? 0)] as [string, string]),
    },
  ];
  if (waiting.length) {
    blocks.push({
      heading: `Still new (${waiting.length})`,
      lines: waiting.map(
        (l) =>
          `${l.hot ? "HOT · " : ""}${l.name ?? "Customer"} (${l.phone}) · ${leadTitle(l)} · ${ago(l.createdAt)} · ${
            l.assignedTo ? (staff.get(l.assignedTo)?.name ?? staff.get(l.assignedTo)?.email) : "unassigned"
          }`,
      ),
    });
  }
  blocks.push({ link: { label: "Open leads", href: `${SITE_URL}/admin` } });

  const sent = await sendEmail(teamInbox(), `Leads today: ${leads.length} new, ${waiting.length} waiting`, blocks);
  if (sent) {
    await db
      .insert(appState)
      .values({ key: "daily-summary", value: now.date })
      .onConflictDoUpdate({ target: appState.key, set: { value: now.date, updatedAt: new Date() } });
  }
}

async function tick() {
  try {
    await remind();
    await summary();
  } catch (err) {
    console.error("Lead jobs failed:", err instanceof Error ? err.message : err);
  }
}

export function startLeadSchedule() {
  if (!emailReady() || process.env.LEAD_JOBS === "off") {
    console.log("Lead reminders and summaries are off (RESEND_API_KEY or LEADS_EMAIL_TO missing)");
    return;
  }
  setTimeout(() => void tick(), 30_000);
  setInterval(() => void tick(), TICK_MS);
  console.log("Lead reminders and daily summary are on");
}
