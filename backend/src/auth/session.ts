import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import QRCode from "qrcode";
import { db } from "../context";
import { type AuditCategory, type StaffRole, type StaffUser, staffAudit, staffUsers } from "../db";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const TICKET_TTL_MS = 10 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const TOTP_STEP_S = 30;
const ISSUER = "Digibuggy Admin";

export class AuthNotReady extends Error {}

let keys: { sign: Buffer; seal: Buffer } | null = null;

function secretKeys() {
  if (keys) return keys;
  const secret = process.env.AUTH_SECRET ?? "";
  if (secret.length < 32) throw new AuthNotReady("Staff sign-in is not set up yet. Add AUTH_SECRET to the backend settings.");
  keys = {
    sign: createHash("sha256").update(`sign:${secret}`).digest(),
    seal: createHash("sha256").update(`totp-key:${secret}`).digest(),
  };
  return keys;
}

export const authReady = () => {
  try {
    secretKeys();
    return true;
  } catch {
    return false;
  }
};

type Claims = { typ: "session" | TicketType; sub: number; ver: number; exp: number };
export type TicketType = "totp" | "setup" | "password";

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (data: string) => createHmac("sha256", secretKeys().sign).update(data).digest("base64url");

function signClaims(claims: Claims) {
  const body = b64(JSON.stringify(claims));
  return `${body}.${sign(body)}`;
}

function readClaims(token: string | undefined): Claims | null {
  const [body, sig] = (token ?? "").split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const claims = JSON.parse(Buffer.from(body, "base64url").toString()) as Claims;
    return claims.exp > Date.now() ? claims : null;
  } catch {
    return null;
  }
}

export const issueSession = (user: StaffUser) =>
  signClaims({ typ: "session", sub: user.id, ver: user.tokenVersion, exp: Date.now() + SESSION_TTL_MS });

export const issueTicket = (user: StaffUser, typ: TicketType) =>
  signClaims({ typ, sub: user.id, ver: user.tokenVersion, exp: Date.now() + TICKET_TTL_MS });

export async function findStaff(id: number) {
  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.id, id)).limit(1);
  return user ?? null;
}

export async function findStaffByEmail(email: string) {
  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.email, email)).limit(1);
  return user ?? null;
}

export async function updateStaff(id: number, patch: Partial<typeof staffUsers.$inferInsert>) {
  const [user] = await db.update(staffUsers).set(patch).where(eq(staffUsers.id, id)).returning();
  return user!;
}

export async function readTicket(ticket: unknown, types: TicketType[]) {
  const claims = readClaims(typeof ticket === "string" ? ticket : undefined);
  if (!claims || claims.typ === "session" || !types.includes(claims.typ)) return null;
  const user = await findStaff(claims.sub);
  if (!user || user.tokenVersion !== claims.ver) return null;
  return { user, typ: claims.typ };
}

export type StaffEnv = { Variables: { staff: StaffUser } };

export const requireRole =
  (...roles: StaffRole[]): MiddlewareHandler<StaffEnv> =>
  async (c, next) => {
    if (!authReady()) return c.json({ error: "Staff sign-in is not set up yet. Add AUTH_SECRET to the backend settings." }, 503);
    const claims = readClaims(c.req.header("Authorization")?.replace(/^Bearer\s+/i, ""));
    const user = claims?.typ === "session" ? await findStaff(claims.sub) : null;
    if (!user || user.tokenVersion !== claims!.ver) return c.json({ error: "Please sign in." }, 401);
    if (!roles.includes(user.role)) return c.json({ error: "You do not have access to this." }, 403);
    c.set("staff", user);
    c.header("Cache-Control", "no-store");
    await next();
  };

export const requireAdmin = requireRole("admin");
export const requireSignedIn = requireRole("admin", "sales");

export const isLocked = (user: StaffUser) => Boolean(user.lockedUntil && user.lockedUntil.getTime() > Date.now());

export const tempPasswordExpired = (user: StaffUser) =>
  Boolean(user.mustChangePassword && user.passwordExpiresAt && user.passwordExpiresAt.getTime() < Date.now());

export async function recordFailure(user: StaffUser) {
  const [row] = await db
    .update(staffUsers)
    .set({ failedLogins: sql`${staffUsers.failedLogins} + 1` })
    .where(eq(staffUsers.id, user.id))
    .returning({ failed: staffUsers.failedLogins });
  if ((row?.failed ?? 0) >= MAX_FAILED_ATTEMPTS) {
    await updateStaff(user.id, { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) });
    return true;
  }
  return false;
}

export const clearFailures = (user: StaffUser) => updateStaff(user.id, { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() });

export async function audit(email: string, event: string, detail: string | null, ip: string | null, by: string | null = null, category: AuditCategory = "account") {
  await db.insert(staffAudit).values({ email, event, category, detail: detail?.slice(0, 1000) ?? null, ip, by });
}

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32(buf: Buffer) {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

function fromBase32(s: string) {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of s.replace(/=+$/, "")) {
    value = (value << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function sealSecret(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKeys().seal, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${ct.toString("base64url")}`;
}

function openSecret(sealed: string | null) {
  const [v, iv, tag, ct] = (sealed ?? "").split(".");
  if (v !== "v1" || !iv || !tag || !ct) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", secretKeys().seal, Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

function hotp(key: Buffer, counter: number) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac("sha1", key).update(msg).digest();
  const o = h[h.length - 1]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export async function startTotpSetup(user: StaffUser) {
  const plain = base32(randomBytes(20));
  await updateStaff(user.id, { totpSecret: sealSecret(plain), totpEnabled: false, totpLastStep: null });
  const label = encodeURIComponent(`${ISSUER}:${user.email}`);
  const url = `otpauth://totp/${label}?secret=${plain}&issuer=${encodeURIComponent(ISSUER)}&algorithm=SHA1&digits=6&period=${TOTP_STEP_S}`;
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 240, errorCorrectionLevel: "M" });
  return { secret: plain.match(/.{1,4}/g)!.join(" "), qr };
}

export async function verifyTotp(user: StaffUser, code: string) {
  const digits = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(digits)) return false;
  const plain = openSecret(user.totpSecret);
  if (!plain) return false;
  const key = fromBase32(plain);
  const now = Math.floor(Date.now() / 1000 / TOTP_STEP_S);
  const last = user.totpLastStep ?? -1;
  for (const step of [now - 1, now, now + 1]) {
    if (step > last && timingSafeEqual(Buffer.from(hotp(key, step)), Buffer.from(digits))) {
      const claimed = await db
        .update(staffUsers)
        .set({ totpLastStep: step })
        .where(and(eq(staffUsers.id, user.id), or(isNull(staffUsers.totpLastStep), lt(staffUsers.totpLastStep, step))))
        .returning({ id: staffUsers.id });
      return claimed.length > 0;
    }
  }
  return false;
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const cleanCode = (code: string) => code.replace(/[^A-Z0-9]/gi, "").toUpperCase();
const codeHash = (code: string) => createHmac("sha256", secretKeys().sign).update(`recovery:${cleanCode(code)}`).digest("hex");

export async function newRecoveryCodes(user: StaffUser) {
  const codes = Array.from({ length: 10 }, () => {
    const raw = Array.from({ length: 10 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
  await updateStaff(user.id, { recoveryCodes: codes.map(codeHash) });
  return codes;
}

export async function useRecoveryCode(user: StaffUser, code: string) {
  const clean = cleanCode(code);
  if (clean.length !== 10) return false;
  const hash = codeHash(clean);
  const used = await db
    .update(staffUsers)
    .set({ recoveryCodes: sql`array_remove(${staffUsers.recoveryCodes}, ${hash})` })
    .where(and(eq(staffUsers.id, user.id), sql`${hash} = any(${staffUsers.recoveryCodes})`))
    .returning({ id: staffUsers.id });
  return used.length > 0;
}

export const recoveryCodesLeft = (user: StaffUser) => user.recoveryCodes?.length ?? 0;

export const staffView = (u: StaffUser) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  totpEnabled: u.totpEnabled,
  recoveryCodesLeft: recoveryCodesLeft(u),
});
