const RESEND_URL = "https://api.resend.com/emails";

export const teamInbox = () =>
  (process.env.LEADS_EMAIL_TO ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const emailReady = () => Boolean(process.env.RESEND_API_KEY && teamInbox().length > 0);

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type EmailBlock = { heading?: string; rows?: [string, string | null | undefined][]; lines?: string[]; link?: { label: string; href: string } };

function render(title: string, blocks: EmailBlock[]) {
  const text = [title, ""];
  const html = [`<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;color:#1c2433;max-width:560px">`];
  html.push(`<h2 style="font-size:18px;margin:0 0 12px;color:#13294b">${escape(title)}</h2>`);
  for (const b of blocks) {
    if (b.heading) {
      text.push(b.heading.toUpperCase());
      html.push(`<h3 style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#7a8396;margin:18px 0 6px">${escape(b.heading)}</h3>`);
    }
    const rows = (b.rows ?? []).filter(([, v]) => v);
    if (rows.length) {
      html.push(`<table style="border-collapse:collapse;width:100%">`);
      for (const [k, v] of rows) {
        text.push(`${k}: ${v}`);
        html.push(`<tr><td style="padding:4px 12px 4px 0;color:#7a8396;white-space:nowrap;vertical-align:top">${escape(k)}</td><td style="padding:4px 0">${escape(v!)}</td></tr>`);
      }
      html.push(`</table>`);
    }
    for (const line of b.lines ?? []) {
      text.push(line);
      html.push(`<p style="margin:4px 0">${escape(line)}</p>`);
    }
    if (b.link) {
      text.push(`${b.link.label}: ${b.link.href}`);
      html.push(
        `<p style="margin:10px 0"><a href="${escape(b.link.href)}" style="display:inline-block;background:#13294b;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px">${escape(b.link.label)}</a></p>`,
      );
    }
    text.push("");
  }
  html.push(`</div>`);
  return { text: text.join("\n"), html: html.join("") };
}

const DEFAULT_FROM = "Digibuggy Leads <onboarding@resend.dev>";

export function sender(name?: string) {
  const from = process.env.LEADS_EMAIL_FROM ?? DEFAULT_FROM;
  if (!name) return from;
  const address = from.match(/<([^>]+)>/)?.[1] ?? from.trim();
  return `${name} <${address}>`;
}

export async function sendEmail(to: string[], subject: string, blocks: EmailBlock[], from = sender()) {
  const key = process.env.RESEND_API_KEY;
  const recipients = [...new Set(to.map((t) => t.toLowerCase()))];
  if (!key || recipients.length === 0) {
    console.log(`Email skipped (not set up): ${subject}`);
    return false;
  }
  const { text, html } = render(subject, blocks);
  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: recipients, subject, text, html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Email failed (${res.status}): ${(await res.text().catch(() => "")).slice(0, 300)}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Email failed:", err instanceof Error ? err.message : err);
    return false;
  }
}
