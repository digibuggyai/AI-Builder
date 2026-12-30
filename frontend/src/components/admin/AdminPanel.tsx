"use client";

import { AlertTriangle, ExternalLink, LogOut, RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { Account } from "./Account";
import { ActivityLog } from "./ActivityLog";
import { SESSION_EXPIRED, type Staff, TOKEN_KEY, call, readToken, saveToken, when } from "./api";
import { QuoteRequests } from "./QuoteRequests";
import { ReadyBuildsCheck } from "./ReadyBuildsCheck";
import { StaffLogin } from "./StaffLogin";
import { Users } from "./Users";

const CATEGORIES = [
  { id: "cpu", label: "Processors" },
  { id: "gpu", label: "Graphics cards" },
  { id: "motherboard", label: "Motherboards" },
  { id: "ram", label: "RAM" },
  { id: "storage", label: "Storage" },
  { id: "psu", label: "Power supplies" },
  { id: "cooler", label: "CPU coolers" },
  { id: "case", label: "Cabinets" },
  { id: "monitor", label: "Monitors" },
  { id: "peripheral", label: "Peripherals" },
] as const;

const FILTERS = [
  { id: "all", label: "All" },
  { id: "missing", label: "No price" },
  { id: "prebook", label: "On demand" },
  { id: "override", label: "Set by admin" },
] as const;

type CategoryStat = { category: string; total: number; inStock: number; missingPrice: number; overridden: number };
type Run = { startedAt: string; finishedAt: string | null; ok: boolean | null; rows: number | null; priceChanges: number | null; error: string | null };
type Summary = { categories: CategoryStat[]; lastRun: Run | null; lastSuccess: Run | null; hidden?: { category: string; name: string }[] };
type Product = {
  id: number;
  name: string;
  group: string | null;
  skuId: string | null;
  url: string | null;
  sheetPricePaise: number | null;
  autoPricePaise: number | null;
  overridePricePaise: number | null;
  inStock: boolean;
  sheetUpdatedAt: string | null;
  sheetNotes: string | null;
};

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const rupees = (paise: number | null) => (paise == null ? "—" : inr.format(paise / 100));
type Session = { token: string; user: Staff };

export function AdminPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [checked, setChecked] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let alive = true;
    const token = readToken();
    const check = token ? call<{ user: Staff }>(token, "/auth/me").then(({ user }) => alive && setSession({ token, user })) : Promise.resolve();
    check.catch(() => {}).finally(() => alive && setChecked(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onExpired = () => {
      saveToken(null);
      setSession(null);
      setExpired(true);
    };
    const onOtherTab = (e: StorageEvent) => {
      if (e.key !== TOKEN_KEY) return;
      const token = e.newValue;
      if (!token) return setSession(null);
      call<{ user: Staff }>(token, "/auth/me")
        .then(({ user }) => setSession({ token, user }))
        .catch(() => {});
    };
    window.addEventListener(SESSION_EXPIRED, onExpired);
    window.addEventListener("storage", onOtherTab);
    return () => {
      window.removeEventListener(SESSION_EXPIRED, onExpired);
      window.removeEventListener("storage", onOtherTab);
    };
  }, []);

  const signIn = useCallback((token: string, user: Staff) => {
    saveToken(token);
    setExpired(false);
    setSession({ token, user });
  }, []);

  const logout = useCallback(() => {
    saveToken(null);
    setSession(null);
  }, []);

  if (!checked) return null;
  if (!session) return <StaffLogin onSignedIn={signIn} expired={expired} />;
  return <AdminShell session={session} onSession={signIn} onLogout={logout} />;
}

type View = "quotes" | "prices" | "ready" | "users" | "activity" | "account";

function AdminShell({ session, onSession, onLogout }: { session: Session; onSession: (token: string, user: Staff) => void; onLogout: () => void }) {
  const { token, user } = session;
  const isAdmin = user.role === "admin";
  const [view, setView] = useState<View>("quotes");
  const signOut = () => {
    void call(token, "/auth/logout", { method: "POST" }).catch(() => {});
    onLogout();
  };
  const views: [View, string][] = isAdmin
    ? [
        ["quotes", "Leads"],
        ["prices", "Prices and stock"],
        ["ready", "Ready builds"],
        ["users", "Users"],
        ["activity", "Activity log"],
        ["account", "Account"],
      ]
    : [
        ["quotes", "Leads"],
        ["account", "Account"],
      ];

  return (
    <div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-4">
        <nav aria-label="Admin sections" className="flex overflow-x-auto rounded-lg border border-border bg-surface-2 p-0.5 text-sm">
          {views.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setView(id)}
              aria-current={view === id ? "page" : undefined}
              className={`shrink-0 rounded-md px-3 py-1.5 whitespace-nowrap ${view === id ? "bg-surface font-semibold shadow-sm" : "text-muted hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-4 text-sm">
          <span className="hidden text-muted sm:inline">{user.name ?? user.email}</span>
          <button onClick={signOut} className="inline-flex items-center gap-1.5 text-muted hover:text-foreground">
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </div>
      </div>
      {view === "quotes" && <QuoteRequests token={token} onLogout={onLogout} />}
      {view === "prices" && isAdmin && <Dashboard token={token} onLogout={onLogout} />}
      {view === "ready" && isAdmin && <ReadyBuildsCheck />}
      {view === "users" && isAdmin && <Users token={token} me={user} />}
      {view === "activity" && isAdmin && <ActivityLog token={token} onLogout={onLogout} />}
      {view === "account" && <Account token={token} user={user} onSession={onSession} onLogout={onLogout} />}
    </div>
  );
}

function Dashboard({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [category, setCategory] = useState<string>("cpu");
  const [filter, setFilter] = useState<string>("all");
  const [q, setQ] = useState("");
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);

  const handle = useCallback(
    (err: unknown) => {
      if ((err as { status?: number })?.status === 401) return onLogout();
      setError(err instanceof Error ? err.message : "Something went wrong");
    },
    [onLogout],
  );

  const loadSummary = useCallback(() => call<Summary>(token, "/admin/summary").then(setSummary).catch(handle), [token, handle]);

  const loadProducts = useCallback(() => {
    setProducts(null);
    const params = new URLSearchParams({ category, filter });
    if (q.trim()) params.set("q", q.trim());
    return call<{ products: Product[] }>(token, `/admin/products?${params}`)
      .then((d) => setProducts(d.products))
      .catch(handle);
  }, [token, category, filter, q, handle]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    const t = setTimeout(() => void loadProducts(), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [loadProducts, q]);

  async function syncNow() {
    setSyncing(true);
    setError("");
    try {
      const result = await call<{ rows: number; priceChanges: number }>(token, "/admin/sync", { method: "POST" });
      toast.success("Sheet synced", `${result.rows} SKUs read, ${result.priceChanges} price ${result.priceChanges === 1 ? "change" : "changes"}.`);
    } catch (err) {
      handle(err);
      if ((err as { status?: number })?.status !== 401) toast.error("Sync failed", err instanceof Error ? err.message : undefined);
    }
    await Promise.all([loadSummary(), loadProducts()]);
    setSyncing(false);
  }

  async function savePrice(id: number, priceRupees: number | null) {
    await call(token, `/admin/products/${id}`, { method: "PATCH", body: JSON.stringify({ priceRupees }) });
    setProducts((list) => list?.map((p) => (p.id === id ? { ...p, overridePricePaise: priceRupees == null ? null : priceRupees * 100 } : p)) ?? null);
    void loadSummary();
    toast.success(priceRupees == null ? "Back to the sheet price" : "Price saved", "Live on the site within a minute.");
  }

  const stats = new Map(summary?.categories.map((c) => [c.category, c]));
  const missingTotal = summary?.categories.reduce((n, c) => n + c.missingPrice, 0) ?? 0;
  const run = summary?.lastRun;
  const hidden = summary?.hidden ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Prices and stock</h1>
          <p className="mt-1 text-sm text-muted">
            Synced from the parts sheet every 30 minutes. Last sync {when(run?.finishedAt ?? run?.startedAt ?? null)}
            {run?.ok === false && <span className="text-error"> · failed: {run.error}</span>}
            {run?.ok && run.priceChanges != null && <span> · {run.priceChanges} price changes</span>}
          </p>
        </div>
        <button onClick={syncNow} disabled={syncing} className="btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium">
          <RefreshCw className={`size-4 ${syncing ? "animate-spin" : ""}`} aria-hidden />
          {syncing ? "Syncing…" : "Sync now"}
        </button>
      </div>

      {missingTotal > 0 && (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-warn/40 bg-warn-tint p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
          <p>
            <strong>{missingTotal} SKUs have no price.</strong> They show as “Ask for price” on the site until a price is set here or in the sheet.{" "}
            <button onClick={() => setFilter("missing")} className="font-semibold underline underline-offset-2">
              Show them
            </button>
          </p>
        </div>
      )}
      {hidden.length > 0 && (
        <details className="mt-3 rounded-xl border border-warn/40 bg-warn-tint p-4 text-sm">
          <summary className="cursor-pointer font-semibold">
            {hidden.length} {hidden.length === 1 ? "SKU is" : "SKUs are"} in the sheet but not on the site
          </summary>
          <p className="mt-2 text-muted">We don’t know the specs of these models yet, so the builder can’t check if they fit. Send this list to your developer.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {hidden.map((h, i) => (
              <li key={i} className="break-words">{h.name}</li>
            ))}
          </ul>
        </details>
      )}
      {error && <p className="mt-4 rounded-lg bg-error-tint px-4 py-3 text-sm text-error">{error}</p>}

      <nav aria-label="Categories" className="-mx-4 mt-6 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {CATEGORIES.map((c) => {
          const s = stats.get(c.id);
          const active = c.id === category;
          return (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? "bg-foreground text-background" : "text-muted hover:bg-surface-2 hover:text-foreground"
              }`}
            >
              {c.label}
              <span className="tabular-nums opacity-60">{s?.total ?? 0}</span>
              {!!s?.missingPrice && (
                <span className="rounded-full bg-error px-1.5 text-[11px] leading-5 font-semibold text-white tabular-nums">{s.missingPrice}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex overflow-x-auto rounded-lg border border-border bg-surface-2 p-0.5 sm:inline-flex">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`flex-1 shrink-0 rounded-md px-3 py-1.5 text-sm whitespace-nowrap sm:flex-none ${filter === f.id ? "bg-surface font-semibold shadow-sm" : "text-muted hover:text-foreground"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="relative flex-1 sm:min-w-60">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or SKU"
            className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-sm outline-none focus:border-accent"
          />
        </label>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-surface md:overflow-x-auto">
        <table className="block w-full text-sm md:table md:min-w-[760px]">
          <thead className="hidden border-b border-border text-left text-xs text-dim md:table-header-group">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 text-right font-medium">Sheet price</th>
              <th className="px-4 py-3 font-medium">Admin price</th>
              <th className="px-4 py-3 text-right font-medium">On site</th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-border md:table-row-group">
            {products === null &&
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="block md:table-row">
                  <td colSpan={5} className="block px-4 py-4 md:table-cell">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" />
                  </td>
                </tr>
              ))}
            {products?.length === 0 && (
              <tr className="block md:table-row">
                <td colSpan={5} className="block px-4 py-10 text-center text-muted md:table-cell">
                  Nothing here.
                </td>
              </tr>
            )}
            {products?.map((p) => <Row key={p.id} product={p} onSave={savePrice} />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({ product: p, onSave }: { product: Product; onSave: (id: number, price: number | null) => Promise<void> }) {
  const [value, setValue] = useState(p.overridePricePaise == null ? "" : String(p.overridePricePaise / 100));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const live = p.overridePricePaise ?? p.autoPricePaise;

  async function save() {
    const trimmed = value.replace(/[,\s₹]/g, "");
    const next = trimmed === "" ? null : Number(trimmed);
    if (next !== null && (!Number.isInteger(next) || next <= 0)) {
      toast.error("That price isn't valid", "Use whole rupees, like 24999. Leave it empty to use the sheet price.");
      return setState("error");
    }
    if (next === (p.overridePricePaise == null ? null : p.overridePricePaise / 100)) return;
    setState("saving");
    try {
      await onSave(p.id, next);
      setState("saved");
    } catch (err) {
      setState("error");
      toast.error("Price not saved", err instanceof Error ? err.message : "Try again.");
    }
  }

  return (
    <tr className={`grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3.5 md:table-row md:p-0 ${live == null ? "bg-error-tint/40" : ""}`}>
      <td className="col-span-2 md:max-w-[360px] md:px-4 md:py-3">
        <div className="flex items-start gap-1.5">
          <span className="font-medium">{p.name}</span>
          {p.url && (
            <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label="Open product link" className="mt-0.5 text-dim hover:text-foreground">
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
        <div className="mt-0.5 text-xs text-dim">{[p.group, p.skuId].filter(Boolean).join(" · ")}</div>
      </td>
      <td className="md:px-4 md:py-3">
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.inStock ? "bg-ok-tint text-ok" : "bg-surface-2 text-muted"}`}
        >
          {p.inStock ? "In stock" : "On demand"}
        </span>
      </td>
      <td className="text-right tabular-nums text-muted md:px-4 md:py-3">
        <span className="mr-1 text-xs text-dim md:hidden">Sheet</span>
        {rupees(p.sheetPricePaise)}
      </td>
      <td className="md:px-4 md:py-3">
        <div className="flex items-center gap-2">
          <span className="text-dim">₹</span>
          <input
            value={value}
            inputMode="numeric"
            onChange={(e) => {
              setValue(e.target.value);
              setState("idle");
            }}
            onBlur={save}
            onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
            placeholder={p.sheetPricePaise == null ? "Set price" : "Use sheet"}
            aria-label={`Admin price for ${p.name}`}
            className={`w-28 rounded-md border bg-background px-2 py-1 tabular-nums outline-none focus:border-accent ${
              state === "error" ? "border-error" : "border-border"
            }`}
          />
          <span className="w-12 text-xs text-dim">{state === "saving" ? "Saving" : state === "saved" ? "Saved" : state === "error" ? "Invalid" : ""}</span>
        </div>
      </td>
      <td className={`self-center text-right font-semibold tabular-nums md:px-4 md:py-3 ${live == null ? "text-error" : ""}`}>
        <span className="mr-1 text-xs font-normal text-dim md:hidden">On site</span>
        {live == null ? "No price" : rupees(live)}
      </td>
    </tr>
  );
}
