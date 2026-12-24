import { bigint, boolean, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const STAFF_ROLES = ["admin", "sales"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const staffUsers = pgTable("staff_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  role: text("role").$type<StaffRole>().notNull(),
  passwordHash: text("password_hash").notNull(),
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  passwordExpiresAt: timestamp("password_expires_at"),
  totpSecret: text("totp_secret"),
  totpEnabled: boolean("totp_enabled").notNull().default(false),
  totpLastStep: bigint("totp_last_step", { mode: "number" }),
  recoveryCodes: text("recovery_codes").array(),
  failedLogins: integer("failed_logins").notNull().default(0),
  lockedUntil: timestamp("locked_until"),
  tokenVersion: integer("token_version").notNull().default(0),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type StaffUser = typeof staffUsers.$inferSelect;

export const AUDIT_CATEGORIES = ["login", "delete", "lead", "price", "account"] as const;
export type AuditCategory = (typeof AUDIT_CATEGORIES)[number];

export const staffAudit = pgTable(
  "staff_audit",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    event: text("event").notNull(),
    category: text("category").$type<AuditCategory>().notNull().default("account"),
    detail: text("detail"),
    by: text("by"),
    ip: text("ip"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("staff_audit_created_idx").on(t.createdAt), index("staff_audit_category_idx").on(t.category, t.createdAt)],
);
