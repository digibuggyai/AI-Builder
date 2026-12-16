const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const TOKEN_KEY = "dgb-admin";
export const SESSION_EXPIRED = "dgb-admin:session-expired";

export type StaffRole = "admin" | "sales";
export type Staff = { id: number; email: string; name: string | null; role: StaffRole; totpEnabled: boolean; recoveryCodesLeft: number };

export function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function call<T>(token: string | null, path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init?.headers },
      signal: AbortSignal.timeout(120_000),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    throw new ApiError(timedOut ? "The server took too long to answer. Try again." : "Can't reach the server. Check your internet or try again in a minute.", 0);
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && token && [token, ""].includes(readToken())) window.dispatchEvent(new Event(SESSION_EXPIRED));
  if (!res.ok) throw new ApiError(data?.error ?? `Server answered ${res.status}`, res.status);
  return data as T;
}

export const post = <T>(token: string | null, path: string, body: unknown) => call<T>(token, path, { method: "POST", body: JSON.stringify(body) });

export const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "never";
