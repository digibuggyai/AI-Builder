import { type Context, Hono } from "hono";
import { clientIp, failureCounter, rateLimit } from "../auth/limits";
import { burnPasswordCheck, hashPassword, passwordProblem, verifyPassword } from "../auth/password";
import {
  AuthNotReady,
  type StaffEnv,
  audit,
  clearFailures,
  findStaff,
  findStaffByEmail,
  isLocked,
  issueSession,
  issueTicket,
  newRecoveryCodes,
  readTicket,
  recordFailure,
  recoveryCodesLeft,
  requireSignedIn,
  staffView,
  startTotpSetup,
  tempPasswordExpired,
  updateStaff,
  useRecoveryCode,
  verifyTotp,
} from "../auth/session";
import type { StaffUser } from "../db";

export const authRoutes = new Hono<StaffEnv>();

const LOCKED = "Too many attempts. This account is locked for 15 minutes.";
const BAD_LOGIN = "Email or password is incorrect.";
const BAD_CODE = "That code is not right. Check the time on your phone and try again.";
const EXPIRED = "Your sign-in took too long. Please start again.";
const IP_BLOCKED = "Too many failed attempts from your network. Try again in 15 minutes.";

const FIFTEEN_MIN = 15 * 60 * 1000;
const ipFailures = failureCounter({ windowMs: FIFTEEN_MIN, max: 10 });
const loginLimit = rateLimit({ windowMs: FIFTEEN_MIN, max: 40 });
const codeLimit = rateLimit({ windowMs: FIFTEEN_MIN, max: 40 });
const accountLimit = rateLimit({ windowMs: FIFTEEN_MIN, max: 20 });

authRoutes.onError((err, c) => {
  if (err instanceof AuthNotReady) return c.json({ error: err.message }, 503);
  throw err;
});

authRoutes.use("/auth/*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  await next();
});

const ipGuard = async (c: Context, next: () => Promise<void>) => {
  if (ipFailures.blocked(clientIp(c))) return c.json({ error: IP_BLOCKED }, 429);
  await next();
};

async function body(c: Context) {
  const data = await c.req.json().catch(() => null);
  return (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
}

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

async function finish(c: Context, user: StaffUser, extra: Record<string, unknown> = {}) {
  if (user.mustChangePassword) return c.json({ step: "password", ticket: issueTicket(user, "password"), ...extra });
  const fresh = await clearFailures(user);
  return c.json({ step: "done", token: issueSession(fresh), user: staffView(fresh), ...extra });
}

authRoutes.post("/auth/login", loginLimit, ipGuard, async (c) => {
  const b = await body(c);
  const ip = clientIp(c);
  const email = text(b.email).trim().toLowerCase();
  const password = text(b.password);
  const user = email ? await findStaffByEmail(email) : null;
  if (!user) {
    await burnPasswordCheck(password);
    ipFailures.fail(ip);
    return c.json({ error: BAD_LOGIN }, 401);
  }
  if (isLocked(user)) return c.json({ error: LOCKED }, 429);
  if (!(await verifyPassword(password, user.passwordHash))) {
    ipFailures.fail(ip);
    const locked = await recordFailure(user);
    await audit(user.email, locked ? "Locked: too many wrong passwords" : "Failed sign-in", "wrong password", ip, null, "login");
    return c.json({ error: locked ? LOCKED : BAD_LOGIN }, locked ? 429 : 401);
  }
  if (tempPasswordExpired(user)) {
    await audit(user.email, "Failed sign-in", "temporary password expired", ip, null, "login");
    return c.json({ error: "Your temporary password has expired. Ask an admin for a new one." }, 401);
  }
  if (user.totpEnabled) return c.json({ step: "totp", ticket: issueTicket(user, "totp") });
  const setup = await startTotpSetup(user);
  return c.json({ step: "setup", ticket: issueTicket(user, "setup"), ...setup });
});

authRoutes.post("/auth/totp", codeLimit, ipGuard, async (c) => {
  const b = await body(c);
  const ip = clientIp(c);
  const found = await readTicket(b.ticket, ["totp", "setup"]);
  if (!found) return c.json({ error: EXPIRED }, 401);
  const { user, typ } = found;
  if (isLocked(user)) return c.json({ error: LOCKED }, 429);
  const code = text(b.code, 40).trim();
  const byApp = await verifyTotp(user, code);
  const byRecovery = !byApp && typ === "totp" && (await useRecoveryCode(user, code));
  if (!byApp && !byRecovery) {
    ipFailures.fail(ip);
    const locked = await recordFailure(user);
    await audit(user.email, locked ? "Locked: too many wrong codes" : "Failed 2FA code", "wrong code", ip, null, "login");
    return c.json({ error: locked ? LOCKED : BAD_CODE }, locked ? 429 : 401);
  }
  const extra: Record<string, unknown> = {};
  if (typ === "setup") {
    await updateStaff(user.id, { totpEnabled: true });
    extra.recoveryCodes = await newRecoveryCodes(user);
    await audit(user.email, "2FA turned on", "authenticator app", ip);
  }
  const fresh = (await findStaff(user.id))!;
  if (byRecovery) await audit(user.email, "Used a recovery code", `${recoveryCodesLeft(fresh)} left`, ip, null, "login");
  await audit(user.email, "Signed in", user.role, ip, null, "login");
  return finish(c, fresh, extra);
});

authRoutes.post("/auth/first-password", codeLimit, async (c) => {
  const b = await body(c);
  const found = await readTicket(b.ticket, ["password"]);
  if (!found) return c.json({ error: EXPIRED }, 401);
  const { user } = found;
  const next = text(b.password, 300);
  const problem = passwordProblem(next, user.email);
  if (problem) return c.json({ error: problem }, 400);
  if (await verifyPassword(next, user.passwordHash)) return c.json({ error: "Choose a password different from the temporary one." }, 400);
  const fresh = await updateStaff(user.id, {
    passwordHash: await hashPassword(next),
    mustChangePassword: false,
    passwordExpiresAt: null,
    tokenVersion: user.tokenVersion + 1,
  });
  await audit(user.email, "Password changed", "first sign-in", clientIp(c));
  return finish(c, fresh);
});

authRoutes.get("/auth/me", requireSignedIn, (c) => c.json({ user: staffView(c.get("staff")) }));

authRoutes.post("/auth/password", requireSignedIn, accountLimit, async (c) => {
  const user = c.get("staff");
  const b = await body(c);
  const current = text(b.current, 300);
  const next = text(b.password, 300);
  if (isLocked(user)) return c.json({ error: LOCKED }, 429);
  if (!(await verifyPassword(current, user.passwordHash))) {
    const locked = await recordFailure(user);
    return c.json({ error: locked ? LOCKED : "Your current password is not right." }, locked ? 429 : 400);
  }
  const problem = passwordProblem(next, user.email);
  if (problem) return c.json({ error: problem }, 400);
  if (current === next) return c.json({ error: "Choose a new password." }, 400);
  const fresh = await updateStaff(user.id, { passwordHash: await hashPassword(next), tokenVersion: user.tokenVersion + 1, failedLogins: 0 });
  await audit(user.email, "Password changed", "by the user", clientIp(c));
  return c.json({ token: issueSession(fresh), user: staffView(fresh) });
});

authRoutes.post("/auth/recovery-codes", requireSignedIn, accountLimit, async (c) => {
  const user = c.get("staff");
  const b = await body(c);
  if (isLocked(user)) return c.json({ error: LOCKED }, 429);
  if (!(await verifyPassword(text(b.password, 300), user.passwordHash))) {
    const locked = await recordFailure(user);
    return c.json({ error: locked ? LOCKED : "Your password is not right." }, locked ? 429 : 400);
  }
  const codes = await newRecoveryCodes(user);
  await audit(user.email, "New recovery codes", "old codes cancelled", clientIp(c));
  return c.json({ recoveryCodes: codes });
});

authRoutes.post("/auth/logout-all", requireSignedIn, async (c) => {
  const user = c.get("staff");
  await updateStaff(user.id, { tokenVersion: user.tokenVersion + 1 });
  await audit(user.email, "Signed out everywhere", "all sessions ended", clientIp(c), null, "login");
  return c.json({ ok: true });
});

authRoutes.post("/auth/logout", requireSignedIn, async (c) => {
  const user = c.get("staff");
  await audit(user.email, "Signed out", null, clientIp(c), null, "login");
  return c.json({ ok: true });
});
