"use client";

import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "@/lib/toast";
import { type Staff, post } from "./api";
import { PASSWORD_HELP, PasswordInput, RecoveryCodes } from "./StaffLogin";

type Props = { token: string; user: Staff; onSession: (token: string, user: Staff) => void; onLogout: () => void };

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Account({ token, user, onSession, onLogout }: Props) {
  const [codes, setCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState<"" | "password" | "codes" | "logout">("");
  const [error, setError] = useState<{ where: string; message: string } | null>(null);

  const act = (where: "password" | "codes", fn: (f: FormData) => Promise<void>) => async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(where);
    setError(null);
    try {
      await fn(new FormData(form));
      form.reset();
    } catch (err) {
      setError({ where, message: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      setBusy("");
    }
  };

  async function logoutAll() {
    setBusy("logout");
    try {
      await post(token, "/auth/logout-all", {});
      toast.success("Signed out on every device");
      onLogout();
    } catch (err) {
      toast.error("Couldn't sign out everywhere", err instanceof Error ? err.message : undefined);
      setBusy("");
    }
  }

  const errorFor = (where: string) =>
    error?.where === where && (
      <p role="alert" className="mt-3 text-sm text-error">
        {error.message}
      </p>
    );

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-20">
      <div className="border-b border-border pb-5">
        <h1 className="font-display text-3xl font-bold tracking-tight">Your account</h1>
        <p className="mt-1 text-sm text-muted">
          {user.email} · {user.role === "admin" ? "Admin" : "Sales"} · two-step sign in is on
        </p>
      </div>

      <div className="mt-6 space-y-4">
        <Section icon={<KeyRound className="size-4 text-accent" aria-hidden />} title="Change password">
          <p className="mt-1 text-sm text-muted">{PASSWORD_HELP} Other devices will be signed out.</p>
          <form
            onSubmit={act("password", async (f) => {
              if (f.get("password") !== f.get("confirm")) throw new Error("The two new passwords do not match.");
              const r = await post<{ token: string; user: Staff }>(token, "/auth/password", { current: f.get("current"), password: f.get("password") });
              onSession(r.token, r.user);
              toast.success("Password changed");
            })}
            className="mt-4 grid gap-3 sm:grid-cols-3"
          >
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">Current password</span>
              <PasswordInput name="current" autoComplete="current-password" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">New password</span>
              <PasswordInput name="password" autoComplete="new-password" minLength={12} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">Type it again</span>
              <PasswordInput name="confirm" autoComplete="new-password" minLength={12} />
            </label>
            <div className="sm:col-span-3">
              {errorFor("password")}
              <button disabled={busy !== ""} className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold">
                {busy === "password" ? "Saving…" : "Change password"}
              </button>
            </div>
          </form>
        </Section>

        <Section icon={<ShieldCheck className="size-4 text-accent" aria-hidden />} title="Recovery codes">
          <p className="mt-1 text-sm text-muted">
            {user.recoveryCodesLeft} of 10 left. Making new ones cancels the old ones.
            {user.recoveryCodesLeft <= 3 && <strong className="text-warn"> Running low, make new ones.</strong>}
          </p>
          {codes ? (
            <div className="mt-4">
              <p className="mb-3 text-sm">Save these now. They won&apos;t be shown again.</p>
              <RecoveryCodes codes={codes} />
            </div>
          ) : (
            <form
              onSubmit={act("codes", async (f) => {
                const r = await post<{ recoveryCodes: string[] }>(token, "/auth/recovery-codes", { password: f.get("password") });
                setCodes(r.recoveryCodes);
                onSession(token, { ...user, recoveryCodesLeft: r.recoveryCodes.length });
              })}
              className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <label className="block sm:w-72">
                <span className="mb-1.5 block text-sm text-muted">Your password</span>
                <PasswordInput name="password" autoComplete="current-password" />
              </label>
              <button disabled={busy !== ""} className="btn-secondary rounded-lg px-4 py-2.5 text-sm font-medium">
                {busy === "codes" ? "Making…" : "Make new codes"}
              </button>
            </form>
          )}
          {errorFor("codes")}
        </Section>

        <Section icon={<LogOut className="size-4 text-accent" aria-hidden />} title="Sign out everywhere">
          <p className="mt-1 text-sm text-muted">Ends every session on every device, including this one. Use it if a phone or laptop is lost.</p>
          <button onClick={logoutAll} disabled={busy !== ""} className="btn-secondary mt-4 rounded-lg px-4 py-2 text-sm font-medium">
            {busy === "logout" ? "Signing out…" : "Sign out everywhere"}
          </button>
        </Section>
      </div>
    </div>
  );
}
