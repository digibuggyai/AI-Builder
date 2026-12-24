"use client";

import { Check, Copy, RefreshCw, ShieldCheck, ShieldOff } from "lucide-react";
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
type Issued = { email: string; password: string };

const ROLES: { id: StaffRole; label: string; help: string }[] = [
  { id: "admin", label: "Admin", help: "Everything: quote requests, prices and stock, users." },
  { id: "sales", label: "Sales", help: "Leads only. New leads are shared out between sales staff." },
];

const roleLabel = (role: StaffRole) => ROLES.find((r) => r.id === role)!.label;
const message = (err: unknown) => (err instanceof Error ? err.message : undefined);

function LoginDetails({ email, password, onDone }: Issued & { onDone: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const details = `Digibuggy admin\n${window.location.origin}/admin\nEmail: ${email}\nTemporary password: ${password}\nIt works for 72 hours. Keep your phone ready to scan a QR code.`;
    try {
      await navigator.clipboard.writeText(details);
      setCopied(true);
    } catch {
      toast.error("Couldn't copy", "Select the password and copy it yourself.");
    }
  }

  return (
    <div role="status" className="rounded-2xl border border-accent/40 bg-accent-tint p-5">
      <p className="font-semibold break-all">Login details for {email}</p>
      <p className="mt-1 text-sm text-muted">Send these privately, not in a group chat. The password is shown only now and works for 72 hours.</p>
      <p className="mt-3 rounded-lg border border-border bg-surface px-3 py-2.5 text-center text-lg font-semibold tracking-wide select-all">{password}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={copy} className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium">
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? "Copied" : "Copy login details"}
        </button>
        <button type="button" onClick={onDone} className="text-sm text-muted hover:text-foreground">
          I&apos;ve shared it, hide
        </button>
      </div>
    </div>
  );
}

function status(m: Member) {
  if (m.lockedUntil) return { label: `Locked until ${when(m.lockedUntil)}`, style: "bg-error-tint text-error" };
  if (m.mustChangePassword && m.passwordExpiresAt && new Date(m.passwordExpiresAt).getTime() < Date.now())
    return { label: "Temporary password expired", style: "bg-warn-tint text-warn" };
  if (m.mustChangePassword) return { label: "Temporary password", style: "bg-warn-tint text-warn" };
  if (!m.totpEnabled) return { label: "2FA not set up", style: "bg-warn-tint text-warn" };
  return { label: "2FA on", style: "bg-ok-tint text-ok" };
}

export function Users({ token, me }: { token: string; me: Staff }) {
  const [staff, setStaff] = useState<Member[] | null>(null);
  const [activity, setActivity] = useState<Activity[] | null>(null);
  const [error, setError] = useState("");
  const [issued, setIssued] = useState<Issued | null>(null);
  const [busy, setBusy] = useState<number | "add" | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const [s, a] = await Promise.all([call<{ staff: Member[] }>(token, "/admin/staff"), call<{ activity: Activity[] }>(token, "/admin/activity")]);
      setStaff(s.staff);
      setActivity(a.activity);
    } catch (err) {
      setError(message(err) ?? "Couldn't load the users");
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
      form.reset();
      toast.success(`${roleLabel(r.user.role)} account created`, r.user.email);
      void load();
    } catch (err) {
      toast.error("Couldn't create the account", message(err));
    } finally {
      setBusy(null);
    }
  }

  async function run(m: Member, question: string, fn: () => Promise<void>) {
    if (!window.confirm(question)) return;
    setBusy(m.id);
    try {
      await fn();
      void load();
    } catch (err) {
      toast.error("That didn't work", message(err));
    } finally {
      setBusy(null);
    }
  }

  const changeRole = (m: Member, role: StaffRole) =>
    run(
      m,
      role === "admin"
        ? `Make ${m.email} an admin? They can change prices and add or remove users, including you. They'll need to sign in again.`
        : `Change ${m.email} to Sales? They'll only see quote requests, and they'll need to sign in again.`,
      async () => {
        await call(token, `/admin/staff/${m.id}`, { method: "PATCH", body: JSON.stringify({ role }) });
        toast.success(`Now ${role === "admin" ? "an admin" : "in sales"}`, m.email);
      },
    );

  const newPassword = (m: Member) =>
    run(m, `Give ${m.email} a new temporary password? Their current password stops working and they're signed out everywhere. Their 2FA stays as it is.`, async () => {
      const r = await post<{ password: string }>(token, `/admin/staff/${m.id}/new-password`, {});
      setIssued({ email: m.email, password: r.password });
    });

  const resetTwoFactor = (m: Member) =>
    run(m, `Reset 2FA for ${m.email}? They're unlocked, signed out everywhere, and scan a new QR code at their next sign-in.`, async () => {
      await post(token, `/admin/staff/${m.id}/reset-2fa`, {});
      toast.success("2FA reset", `${m.email} sets it up again at their next sign-in.`);
    });

  const remove = (m: Member) =>
    run(m, `Remove ${m.email}? They lose access straight away.`, async () => {
      await call(token, `/admin/staff/${m.id}`, { method: "DELETE" });
      setIssued((i) => (i?.email === m.email ? null : i));
      toast.success("Account removed", m.email);
    });

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Users</h1>
          <p className="mt-1 text-sm text-muted">Everyone who can sign in here. Two-step sign in is required for all of them.</p>
        </div>
        <button onClick={() => void load()} className="btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium">
          <RefreshCw className="size-4" aria-hidden /> Refresh
        </button>
      </div>

      {error && <p className="mt-4 rounded-lg bg-error-tint px-4 py-3 text-sm text-error">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-4 lg:order-last">
          {issued && <LoginDetails key={issued.password} {...issued} onDone={() => setIssued(null)} />}
          <form onSubmit={add} className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-lg font-bold tracking-tight">Add a user</h2>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-sm text-muted">Email</span>
                <input name="email" type="email" required autoComplete="off" className={FIELD} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm text-muted">Name (optional)</span>
                <input name="name" maxLength={120} autoComplete="off" className={FIELD} />
              </label>
              <fieldset>
                <legend className="mb-1.5 text-sm text-muted">Access</legend>
                <div className="space-y-2">
                  {ROLES.map((r) => (
                    <label
                      key={r.id}
                      className="flex cursor-pointer items-start gap-3 rounded-lg border border-border px-3 py-2.5 has-checked:border-accent has-checked:bg-accent-tint"
                    >
                      <input type="radio" name="role" value={r.id} defaultChecked={r.id === "sales"} className="mt-1 accent-accent" />
                      <span className="text-sm">
                        <span className="block font-semibold">{r.label}</span>
                        <span className="text-muted">{r.help}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <button disabled={busy === "add"} className="btn-primary mt-4 w-full rounded-lg px-4 py-2.5 text-sm font-semibold">
              {busy === "add" ? "Creating…" : "Create account"}
            </button>
            <p className="mt-3 text-xs text-muted">You get a temporary password to send them. At first sign-in they set up 2FA and choose their own.</p>
          </form>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          {staff === null && !error && <div className="h-32 animate-pulse" />}
          <ul className="divide-y divide-border">
            {staff?.map((m) => {
              const s = status(m);
              const self = m.id === me.id;
              const waiting = busy === m.id;
              return (
                <li key={m.id} className={`p-4 ${waiting ? "opacity-60" : ""}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {m.name ?? m.email}
                        {self && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
                      </p>
                      {m.name && <p className="truncate text-sm text-muted">{m.email}</p>}
                    </div>
                    {self ? (
                      <span className="shrink-0 rounded-lg bg-surface-2 px-3 py-1.5 text-sm font-medium">{roleLabel(m.role)}</span>
                    ) : (
                      <select
                        value={m.role}
                        disabled={waiting}
                        onChange={(e) => void changeRole(m, e.target.value as StaffRole)}
                        aria-label={`Access for ${m.email}`}
                        className="shrink-0 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm font-medium outline-none focus:border-accent"
                      >
                        {ROLES.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.style}`}>
                      {m.totpEnabled ? <ShieldCheck className="size-3.5" aria-hidden /> : <ShieldOff className="size-3.5" aria-hidden />}
                      {s.label}
                    </span>
                    <span className="text-xs text-muted">{m.lastLoginAt ? `Last sign-in ${when(m.lastLoginAt)}` : "Never signed in"}</span>
                    {!self && (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 sm:ml-auto">
                        <button disabled={waiting} onClick={() => void newPassword(m)} className="text-muted hover:text-foreground">
                          New password
                        </button>
                        {(m.totpEnabled || m.lockedUntil) && (
                          <button disabled={waiting} onClick={() => void resetTwoFactor(m)} className="text-muted hover:text-foreground">
                            Reset 2FA
                          </button>
                        )}
                        <button disabled={waiting} onClick={() => void remove(m)} className="text-error hover:underline">
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-lg font-bold tracking-tight">Sign-in activity</h2>
        <p className="mt-1 text-sm text-muted">The last 200 sign-ins, failed attempts and account changes.</p>
        <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-surface text-sm md:hidden">
          {activity?.map((a) => {
            const bad = /failed|locked/i.test(a.event);
            return (
              <li key={a.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className={`font-medium ${bad ? "text-error" : ""}`}>{a.event}</p>
                  <p className="shrink-0 text-xs text-muted tabular-nums">{when(a.createdAt)}</p>
                </div>
                <p className="mt-0.5 break-all text-muted">{a.email}</p>
                {a.detail && <p className="mt-0.5 text-muted">{a.detail}</p>}
                <p className="mt-1 text-xs text-dim">
                  By {a.by ?? "themselves"} · <span className="font-mono">{a.ip ?? "—"}</span>
                </p>
              </li>
            );
          })}
          {activity?.length === 0 && <li className="px-4 py-8 text-center text-muted">Nothing yet.</li>}
        </ul>
        <div className="mt-3 hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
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
  );
}
