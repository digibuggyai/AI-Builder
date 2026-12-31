import { boolean, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const QUOTE_STATUSES = ["new", "contacted", "quoted", "closed"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const LEAD_SOURCES = ["form", "quotation", "booking", "chat", "whatsapp", "callback", "consultation"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export type LeadDetails = {
  buildName?: string;
  buildId?: string;
  quotationId?: string;
  totalRupees?: number;
  priceIsLive?: boolean;
  items?: string[];
  page?: string;
  link?: string;
  text?: string;
  budgetRupees?: number;
  summary?: string;
  ref?: string;
  utr?: string;
  paidRupees?: number;
  contact?: { phone: string; email?: string };
};

export const quoteRequests = pgTable(
  "quote_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: text("source").$type<LeadSource>().notNull().default("form"),
    name: text("name"),
    phone: text("phone"),
    email: text("email"),
    useCase: text("use_case"),
    budget: text("budget"),
    extras: text("extras").array().notNull().default([]),
    timeline: text("timeline"),
    contactVia: text("contact_via").notNull().default("whatsapp"),
    message: text("message"),
    details: jsonb("details").$type<LeadDetails>(),
    hot: boolean("hot").notNull().default(false),
    assignedTo: integer("assigned_to"),
    status: text("status").$type<QuoteStatus>().notNull().default("new"),
    adminNotes: text("admin_notes"),
    remindedAt: timestamp("reminded_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("quote_requests_status_idx").on(t.status, t.createdAt), index("quote_requests_phone_idx").on(t.phone, t.createdAt)],
);

export type QuoteRequest = typeof quoteRequests.$inferSelect;

export const appState = pgTable("app_state", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
