import type { Context, MiddlewareHandler } from "hono";

export function clientIp(c: Context) {
  const hops = c.req.header("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const real = c.req.header("x-real-ip")?.trim();
  const isProxy = hops.length > 1 && real === hops.at(-1);
  return real && !isProxy ? real : (hops[0] ?? "local");
}

function windowed(windowMs: number) {
  const hits = new Map<string, number[]>();
  setInterval(() => {
    const now = Date.now();
    for (const [key, times] of hits) {
      const recent = times.filter((t) => now - t < windowMs);
      if (recent.length) hits.set(key, recent);
      else hits.delete(key);
    }
  }, Math.min(windowMs, 60_000)).unref();
  const recent = (key: string) => (hits.get(key) ?? []).filter((t) => Date.now() - t < windowMs);
  return {
    count: (key: string) => recent(key).length,
    add: (key: string) => {
      const list = [...recent(key), Date.now()];
      hits.set(key, list);
      return list.length;
    },
  };
}

export function failureCounter({ windowMs, max }: { windowMs: number; max: number }) {
  const w = windowed(windowMs);
  return { blocked: (key: string) => w.count(key) >= max, fail: (key: string) => void w.add(key) };
}

export function requestCounter({ windowMs, max }: { windowMs: number; max: number }) {
  const w = windowed(windowMs);
  return (key: string) => w.count(key) < max && w.add(key) > 0;
}

export function rateLimit({
  windowMs,
  max,
  message = "Too many requests. Please try again in a few minutes.",
  key = clientIp,
}: {
  windowMs: number;
  max: number;
  message?: string;
  key?: (c: Context) => string;
}): MiddlewareHandler {
  const w = windowed(windowMs);
  return async (c, next) => {
    if (w.add(key(c)) > max) {
      c.header("Retry-After", String(Math.ceil(windowMs / 1000)));
      return c.json({ error: message }, 429);
    }
    await next();
  };
}
