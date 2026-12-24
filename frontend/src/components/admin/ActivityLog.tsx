"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { call, when } from "./api";

type Category = "login" | "delete" | "lead" | "price" | "account";

type Entry = {
  id: number;
  email: string;
  event: string;
  category: Category;
  detail: string | null;
  by: string | null;
  ip: string | null;
  createdAt: string;
};

type Page = { activity: Entry[]; more: boolean; counts: Partial<Record<Category, number>> };

const TABS: { id: Category | "all"; label: string; help: string }[] = [
  { id: "all", label: "Everything", help: "Every sign-in, delete and change, newest first." },
  { id: "login", label: "Sign-ins", help: "Sign-ins, sign-outs, wrong passwords, wrong 2FA codes and lockouts." },
  { id: "delete", label: "Deletes", help: "Leads and accounts that were deleted, with what they contained." },
  { id: "lead", label: "Leads", help: "Status changes, assignments, hot flags and note edits." },
  { id: "price", label: "Prices", help: "Price overrides and manual sheet syncs." },
  { id: "account", label: "Accounts", help: "New accounts, access changes, passwords and 2FA." },
];

const TONE: Record<Category, string> = {
  login: "bg-surface-2 text-foreground",
  delete: "bg-error-tint text-error",
  lead: "bg-accent-tint text-accent-text",
  price: "bg-ok-tint text-ok",
  account: "bg-warn-tint text-warn",
};

const LABEL: Record<Category, string> = { login: "Sign-in", delete: "Delete", lead: "Lead", price: "Price", account: "Account" };

const alarming = (e: Entry) => e.category === "delete" || /failed|locked/i.test(e.event);

export function ActivityLog({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [tab, setTab] = useState<Category | "all">("all");
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [counts, setCounts] = useState<Page["counts"]>({});
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchPage = useCallback(
    async (before?: number) => {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ category: tab });
      if (before) query.set("before", String(before));
      try {
        const page = await call<Page>(token, `/admin/activity?${query}`);
        setEntries((list) => (before ? [...(list ?? []), ...page.activity] : page.activity));
        setCounts(page.counts);
        setMore(page.more);
      } catch (err) {
        if ((err as { status?: number })?.status === 401) return onLogout();
        setError(err instanceof Error ? err.message : "Couldn't load the activity log");
      } finally {
        setLoading(false);
      }
    },
    [token, tab, onLogout],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      setEntries(null);
      void fetchPage();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchPage]);

  const total = Object.values(counts).reduce((n, c) => n + (c ?? 0), 0);
  const current = TABS.find((t) => t.id === tab)!;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Activity log</h1>
          <p className="mt-1 text-sm text-muted">{current.help}</p>
        </div>
        <button onClick={() => void fetchPage()} disabled={loading} className="btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium">
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
          Refresh
        </button>
      </div>

      <div className="mt-5 flex overflow-x-auto rounded-lg border border-border bg-surface-2 p-0.5 sm:inline-flex">
        {TABS.map((t) => {
          const n = t.id === "all" ? total : (counts[t.id] ?? 0);
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm whitespace-nowrap ${
                tab === t.id ? "bg-surface font-semibold shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              {t.label}
              <span className="tabular-nums opacity-60">{n}</span>
            </button>
          );
        })}
      </div>

      {error && <p className="mt-4 rounded-lg bg-error-tint px-4 py-3 text-sm text-error">{error}</p>}

      {entries === null && !error && <div className="mt-5 h-64 animate-pulse rounded-2xl border border-border bg-surface" />}

      {entries && (
        <>
          <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-surface text-sm md:hidden">
            {entries.map((e) => (
              <li key={e.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className={`font-medium ${alarming(e) ? "text-error" : ""}`}>{e.event}</p>
                  <p className="shrink-0 text-xs text-muted tabular-nums">{when(e.createdAt)}</p>
                </div>
                {e.detail && <p className="mt-0.5 break-words text-muted">{e.detail}</p>}
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-dim">
                  <Badge category={e.category} />
                  <span className="break-all">{e.by ? `${e.by} → ${e.email}` : e.email}</span>
                  {e.ip && <span className="font-mono">{e.ip}</span>}
                </p>
              </li>
            ))}
            {entries.length === 0 && <li className="px-4 py-10 text-center text-muted">Nothing here yet.</li>}
          </ul>

          <div className="mt-5 hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">When</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">What happened</th>
                  <th className="px-4 py-2.5 font-medium">Who</th>
                  <th className="px-4 py-2.5 font-medium">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.map((e) => (
                  <tr key={e.id} className="align-top">
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted tabular-nums">{when(e.createdAt)}</td>
                    <td className="px-4 py-2.5">
                      <Badge category={e.category} />
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`font-medium ${alarming(e) ? "text-error" : ""}`}>{e.event}</span>
                      {e.detail && <span className="block break-words text-muted">{e.detail}</span>}
                    </td>
                    <td className="px-4 py-2.5">
                      {e.by ? (
                        <>
                          <span className="block">{e.by}</span>
                          <span className="block text-xs text-dim">on {e.email}</span>
                        </>
                      ) : (
                        e.email
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-dim">{e.ip ?? "—"}</td>
                  </tr>
                ))}
                {entries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-muted">
                      Nothing here yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {more && (
            <div className="mt-4 text-center">
              <button
                onClick={() => void fetchPage(entries.at(-1)?.id)}
                disabled={loading}
                className="btn-secondary w-full rounded-lg px-4 py-2 text-sm font-medium sm:w-auto"
              >
                {loading ? "Loading…" : "Show older"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Badge({ category }: { category: Category }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONE[category]}`}>{LABEL[category]}</span>;
}
