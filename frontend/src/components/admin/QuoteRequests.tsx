"use client";

import { quoteUseLabel } from "@pcb/shared";
import { ExternalLink, Flame, Mail, Phone, RefreshCw, Search, Trash2, UserRound, X } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { toast } from "@/lib/toast";
import { call, when } from "./api";

type Status = "new" | "contacted" | "quoted" | "closed";
type Source = "form" | "quotation" | "booking" | "chat" | "whatsapp" | "callback" | "consultation";
type View = "leads" | "taps";

type Details = {
  buildName?: string;
  buildId?: string;
  quotationId?: string;
  totalRupees?: number;
  priceIsLive?: boolean;
  items?: string[];
  page?: string;
  link?: string;
  text?: string;
  budgetRupees?: number | null;
  summary?: string;
  ref?: string;
  utr?: string;
  paidRupees?: number;
  contact?: { phone: string; email?: string };
};

type Lead = {
  id: string;
  source: Source;
  name: string | null;
  phone: string | null;
  email: string | null;
  useCase: string | null;
  budget: string | null;
  extras: string[];
  timeline: string | null;
  contactVia: "whatsapp" | "call";
  message: string | null;
  details: Details | null;
  hot: boolean;
  assignedTo: number | null;
  status: Status;
  adminNotes: string | null;
  createdAt: string;
};

type Member = { id: number; name: string; email: string; role: string };
type Patch = { status?: Status; adminNotes?: string | null; assignedTo?: number | null; hot?: boolean };

type ListResponse = {
  quotes: Lead[];
  counts: Partial<Record<Status, number>>;
  taps: number;
  team: Member[];
  me: number;
  perPhone?: Record<string, number>;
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

const SOURCES: Record<Source, { label: string; style: string }> = {
  form: { label: "Quote form", style: "bg-surface-2 text-foreground" },
  quotation: { label: "Quotation PDF", style: "bg-ok-tint text-ok" },
  booking: { label: "Book now", style: "bg-accent text-accent-ink" },
  chat: { label: "Chat callback", style: "bg-warn-tint text-warn" },
  whatsapp: { label: "WhatsApp chat", style: "bg-[#25D366]/12 text-[#1a7f3f]" },
  callback: { label: "Call me back", style: "bg-warn-tint text-warn" },
  consultation: { label: "Paid consultation", style: "bg-accent text-accent-ink" },
};

const displayPhone = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function QuoteRequests({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [view, setView] = useState<View>("leads");
  const [filter, setFilter] = useState<Status | "all">("new");
  const [mine, setMine] = useState(false);
  const [hotOnly, setHotOnly] = useState(false);
  const [customer, setCustomer] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<ListResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ status: filter, view });
    if (search) query.set("q", search);
    else if (customer && view === "leads") query.set("phone", customer);
    else {
      if (mine && view === "leads") query.set("mine", "1");
      if (hotOnly && view === "leads") query.set("hot", "1");
    }
    try {
      setData(await call<ListResponse>(token, `/admin/quotes?${query}`));
    } catch (err) {
      if ((err as { status?: number })?.status === 401) return onLogout();
      setError(err instanceof Error ? err.message : "Couldn't load leads");
    } finally {
      setLoading(false);
    }
  }, [token, filter, view, mine, hotOnly, customer, search, onLogout]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  async function update(id: string, patch: Patch) {
    const before = data?.quotes.find((q) => q.id === id);
    const saved = await call<Lead>(token, `/admin/quotes/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    setData((d) => {
      if (!d) return d;
      const moved = patch.status && before && patch.status !== before.status;
      const counts = moved
        ? { ...d.counts, [before.status]: Math.max(0, (d.counts[before.status] ?? 1) - 1), [patch.status!]: (d.counts[patch.status!] ?? 0) + 1 }
        : d.counts;
      const quotes = moved && filter !== "all" && !customer && !search ? d.quotes.filter((q) => q.id !== id) : d.quotes.map((q) => (q.id === id ? saved : q));
      return { ...d, counts, quotes };
    });
    if (patch.status && before && patch.status !== before.status) toast.success(`Moved to ${STATUSES.find((s) => s.id === patch.status)!.label}`);
  }

  async function addContact(tap: Lead, phone: string, name: string) {
    const saved = await call<Lead>(token, `/admin/quotes/${tap.id}/contact`, { method: "POST", body: JSON.stringify({ phone, name: name || undefined }) });
    setData(
      (d) =>
        d && {
          ...d,
          quotes: search ? d.quotes.map((q) => (q.id === saved.id ? saved : q)) : d.quotes.filter((q) => q.id !== saved.id),
          counts: { ...d.counts, contacted: (d.counts.contacted ?? 0) + 1 },
          taps: Math.max(0, d.taps - 1),
        },
    );
    toast.success("Added to leads", `${name || displayPhone(saved.phone!)} is under Contacted`);
  }

  function clearSearch() {
    setDraft("");
    setSearch("");
  }

  async function remove(lead: Lead) {
    const who = lead.name ?? (lead.phone ? displayPhone(lead.phone) : "this lead");
    if (!window.confirm(`Delete ${who} permanently? This can't be undone. Its details are kept in the activity log.`)) return;
    try {
      await call(token, `/admin/quotes/${lead.id}`, { method: "DELETE" });
      setData((d) =>
        d && {
          ...d,
          quotes: d.quotes.filter((q) => q.id !== lead.id),
          counts: lead.phone ? { ...d.counts, [lead.status]: Math.max(0, (d.counts[lead.status] ?? 1) - 1) } : d.counts,
          taps: lead.phone ? d.taps : Math.max(0, d.taps - 1),
        },
      );
      toast.success("Lead deleted", who);
    } catch (err) {
      toast.error("Couldn't delete", err instanceof Error ? err.message : undefined);
    }
  }

  const isAdmin = data ? data.team.find((m) => m.id === data.me)?.role === "admin" : false;

  const counts = data?.counts ?? {};
  const total = Object.values(counts).reduce((n, c) => n + (c ?? 0), 0);
  const quotes = data?.quotes ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Leads</h1>
          <p className="mt-1 text-sm text-muted">Quote forms, quotation downloads, bookings, callbacks and WhatsApp chats. Newest first.</p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium">
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
          Refresh
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(draft.trim());
        }}
        className="mt-5 flex gap-2"
      >
        <label className="relative min-w-0 flex-1 sm:max-w-md">
          <span className="sr-only">Search leads and WhatsApp taps</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" aria-hidden />
          <input
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (!e.target.value) setSearch("");
            }}
            maxLength={80}
            placeholder="Ref code, name or phone"
            className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-base outline-none focus:border-accent sm:text-sm"
          />
        </label>
        <button type="submit" className="btn-secondary rounded-lg px-4 py-2 text-sm font-medium">
          Search
        </button>
      </form>

      {search && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm">
          <p className="min-w-0 break-words">
            {quotes ? `${quotes.length} result${quotes.length === 1 ? "" : "s"}` : "Results"} for <b>{search}</b> in leads and WhatsApp taps
          </p>
          <button type="button" onClick={clearSearch} className="inline-flex items-center gap-1 font-semibold text-accent-text hover:underline">
            <X className="size-3.5" aria-hidden /> Clear search
          </button>
        </div>
      )}

      {!search && (
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex rounded-lg border border-border bg-surface-2 p-0.5 sm:inline-flex sm:self-start">
            {(
              [
                { id: "leads", label: "Leads", n: total },
                { id: "taps", label: "WhatsApp taps", n: data?.taps ?? 0 },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm whitespace-nowrap sm:flex-none ${
                  view === v.id ? "bg-surface font-semibold shadow-sm" : "text-muted hover:text-foreground"
                }`}
              >
                {v.label}
                <span className="tabular-nums opacity-60">{v.n}</span>
              </button>
            ))}
          </div>

          {view === "leads" && (
            <div className="flex flex-wrap gap-2">
              <Toggle on={mine} onClick={() => setMine((m) => !m)}>
                Assigned to me
              </Toggle>
              <Toggle on={hotOnly} onClick={() => setHotOnly((h) => !h)}>
                <Flame className="size-3.5" aria-hidden /> Hot only
              </Toggle>
            </div>
          )}
        </div>
      )}

      {!search && view === "taps" && (
        <p className="mt-3 max-w-2xl text-sm text-muted">
          Each WhatsApp message ends with a code like <b className="text-foreground">Ref: DB-4K7QX</b>. When a chat comes in, search the code here and add the customer&apos;s number to
          turn it into a lead.
        </p>
      )}

      {!search && view === "leads" && customer && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent-tint px-4 py-3 text-sm">
          <p className="inline-flex items-center gap-2">
            <UserRound className="size-4 text-accent-text" aria-hidden />
            <span>
              Every lead from <b className="tabular-nums">{displayPhone(customer)}</b>
              {quotes ? ` · ${quotes.length}` : ""}
            </span>
          </p>
          <button type="button" onClick={() => setCustomer(null)} className="inline-flex items-center gap-1 font-semibold text-accent-text hover:underline">
            <X className="size-3.5" aria-hidden /> Back to all leads
          </button>
        </div>
      )}

      {!search && view === "leads" && !customer && (
        <div className="mt-3 flex overflow-x-auto rounded-lg border border-border bg-surface-2 p-0.5 sm:inline-flex">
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
      )}

      {error && <p className="mt-4 rounded-lg bg-error-tint px-4 py-3 text-sm text-error">{error}</p>}

      <div className="mt-5 space-y-3">
        {quotes === null && Array.from({ length: 3 }, (_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl border border-border bg-surface" />)}
        {quotes?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border px-4 py-14 text-center text-muted">
            {search ? "Nothing matches. Check the code or number and try again." : view === "taps" ? "No WhatsApp taps yet." : filter === "new" ? "No new leads. You're all caught up." : "Nothing here."}
          </p>
        )}
        {quotes?.map((q) =>
          q.phone == null ? (
            <TapCard key={q.id} tap={q} onContact={addContact} onDelete={isAdmin ? () => void remove(q) : undefined} />
          ) : (
            <LeadCard
              key={q.id}
              lead={q}
              team={data?.team ?? []}
              me={data?.me ?? null}
              leadsFromPhone={q.phone && !customer ? (data?.perPhone?.[q.phone] ?? 1) : 1}
              onCustomer={() => {
                clearSearch();
                setView("leads");
                setCustomer(q.phone);
              }}
              onUpdate={update}
              onDelete={isAdmin ? () => void remove(q) : undefined}
            />
          ),
        )}
      </div>
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
        on ? "border-foreground bg-foreground text-background" : "border-border bg-surface text-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function SourceBadge({ source }: { source: Source }) {
  const s = SOURCES[source] ?? SOURCES.form;
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.style}`}>{s.label}</span>;
}

function DeleteButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Delete lead"
      title="Delete lead"
      className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-muted transition-colors hover:border-error hover:bg-error-tint hover:text-error"
    >
      <Trash2 className="size-4" aria-hidden />
    </button>
  );
}

function LeadCard({
  lead: q,
  team,
  me,
  leadsFromPhone,
  onCustomer,
  onUpdate,
  onDelete,
}: {
  lead: Lead;
  team: Member[];
  me: number | null;
  leadsFromPhone: number;
  onCustomer: () => void;
  onUpdate: (id: string, patch: Patch) => Promise<void>;
  onDelete?: () => void;
}) {
  const [notes, setNotes] = useState(q.adminNotes ?? "");
  const [noteState, setNoteState] = useState<"idle" | "saving" | "saved">("idle");
  const [busy, setBusy] = useState(false);
  const d = q.details ?? {};
  const first = q.name?.split(" ")[0];

  const waText = `Hi${first ? ` ${first}` : ""}, this is Digibuggy about ${d.buildName ? `the ${d.buildName}` : "the PC"} you were looking at.`;
  const waLink = q.phone ? `https://wa.me/${q.phone.replace(/\D/g, "")}?text=${encodeURIComponent(waText)}` : null;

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

  async function change(patch: Patch, failure: string) {
    setBusy(true);
    try {
      await onUpdate(q.id, patch);
    } catch (err) {
      toast.error(failure, err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  const facts: [string, string | null][] =
    q.source === "form"
      ? [
          ["For", q.useCase ? quoteUseLabel(q.useCase) : null],
          ["Budget", q.budget],
          ["Also needs", q.extras.length ? q.extras.join(", ") : null],
          ["When", q.timeline],
        ]
      : q.source === "consultation"
        ? [
          ["Paid by UPI", d.paidRupees ? rupees(d.paidRupees) : null],
          ["UPI reference", d.utr ?? null],
          ["Assigned", team.find((m) => m.id === q.assignedTo)?.name ?? null],
        ]
        : [
          ["Build", d.buildName ?? null],
          ["Total", d.totalRupees ? `${rupees(d.totalRupees)}${d.priceIsLive === false ? " (listed)" : ""}` : null],
          [q.source === "chat" ? "Budget" : "Quotation", q.source === "chat" ? (d.budgetRupees ? rupees(d.budgetRupees) : null) : (d.quotationId ?? null)],
          ["Assigned", team.find((m) => m.id === q.assignedTo)?.name ?? null],
        ];

  return (
    <article className={`rounded-2xl border bg-surface p-4 sm:p-5 ${q.hot ? "border-accent/60" : "border-border"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tabular-nums">{q.name ?? (q.phone ? displayPhone(q.phone) : "No name given")}</h2>
            <SourceBadge source={q.source} />
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[q.status]}`}>{STATUSES.find((s) => s.id === q.status)?.label}</span>
            {d.ref && <RefChip value={d.ref} />}
          </div>
          <p className="mt-0.5 text-sm text-dim">
            {when(q.createdAt)}
            {(q.source === "form" || q.source === "callback") && ` · prefers ${q.contactVia === "call" ? "a call" : "WhatsApp"}`}
          </p>
          {leadsFromPhone > 1 && (
            <button type="button" onClick={onCustomer} className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-accent-tint px-2.5 py-1 text-xs font-semibold text-accent-text hover:underline">
              <UserRound className="size-3.5" aria-hidden /> Returning customer · {leadsFromPhone} leads from this number
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            aria-pressed={q.hot}
            onClick={() => void change({ hot: !q.hot }, "Couldn't change the hot flag")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${
              q.hot ? "border-accent bg-accent text-accent-ink" : "border-border text-muted hover:text-foreground"
            }`}
          >
            <Flame className="size-4" aria-hidden /> {q.hot ? "Hot" : "Mark hot"}
          </button>
          {onDelete && <DeleteButton onClick={onDelete} />}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:flex sm:flex-wrap">
        {q.phone && (
          <a href={`tel:${q.phone}`} className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium tabular-nums">
            <Phone className="size-3.5" aria-hidden /> {displayPhone(q.phone)}
          </a>
        )}
        {waLink && (
          <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium">
            <WhatsAppIcon className="size-3.5" /> WhatsApp
          </a>
        )}
        {q.email && (
          <a href={`mailto:${q.email}`} className="btn-secondary inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium">
            <Mail className="size-3.5 shrink-0" aria-hidden /> <span className="truncate">{q.email}</span>
          </a>
        )}
        {d.link && (
          <a href={d.link} target="_blank" rel="noopener noreferrer" className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium">
            <ExternalLink className="size-3.5" aria-hidden /> Open build
          </a>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-dim">{label}</dt>
            <dd className={`break-words ${value ? "font-medium" : "text-dim"}`}>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>

      {q.source === "consultation" && (
        <p className="mt-4 rounded-xl bg-warn-tint px-3.5 py-3 text-sm text-warn">
          The customer typed this reference. Find it in the Kotak statement before the call.
        </p>
      )}

      {d.summary && <p className="mt-4 rounded-xl bg-surface-2 px-3.5 py-3 text-sm whitespace-pre-wrap">{d.summary}</p>}
      {q.message && (
        <div className="mt-4 rounded-xl bg-surface-2 px-3.5 py-3 text-sm">
          {q.source !== "form" && <p className="text-xs font-semibold text-dim">Their note</p>}
          <p className="whitespace-pre-wrap">{q.message}</p>
        </div>
      )}

      {d.text && <SentText text={d.text} />}

      {d.items && d.items.length > 0 && (
        <details className="mt-4 rounded-xl border border-border px-3.5 py-2.5 text-sm">
          <summary className="cursor-pointer font-medium">Parts ({d.items.length})</summary>
          <ul className="mt-2 space-y-1 text-muted">
            {d.items.map((item) => (
              <li key={item} className="break-words">
                {item}
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-xs text-dim">Status</span>
          <select
            value={q.status}
            disabled={busy}
            onChange={(e) => void change({ status: e.target.value as Status }, "Couldn't change status")}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm outline-none focus:border-accent"
          >
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-dim">Salesperson</span>
          <select
            value={q.assignedTo ?? ""}
            disabled={busy}
            onChange={(e) => void change({ assignedTo: e.target.value ? Number(e.target.value) : null }, "Couldn't assign")}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="">Not assigned</option>
            {team.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.id === me ? " (you)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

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
          placeholder="What was quoted, follow-up date…"
          className="mt-1 w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </label>
    </article>
  );
}

function RefChip({ value }: { value: string }) {
  return <span className="rounded-md border border-border px-1.5 py-0.5 font-mono text-[11px] font-semibold">{value}</span>;
}

function SentText({ text }: { text: string }) {
  return (
    <details className="mt-3 rounded-xl bg-surface-2 px-3.5 py-2.5 text-sm">
      <summary className="cursor-pointer font-medium">WhatsApp message we prepared for them</summary>
      <p className="mt-2 break-words whitespace-pre-wrap text-muted">{text}</p>
    </details>
  );
}

function TapCard({ tap, onContact, onDelete }: { tap: Lead; onContact: (tap: Lead, phone: string, name: string) => Promise<void>; onDelete?: () => void }) {
  const d = tap.details ?? {};
  const known = d.contact;
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(known ? displayPhone(known.phone) : "");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-base outline-none focus:border-accent sm:text-sm";

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onContact(tap, phone.replace(/[^\d+]/g, ""), name.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the number");
      setBusy(false);
    }
  }

  return (
    <article className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="min-w-0 font-semibold break-words">{d.buildName ?? (d.page === "/" ? "Home page" : (d.page ?? "Website"))}</p>
          {d.ref && <RefChip value={d.ref} />}
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm text-dim">{when(tap.createdAt)}</p>
          {onDelete && <DeleteButton onClick={onDelete} />}
        </div>
      </div>
      {d.buildName && d.page && <p className="mt-0.5 text-sm break-all text-muted">From {d.page}</p>}

      {known && (
        <div className="mt-3">
          <p className="text-xs text-dim">Details they gave earlier for a quotation</p>
          <div className="mt-1.5 grid grid-cols-1 gap-2 text-sm sm:flex sm:flex-wrap">
            <a href={`tel:${known.phone}`} className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium tabular-nums">
              <Phone className="size-3.5" aria-hidden /> {displayPhone(known.phone)}
            </a>
            <a
              href={`https://wa.me/${known.phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium"
            >
              <WhatsAppIcon className="size-3.5" /> WhatsApp
            </a>
            {known.email && (
              <a href={`mailto:${known.email}`} className="btn-secondary inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-medium">
                <Mail className="size-3.5 shrink-0" aria-hidden /> <span className="truncate">{known.email}</span>
              </a>
            )}
          </div>
        </div>
      )}

      {d.text && <SentText text={d.text} />}

      {open ? (
        <form onSubmit={save} className="mt-3 rounded-xl border border-border p-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-xs text-dim">Number from the WhatsApp chat</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="off" required className={input} />
            </label>
            <label className="block text-sm">
              <span className="text-xs text-dim">Name (optional)</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="off" className={input} />
            </label>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm text-error">
              {error}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={busy} className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-70">
              {busy ? "Saving…" : "Add to leads"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-foreground">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="btn-secondary mt-3 w-full rounded-lg px-3.5 py-2 text-sm font-medium sm:w-auto">
          {known ? "Add to leads" : "They messaged us, add their number"}
        </button>
      )}
    </article>
  );
}
