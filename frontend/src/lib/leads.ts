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
};

export async function sendLead(lead: { source: "quotation" | "booking"; name: string; phone: string; details: LeadDetails }) {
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

export function trackTap(text: string | null, label?: string) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({ page: window.location.pathname.slice(0, 200), text: text?.slice(0, 4000) || undefined, label: label?.slice(0, 120) });
  const blob = new Blob([body], { type: "text/plain" });
  if (!navigator.sendBeacon?.(`${API_URL}/leads/tap`, blob)) {
    void fetch(`${API_URL}/leads/tap`, { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
  }
}

export const MOBILE_HINT = "Enter a 10-digit mobile number";

export function cleanMobile(v: string) {
  const digits = v.replace(/[\s()-]/g, "").replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
