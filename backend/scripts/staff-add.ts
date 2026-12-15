import { eq } from "drizzle-orm";
import { TEMP_PASSWORD_TTL_MS, generateTempPassword, hashPassword } from "../src/auth/password";
import { db } from "../src/context";
import { STAFF_ROLES, type StaffRole, staffAudit, staffUsers } from "../src/db";

const email = process.argv[2]?.trim().toLowerCase() ?? "";
const role = (process.argv[3] ?? "admin") as StaffRole;

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !STAFF_ROLES.includes(role)) {
  console.log("Usage: pnpm --filter backend staff:add you@example.com [admin|sales]");
  process.exit(1);
}

const password = generateTempPassword();
const security = {
  passwordHash: await hashPassword(password),
  mustChangePassword: true,
  passwordExpiresAt: new Date(Date.now() + TEMP_PASSWORD_TTL_MS),
  totpSecret: null,
  totpEnabled: false,
  totpLastStep: null,
  recoveryCodes: null,
  failedLogins: 0,
  lockedUntil: null,
};

const [existing] = await db.select().from(staffUsers).where(eq(staffUsers.email, email)).limit(1);
if (existing) {
  await db
    .update(staffUsers)
    .set({ ...security, role, tokenVersion: existing.tokenVersion + 1 })
    .where(eq(staffUsers.id, existing.id));
  await db.insert(staffAudit).values({ email, event: "Reset from the command line", detail: `${role}; new password and 2FA`, by: "script" });
} else {
  await db.insert(staffUsers).values({ email, role, ...security });
  await db.insert(staffAudit).values({ email, event: "Account created", detail: role, by: "script" });
}

console.log(`\n${existing ? "Reset" : "Created"} ${role} account: ${email}`);
console.log(`Temporary password: ${password}`);
console.log("It expires in 72 hours. Sign in at /admin, then scan the QR code and choose your own password.\n");
process.exit(0);
