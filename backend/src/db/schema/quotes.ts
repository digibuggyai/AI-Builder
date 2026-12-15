import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const QUOTE_STATUSES = ["new", "contacted", "quoted", "closed"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const quoteRequests = pgTable(
  "quote_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    useCase: text("use_case").notNull(),
    budget: text("budget").notNull(),
    extras: text("extras").array().notNull().default([]),
    timeline: text("timeline"),
    contactVia: text("contact_via").notNull().default("whatsapp"),
    message: text("message"),
    status: text("status").$type<QuoteStatus>().notNull().default("new"),
    adminNotes: text("admin_notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("quote_requests_status_idx").on(t.status, t.createdAt)],
);
