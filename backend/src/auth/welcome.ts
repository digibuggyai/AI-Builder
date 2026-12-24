import type { StaffRole } from "../db";
import { sendEmail, sender } from "../leads/email";
import { SITE_URL } from "../leads/service";

const ROLE_TEXT: Record<StaffRole, string> = {
  admin: "Admin: leads, prices and stock, users and the activity log",
  sales: "Sales: leads",
};

const istTime = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export function sendLoginDetails(opts: { kind: "new" | "reset"; email: string; name: string | null; role: StaffRole; password: string; expiresAt: Date; by: string }) {
  const { kind, email, name, role, password, expiresAt, by } = opts;
  const hello = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  const intro =
    kind === "new"
      ? `${by} has given you access to the Digibuggy admin. Here are your login details.`
      : `${by} has set a new temporary password for your Digibuggy admin account. Your old password no longer works.`;

  return sendEmail(
    [email],
    kind === "new" ? "Your Digibuggy admin login" : "Your new Digibuggy admin password",
    [
      { lines: [hello, intro] },
      {
        heading: "Login details",
        rows: [
          ["Sign in at", `${SITE_URL}/admin`],
          ["Email", email],
          ["Temporary password", password],
          ["Works until", `${istTime(expiresAt)} IST`],
          ["Access", ROLE_TEXT[role]],
        ],
      },
      {
        heading: "First sign-in",
        lines: [
          "1. Sign in with the temporary password above.",
          "2. Choose your own password: at least 12 characters, with letters and numbers.",
          kind === "new"
            ? "3. Scan the QR code with Google Authenticator or Microsoft Authenticator to turn on 2-step verification."
            : "3. Enter the 6-digit code from your authenticator app as usual.",
        ],
        link: { label: "Sign in", href: `${SITE_URL}/admin` },
      },
      { lines: [`Don't share this email or forward it. If you weren't expecting it, tell ${by} and ignore it.`] },
    ],
    sender("Digibuggy Admin"),
  );
}
