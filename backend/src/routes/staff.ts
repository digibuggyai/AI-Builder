import { and, asc, count, desc, eq, lt } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { clientIp, rateLimit } from "../auth/limits";
import { TEMP_PASSWORD_TTL_MS, generateTempPassword, hashPassword } from "../auth/password";
import { type StaffEnv, audit, findStaff, findStaffByEmail, requireAdmin, updateStaff } from "../auth/session";
import { sendLoginDetails } from "../auth/welcome";
import { db } from "../context";
import { AUDIT_CATEGORIES, STAFF_ROLES, type StaffUser, staffAudit, staffUsers } from "../db";

export const staffRoutes = new Hono<StaffEnv>();

const listView = (u: StaffUser) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  totpEnabled: u.totpEnabled,
  mustChangePassword: u.mustChangePassword,
  passwordExpiresAt: u.passwordExpiresAt,
  lockedUntil: u.lockedUntil && u.lockedUntil.getTime() > Date.now() ? u.lockedUntil : null,
  lastLoginAt: u.lastLoginAt,
  createdAt: u.createdAt,
});

const inviteLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  key: (c) => `invite:${clientIp(c)}`,
  message: "Too many new passwords in the last hour. Try again later.",
});

const newStaff = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(200)
    .regex(/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/, "Enter a valid email."),
  name: z
    .string()
    .trim()
    .max(120)
    .transform((s) => s.replace(/[\r\n<>]/g, "") || null)
    .nullish(),
  role: z.enum(STAFF_ROLES, { message: "Choose a role: admin or sales." }),
  notify: z.boolean().default(true),
});

const idParam = (raw: string) => {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
};

staffRoutes.get("/admin/staff", requireAdmin, async (c) => {
  const rows = await db.select().from(staffUsers).orderBy(asc(staffUsers.createdAt));
  return c.json({ staff: rows.map(listView) });
});

staffRoutes.post("/admin/staff", requireAdmin, inviteLimit, async (c) => {
  const me = c.get("staff");
  const parsed = newStaff.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Check the form." }, 400);
  const { email, name, role, notify } = parsed.data;
  if (await findStaffByEmail(email)) return c.json({ error: "That email already has an account." }, 409);
  const password = generateTempPassword();
  const expiresAt = new Date(Date.now() + TEMP_PASSWORD_TTL_MS);
  const [user] = await db
    .insert(staffUsers)
    .values({
      email,
      name: name ?? null,
      role,
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
      passwordExpiresAt: expiresAt,
    })
    .returning();
  const emailed = notify ? await sendLoginDetails({ kind: "new", email, name: name ?? null, role, password, expiresAt, by: me.name ?? me.email }) : false;
  await audit(email, "Account created", `${role}; ${emailed ? "login details emailed" : "login details not emailed"}`, clientIp(c), me.email);
  return c.json({ user: listView(user!), password, emailed }, 201);
});

const roleChange = z.object({ role: z.enum(STAFF_ROLES, { message: "Choose a role: admin or sales." }) });

staffRoutes.patch("/admin/staff/:id", requireAdmin, async (c) => {
  const me = c.get("staff");
  const id = idParam(c.req.param("id"));
  if (id === me.id) return c.json({ error: "You can't change your own access. Ask another admin." }, 400);
  const parsed = roleChange.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Choose a role." }, 400);
  const user = id ? await findStaff(id) : null;
  if (!user) return c.json({ error: "Account not found." }, 404);
  const { role } = parsed.data;
  if (role === user.role) return c.json({ user: listView(user) });
  const fresh = await updateStaff(user.id, { role, tokenVersion: user.tokenVersion + 1 });
  await audit(user.email, "Access changed", `${user.role} to ${role}; signed out everywhere`, clientIp(c), me.email);
  return c.json({ user: listView(fresh) });
});

staffRoutes.post("/admin/staff/:id/new-password", requireAdmin, inviteLimit, async (c) => {
  const me = c.get("staff");
  const id = idParam(c.req.param("id"));
  if (id === me.id) return c.json({ error: "Change your own password from the Account tab." }, 400);
  const user = id ? await findStaff(id) : null;
  if (!user) return c.json({ error: "Account not found." }, 404);
  const password = generateTempPassword();
  const expiresAt = new Date(Date.now() + TEMP_PASSWORD_TTL_MS);
  await updateStaff(user.id, {
    passwordHash: await hashPassword(password),
    mustChangePassword: true,
    passwordExpiresAt: expiresAt,
    failedLogins: 0,
    lockedUntil: null,
    tokenVersion: user.tokenVersion + 1,
  });
  const emailed = await sendLoginDetails({ kind: "reset", email: user.email, name: user.name, role: user.role, password, expiresAt, by: me.name ?? me.email });
  await audit(user.email, "New temporary password", `signed out everywhere; ${emailed ? "emailed" : "not emailed"}`, clientIp(c), me.email);
  return c.json({ password, emailed });
});

staffRoutes.post("/admin/staff/:id/reset-2fa", requireAdmin, async (c) => {
  const me = c.get("staff");
  const id = idParam(c.req.param("id"));
  if (id === me.id) return c.json({ error: "You can't reset your own 2FA. Ask another admin." }, 400);
  const user = id ? await findStaff(id) : null;
  if (!user) return c.json({ error: "Account not found." }, 404);
  await updateStaff(user.id, {
    totpSecret: null,
    totpEnabled: false,
    totpLastStep: null,
    recoveryCodes: null,
    failedLogins: 0,
    lockedUntil: null,
    tokenVersion: user.tokenVersion + 1,
  });
  await audit(user.email, "2FA reset and unlocked", "must set up 2FA again; signed out everywhere", clientIp(c), me.email);
  return c.json({ ok: true });
});

staffRoutes.delete("/admin/staff/:id", requireAdmin, async (c) => {
  const me = c.get("staff");
  const id = idParam(c.req.param("id"));
  if (id === me.id) return c.json({ error: "You can't remove your own account." }, 400);
  const user = id ? await findStaff(id) : null;
  if (!user) return c.json({ error: "Account not found." }, 404);
  if (user.role === "admin") {
    const [admins] = await db.select({ n: count() }).from(staffUsers).where(eq(staffUsers.role, "admin"));
    if ((admins?.n ?? 0) <= 1) return c.json({ error: "You can't remove the last admin." }, 400);
  }
  await db.delete(staffUsers).where(eq(staffUsers.id, user.id));
  await audit(user.email, "Account removed", user.role, clientIp(c), me.email, "delete");
  return c.json({ ok: true });
});

const PAGE = 100;

const activityQuery = z.object({
  category: z.enum([...AUDIT_CATEGORIES, "all"]).default("all"),
  before: z.coerce.number().int().positive().optional(),
});

staffRoutes.get("/admin/activity", requireAdmin, async (c) => {
  const parsed = activityQuery.safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: "Unknown filter" }, 400);
  const { category, before } = parsed.data;
  const where = and(category === "all" ? undefined : eq(staffAudit.category, category), before ? lt(staffAudit.id, before) : undefined);
  const [rows, counts] = await Promise.all([
    db.select().from(staffAudit).where(where).orderBy(desc(staffAudit.id)).limit(PAGE + 1),
    db.select({ category: staffAudit.category, n: count() }).from(staffAudit).groupBy(staffAudit.category),
  ]);
  return c.json({
    activity: rows.slice(0, PAGE),
    more: rows.length > PAGE,
    counts: Object.fromEntries(counts.map((r) => [r.category, r.n])),
  });
});
