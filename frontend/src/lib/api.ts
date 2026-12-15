import type { Issue, Selection, Suggestions, UseCaseId, Category } from "@pcb/shared";

const BROWSER_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function post<T>(path: string, body: unknown, timeoutMs = 15_000): Promise<T> {
  const res = await fetch(`${BROWSER_API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? `The server answered ${res.status}`);
  }
  return res.json();
}

export type RecommendResponse =
  | { ok: true; useCase: UseCaseId; budgetRupees: number; totalRupees: number; parts: Selection; issues: Issue[] }
  | { ok: false; reason: string; cheapestRupees: number | null };

export function requestRecommendation(useCase: UseCaseId, budgetRupees: number) {
  return post<RecommendResponse>("/recommend", { useCase, budgetRupees });
}

export type QuoteRequest = {
  name: string;
  phone: string;
  email?: string;
  useCase: string;
  budget: string;
  extras: string[];
  timeline?: string;
  contactVia: "whatsapp" | "call";
  message?: string;
  company?: string;
};

export function submitQuote(body: QuoteRequest) {
  return post<{ ok: true }>("/quotes", body);
}

export type ImportResponse = { selection: Selection; matched: number; unmatched: string[]; extras: string[] };

export function requestImport(body: { text: string } | { imageBase64: string; mediaType: "image/jpeg" }) {
  return post<ImportResponse>("/import", body, 60_000);
}

export type Platform = "Intel" | "AMD";

export function requestSuggestions(category: Category, useCase: UseCaseId, budgetRupees: number, build: Selection, cpuBrand?: Platform | null) {
  return post<Suggestions>("/suggestions", { category, useCase, budgetRupees, build, cpuBrand: cpuBrand ?? undefined });
}

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type ChatBuild = {
  label: string;
  parts: { category: Category; slug: string; name: string; priceRupees: number | null; inStock: boolean }[];
  partsTotalRupees: number;
};
export type ChatResponse = { reply: string; builds: ChatBuild[]; choices: string[] };

export function sendChat(messages: ChatTurn[]) {
  return post<ChatResponse>("/chat", { messages }, 60_000);
}
