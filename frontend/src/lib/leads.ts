const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type LeadDetails = {
  buildName?: string;
  buildId?: string;
  quotationId?: string;
  totalRupees?: number;
  priceIsLive?: boolean;
  items?: string[];
  page?: string;
  link?: string;
  ref?: string;
  utr?: string;
  paidRupees?: number;
};

export async function sendLead(lead: { source: "quotation" | "booking" | "callback" | "chat" | "consultation"; name?: string; phone: string; email?: string; note?: string; details: LeadDetails }) {
  const res = await fetch(`${API_URL}/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lead),
    keepalive: true,
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? "We couldn't save your details. Try again.");
  }
}

const REF_LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function newRef() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return `DB-${Array.from(bytes, (b) => REF_LETTERS[b % REF_LETTERS.length]).join("")}`;
}

export const withRef = (text: string, ref: string) => `${text.replace(/\s*Ref: DB-\w{5}$/, "")}\n\nRef: ${ref}`;

function savedContact() {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CONTACT_COOKIE}=`));
  return parseContact(raw?.slice(CONTACT_COOKIE.length + 1));
}

export function trackTap(text: string | null, ref: string, label?: string) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({ page: window.location.pathname.slice(0, 200), text: text?.slice(0, 4000) || undefined, label: label?.slice(0, 120), ref, ...savedContact() });
  const blob = new Blob([body], { type: "text/plain" });
  if (!navigator.sendBeacon?.(`${API_URL}/leads/tap`, blob)) {
    void fetch(`${API_URL}/leads/tap`, { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
  }
}

export const MOBILE_HINT = "Enter a 10-digit mobile number";

export const cleanEmail = (v: string) => {
  const email = v.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 120 ? email : null;
};

export const CONTACT_COOKIE = "dgb_contact";

export type Contact = { phone: string; email: string };

export function parseContact(raw: string | undefined | null): Contact | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(decodeURIComponent(raw)) as Partial<Contact>;
    const phone = typeof v.phone === "string" ? cleanMobile(v.phone) : null;
    const email = typeof v.email === "string" ? cleanEmail(v.email) : null;
    return phone && email ? { phone, email } : null;
  } catch {
    return null;
  }
}

export function cleanMobile(v: string) {
  const digits = v.replace(/[\s()-]/g, "").replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, "");
  if (!/^[6-9]\d{9}$/.test(digits) || /^(\d)\1{9}$/.test(digits) || ["9876543210", "9123456789", "6789012345"].includes(digits)) return null;
  return digits;
}
