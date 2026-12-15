const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export async function call<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers },
      signal: AbortSignal.timeout(120_000),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    throw new Error(timedOut ? "The server took too long to answer. Try again." : "Can't reach the server. Check your internet or try again in a minute.");
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401) throw Object.assign(new Error("Wrong admin password"), { status: 401 });
  if (!res.ok) throw new Error(data?.error ?? `Server answered ${res.status}`);
  return data as T;
}

export const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "never";
