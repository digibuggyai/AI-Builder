"use client";

import { quoteUseLabel } from "@pcb/shared";
import { Mail, Phone, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { toast } from "@/lib/toast";
import { call, when } from "./api";

type Status = "new" | "contacted" | "quoted" | "closed";

type Quote = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  useCase: string;
  budget: string;
  extras: string[];
  timeline: string | null;
  contactVia: "whatsapp" | "call";
  message: string | null;
  status: Status;
  adminNotes: string | null;
  createdAt: string;
};

const STATUSES: { id: Status; label: string }[] = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "quoted", label: "Quote sent" },
  { id: "closed", label: "Closed" },
];

const STATUS_STYLE: Record<Status, string> = {
  new: "bg-accent-tint text-accent-text",
  contacted: "bg-surface-2 text-foreground",
  quoted: "bg-ok-tint text-ok",
  closed: "bg-surface-2 text-dim",
};

const displayPhone = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");

export function QuoteRequests({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [filter, setFilter] = useState<Status | "all">("new");
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [counts, setCounts] = useState<Partial<Record<Status, number>>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await call<{ quotes: Quote[]; counts: Partial<Record<Status, number>> }>(token, `/admin/quotes?status=${filter}`);
      setQuotes(data.quotes);
      setCounts(data.counts);
    } catch (err) {
      if ((err as { status?: number })?.status === 401) return onLogout();
      setError(err instanceof Error ? err.message : "Couldn't load quote requests");
    } finally {
      setLoading(false);
    }
  }, [token, filter, onLogout]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  async function update(id: string, patch: { status?: Status; adminNotes?: string | null }) {
    const before = quotes?.find((q) => q.id === id);
    const saved = await call<Quote>(token, `/admin/quotes/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    if (patch.status && before && patch.status !== before.status) {
      setCounts((c) => ({ ...c, [before.status]: Math.max(0, (c[before.status] ?? 1) - 1), [patch.status!]: (c[patch.status!] ?? 0) + 1 }));
      setQuotes((list) => (filter === "all" ? list?.map((q) => (q.id === id ? saved : q)) : list?.filter((q) => q.id !== id)) ?? null);
      toast.success(`Moved to ${STATUSES.find((s) => s.id === patch.status)!.label}`);
    } else {
      setQuotes((list) => list?.map((q) => (q.id === id ? saved : q)) ?? null);
    }
  }

  const total = Object.values(counts).reduce((n, c) => n + (c ?? 0), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Quote requests</h1>
          <p className="mt-1 text-sm text-muted">From the Get a quote form on the site. Newest first.</p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium">
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
          Refresh
        </button>
      </div>

      <div className="mt-5 flex overflow-x-auto rounded-lg border border-border bg-surface-2 p-0.5 sm:inline-flex">
        {[...STATUSES, { id: "all" as const, label: "All" }].map((s) => {
          const n = s.id === "all" ? total : (counts[s.id] ?? 0);
          return (
            <button
              key={s.id}
              onClick={() => setFilter(s.id)}
              className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm whitespace-nowrap sm:flex-none ${
                filter === s.id ? "bg-surface font-semibold shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              {s.label}
              <span className={`tabular-nums ${s.id === "new" && n > 0 ? "rounded-full bg-accent px-1.5 text-[11px] leading-5 font-semibold text-accent-ink" : "opacity-60"}`}>
                {n}
              </span>
            </button>
          );
        })}
      </div>

      {error && <p className="mt-4 rounded-lg bg-error-tint px-4 py-3 text-sm text-error">{error}</p>}

      <div className="mt-5 space-y-3">
        {quotes === null &&
          Array.from({ length: 3 }, (_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl border border-border bg-surface" />)}
        {quotes?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border px-4 py-14 text-center text-muted">
            {filter === "new" ? "No new requests. You're all caught up." : "Nothing here."}
          </p>
        )}
        {quotes?.map((q) => <QuoteCard key={q.id} quote={q} onUpdate={update} />)}
      </div>
    </div>
  );
}

function QuoteCard({ quote: q, onUpdate }: { quote: Quote; onUpdate: (id: string, patch: { status?: Status; adminNotes?: string | null }) => Promise<void> }) {
  const [notes, setNotes] = useState(q.adminNotes ?? "");
  const [noteState, setNoteState] = useState<"idle" | "saving" | "saved">("idle");
  const [busy, setBusy] = useState(false);

  const waText = `Hi ${q.name.split(" ")[0]}, this is Digibuggy about the PC quote you asked for.`;
  const waLink = `https://wa.me/${q.phone.replace(/\D/g, "")}?text=${encodeURIComponent(waText)}`;

  async function saveNotes() {
    if (notes.trim() === (q.adminNotes ?? "")) return;
    setNoteState("saving");
    try {
      await onUpdate(q.id, { adminNotes: notes.trim() || null });
      setNoteState("saved");
    } catch (err) {
      setNoteState("idle");
      toast.error("Note not saved", err instanceof Error ? err.message : undefined);
    }
  }

  async function setStatus(status: Status) {
    setBusy(true);
    try {
      await onUpdate(q.id, { status });
    } catch (err) {
      toast.error("Couldn't change status", err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  const facts: [string, string | null][] = [
    ["For", quoteUseLabel(q.useCase)],
    ["Budget", q.budget],
    ["Also needs", q.extras.length ? q.extras.join(", ") : null],
    ["When", q.timeline],
  ];

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{q.name}</h2>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[q.status]}`}>
              {STATUSES.find((s) => s.id === q.status)?.label}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-dim">
            {when(q.createdAt)} · prefers {q.contactVia === "call" ? "a call" : "WhatsApp"}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Status</span>
          <select
            value={q.status}
            disabled={busy}
            onChange={(e) => void setStatus(e.target.value as Status)}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-accent"
          >
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <a href={`tel:${q.phone}`} className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium tabular-nums">
          <Phone className="size-3.5" aria-hidden /> {displayPhone(q.phone)}
        </a>
        <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium">
          <WhatsAppIcon className="size-3.5" /> WhatsApp
        </a>
        {q.email && (
          <a href={`mailto:${q.email}`} className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium">
            <Mail className="size-3.5" aria-hidden /> {q.email}
          </a>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-dim">{label}</dt>
            <dd className={value ? "font-medium" : "text-dim"}>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>

      {q.message && <p className="mt-4 rounded-xl bg-surface-2 px-3.5 py-3 text-sm whitespace-pre-wrap">{q.message}</p>}

      <label className="mt-4 block">
        <span className="flex items-center justify-between text-xs text-dim">
          Team notes
          <span>{noteState === "saving" ? "Saving…" : noteState === "saved" ? "Saved" : ""}</span>
        </span>
        <textarea
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setNoteState("idle");
          }}
          onBlur={() => void saveNotes()}
          rows={2}
          maxLength={2000}
          placeholder="Who's handling it, what was quoted, follow-up date…"
          className="mt-1 w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </label>
    </article>
  );
}
