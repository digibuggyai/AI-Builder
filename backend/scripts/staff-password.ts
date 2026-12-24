import { eq } from "drizzle-orm";
import { TEMP_PASSWORD_TTL_MS, hashPassword } from "../src/auth/password";
import { db } from "../src/context";
import { staffAudit, staffUsers } from "../src/db";

const email = process.argv[2]?.trim().toLowerCase() ?? "";
const password = process.argv[3] ?? "";

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
  console.log("Usage: pnpm --filter backend staff:password you@example.com <temporary password, 8+ characters>");
  process.exit(1);
}

const [user] = await db.select().from(staffUsers).where(eq(staffUsers.email, email)).limit(1);
if (!user) {
  console.log(`No staff account for ${email}`);
  process.exit(1);
}

await db
  .update(staffUsers)
  .set({
    passwordHash: await hashPassword(password),
    mustChangePassword: true,
    passwordExpiresAt: new Date(Date.now() + TEMP_PASSWORD_TTL_MS),
    failedLogins: 0,
    lockedUntil: null,
    tokenVersion: user.tokenVersion + 1,
  })
  .where(eq(staffUsers.id, user.id));
await db.insert(staffAudit).values({ email, event: "New temporary password", detail: "set from the command line", by: "script" });

console.log(`\nTemporary password set for ${email} (${user.role}).`);
console.log("It works for 72 hours. After signing in they must choose their own password. 2FA is unchanged.\n");
process.exit(0);
