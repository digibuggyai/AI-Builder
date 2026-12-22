import type { Catalog } from "@pcb/shared";
import { cacheLife } from "next/cache";

const SERVER_API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  return fetchCatalog();
}

export async function fetchCatalog(): Promise<Catalog> {
  const res = await fetch(`${SERVER_API_URL}/parts`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`API answered ${res.status}`);
  return res.json();
}
