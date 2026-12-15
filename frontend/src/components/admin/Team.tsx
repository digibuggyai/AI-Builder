"use client";

import { Check, Copy, RefreshCw, ShieldCheck, ShieldOff, UserPlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { type Staff, type StaffRole, call, post, when } from "./api";
import { FIELD } from "./StaffLogin";

type Member = {
  id: number;
  email: string;
  name: string | null;
  role: StaffRole;
  totpEnabled: boolean;
  mustChangePassword: boolean;
  passwordExpiresAt: string | null;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};

type Activity = { id: number; email: string; event: string; detail: string | null; by: string | null; ip: string | null; createdAt: string };

const ROLE_HELP: Record<StaffRole, string> = {
  admin: "Everything, including prices and the team",
  sales: "Quote requests only",
};

function TempPassword({ email, password, onDone }: { email: string; password: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="rounded-2xl border border-accent/40 bg-accent-tint p-5">
      <p className="text-sm">
        Temporary password for <strong>{email}</strong>. It&apos;s shown only now and expires in 72 hours. Send it to them privately, then they sign in at{" "}
        <span className="font-semibold">/admin</span>, set up 2FA and choose their own password.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="rounded-lg border border-border bg-surface px-3 py-2 font-mono text-base font-semibold tracking-wide select-all">{password}</code>
        <button onClick={copy} className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium">
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? "Copied" : "Copy"}
        </button>
        <button onClick={onDone} className="ml-auto text-sm text-muted hover:text-foreground">
          Done
        </button>
      </div>
    </div>
  );
}

function status(m: Member) {
  if (m.lockedUntil) return { label: `Locked until ${when(m.lockedUntil)}`, style: "bg-error-tint text-error" };
  if (m.mustChangePassword && m.passwordExpiresAt && new Date(m.passwordExpiresAt).getTime() < Date.now())
    return { label: "Temporary password expired", style: "bg-warn-tint text-warn" };
  if (m.mustChangePassword) return { label: "Hasn't signed in yet", style: "bg-surface-2 text-muted" };
  if (!m.totpEnabled) return { label: "2FA not set up", style: "bg-warn-tint text-warn" };
  return { label: "Active", style: "bg-ok-tint text-ok" };
}

export function Team({ token, me }: { token: string; me: Staff }) {
  const [staff, setStaff] = useState<Member[] | null>(null);
  const [activity, setActivity] = useState<Activity[] | null>(null);
  const [error, setError] = useState("");
  const [issued, setIssued] = useState<{ email: string; password: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<number | "add" | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const [s, a] = await Promise.all([
        call<{ staff: Member[] }>(token, "/admin/staff"),
        call<{ activity: Activity[] }>(token, "/admin/activity"),
      ]);
      setStaff(s.staff);
      setActivity(a.activity);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load the team");
    }
  }, [token]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy("add");
    try {
      const r = await post<{ user: Member; password: string }>(token, "/admin/staff", { email: f.get("email"), name: f.get("name"), role: f.get("role") });
      setIssued({ email: r.user.email, password: r.password });
      setAdding(false);
      form.reset();
      void load();
    } catch (err) {
      toast.error("Couldn't add them", err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(null);
    }
  }

  async function action(m: Member, kind: "new-password" | "reset-2fa" | "remove") {
    const question = {
      "new-password": `Give ${m.email} a new temporary password? Their current password stops working and they're signed out.`,
      "reset-2fa": `Reset 2FA for ${m.email}? They'll scan a new QR code at their next sign-in. Use this if they lost their phone.`,
      remove: `Remove ${m.email}? They lose access straight away.`,
    }[kind];
    if (!window.confirm(question)) return;
    setBusy(m.id);
    try {
      if (kind === "remove") {
        await call(token, `/admin/staff/${m.id}`, { method: "DELETE" });
        toast.success("Removed", m.email);
      } else if (kind === "reset-2fa") {
        await post(token, `/admin/staff/${m.id}/reset-2fa`, {});
        toast.success("2FA reset", `${m.email} will set it up again at their next sign-in.`);
      } else {
        const r = await post<{ password: string }>(token, `/admin/staff/${m.id}/new-password`, {});
        setIssued({ email: m.email, password: r.password });
      }
      void load();
    } catch (err) {
      toast.error("That didn't work", err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Team</h1>
          <p className="mt-1 text-sm text-muted">Everyone who can sign in to this admin. Two-step sign in is required for all.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => void load()} className="btn-secondary inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium">
            <RefreshCw className="size-4" aria-hidden /> Refresh
          </button>
          <button onClick={() => setAdding((a) => !a)} className="btn-primary inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold">
            <UserPlus className="size-4" aria-hidden /> Add someone
          </button>
        </div>
      </div>

      {error && <p className="mt-4 rounded-lg bg-error-tint px-4 py-3 text-sm text-error">{error}</p>}

      <div className="mt-5 space-y-4">
        {issued && <TempPassword {...issued} onDone={() => setIssued(null)} />}

        {adding && (
          <form onSubmit={add} className="grid gap-3 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">Email</span>
              <input name="email" type="email" required autoComplete="off" className={FIELD} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">Name (optional)</span>
              <input name="name" maxLength={120} autoComplete="off" className={FIELD} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">Access</span>
              <select name="role" defaultValue="sales" className={FIELD}>
                <option value="sales">Sales: {ROLE_HELP.sales}</option>
                <option value="admin">Admin: {ROLE_HELP.admin}</option>
              </select>
            </label>
            <button disabled={busy === "add"} className="btn-primary rounded-lg px-4 py-2.5 text-sm font-semibold">
              {busy === "add" ? "Adding…" : "Add"}
            </button>
          </form>
        )}

        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          {staff === null && <div className="h-32 animate-pulse" />}
          <ul className="divide-y divide-border">
            {staff?.map((m) => {
              const s = status(m);
              const self = m.id === me.id;
              return (
                <li key={m.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {m.name ?? m.email}
                      {self && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
                    </p>
                    <p className="truncate text-sm text-muted">
                      {m.name ? `${m.email} · ` : ""}
                      {m.role === "admin" ? "Admin" : "Sales"} · last sign-in {when(m.lastLoginAt)}
                    </p>
                  </div>
                  <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.style}`}>
                    {m.totpEnabled ? <ShieldCheck className="size-3.5" aria-hidden /> : <ShieldOff className="size-3.5" aria-hidden />}
                    {s.label}
                  </span>
                  {!self && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <button disabled={busy === m.id} onClick={() => action(m, "new-password")} className="text-muted hover:text-foreground">
                        New password
                      </button>
                      <button disabled={busy === m.id} onClick={() => action(m, "reset-2fa")} className="text-muted hover:text-foreground">
                        Reset 2FA
                      </button>
                      <button disabled={busy === m.id} onClick={() => action(m, "remove")} className="text-error hover:underline">
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <section>
          <h2 className="mt-8 font-display text-lg font-bold tracking-tight">Sign-in activity</h2>
          <p className="mt-1 text-sm text-muted">The last 200 sign-ins, failed attempts and account changes.</p>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">When</th>
                  <th className="px-4 py-2.5 font-medium">Account</th>
                  <th className="px-4 py-2.5 font-medium">What happened</th>
                  <th className="px-4 py-2.5 font-medium">By</th>
                  <th className="px-4 py-2.5 font-medium">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {activity?.map((a) => {
                  const bad = /failed|locked/i.test(a.event);
                  return (
                    <tr key={a.id}>
                      <td className="px-4 py-2 whitespace-nowrap text-muted tabular-nums">{when(a.createdAt)}</td>
                      <td className="px-4 py-2">{a.email}</td>
                      <td className={`px-4 py-2 ${bad ? "text-error" : ""}`}>
                        {a.event}
                        {a.detail && <span className="text-muted"> · {a.detail}</span>}
                      </td>
                      <td className="px-4 py-2 text-muted">{a.by ?? "themselves"}</td>
                      <td className="px-4 py-2 font-mono text-xs text-dim">{a.ip ?? "—"}</td>
                    </tr>
                  );
                })}
                {activity?.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted">
                      Nothing yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
