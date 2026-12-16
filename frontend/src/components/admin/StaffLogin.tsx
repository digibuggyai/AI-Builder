"use client";

import { Check, Copy, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { ApiError, type Staff, post } from "./api";

export const FIELD = "w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent";
export const PASSWORD_HELP = "At least 12 characters with letters and numbers. Avoid common words and your email name.";

export function PasswordInput({ name, autoComplete, minLength }: { name: string; autoComplete: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input name={name} type={show ? "text" : "password"} required minLength={minLength} autoComplete={autoComplete} className={`${FIELD} pr-11`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-md text-dim hover:bg-surface-2 hover:text-foreground"
      >
        {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </span>
  );
}

export function RecoveryCodes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div>
      <ol className="grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-xl border border-border bg-surface-2 p-4 font-mono text-sm tracking-wide tabular-nums">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <button type="button" onClick={copy} className="btn-secondary mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium">
        {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />} {copied ? "Copied" : "Copy codes"}
      </button>
    </div>
  );
}

type Step = "credentials" | "totp" | "setup" | "codes" | "password";
type Result = { step: "totp" | "setup" | "password" | "done"; ticket?: string; qr?: string; secret?: string; token?: string; user?: Staff; recoveryCodes?: string[] };

export function StaffLogin({ onSignedIn, expired }: { onSignedIn: (token: string, user: Staff) => void; expired: boolean }) {
  const [step, setStep] = useState<Step>("credentials");
  const [ticket, setTicket] = useState("");
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [after, setAfter] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function route(result: Result) {
    setTicket(result.ticket ?? "");
    if (result.recoveryCodes) {
      setCodes(result.recoveryCodes);
      setAfter({ ...result, recoveryCodes: undefined });
      setStep("codes");
      return;
    }
    if (result.step === "done") return onSignedIn(result.token!, result.user!);
    if (result.step === "setup") setSetup({ qr: result.qr!, secret: result.secret! });
    setStep(result.step);
  }

  const run = (fn: (f: FormData) => Promise<Result>) => async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      route(await fn(f));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      if (err instanceof ApiError && err.status === 401 && /start again/i.test(err.message)) setStep("credentials");
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setStep("credentials");
    setTicket("");
    setSetup(null);
    setError("");
  };

  const codeField = (allowRecovery: boolean) => (
    <label className="mt-6 block">
      <span className="mb-1.5 block text-sm text-muted">{allowRecovery ? "6-digit code (or a recovery code)" : "6-digit code from the app"}</span>
      <input
        name="code"
        required
        autoFocus
        inputMode={allowRecovery ? "text" : "numeric"}
        autoComplete="one-time-code"
        maxLength={allowRecovery ? 11 : 6}
        className={`${FIELD} text-center font-mono text-lg tracking-[0.3em]`}
      />
    </label>
  );

  const errorLine = error && (
    <p role="alert" className="mt-3 text-sm text-error">
      {error}
    </p>
  );

  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <div className="rounded-2xl border border-border bg-surface p-7 shadow-sm">
        {step === "credentials" && (
          <form onSubmit={run((f) => post<Result>(null, "/auth/login", { email: f.get("email"), password: f.get("password") }))}>
            <h1 className="font-display text-2xl font-bold tracking-tight">Staff sign in</h1>
            <p className="mt-1 text-sm text-muted">Quote requests, prices and stock.</p>
            {expired && !error && <p className="mt-4 rounded-lg bg-surface-2 px-3 py-2 text-sm text-muted">Your session ended. Please sign in again.</p>}
            <label className="mt-6 block">
              <span className="mb-1.5 block text-sm text-muted">Email</span>
              <input name="email" type="email" required autoComplete="username" className={FIELD} />
            </label>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-sm text-muted">Password</span>
              <PasswordInput name="password" autoComplete="current-password" />
            </label>
            {errorLine}
            <button disabled={busy} className="btn-primary mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold">
              {busy ? "Checking…" : "Continue"}
            </button>
          </form>
        )}

        {step === "totp" && (
          <form onSubmit={run((f) => post<Result>(null, "/auth/totp", { ticket, code: f.get("code") }))}>
            <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
              <ShieldCheck className="size-5 text-accent" aria-hidden /> Two-step sign in
            </h1>
            <p className="mt-1 text-sm text-muted">Open your authenticator app and enter the code for Digibuggy Admin. You&apos;ll stay signed in on this browser for 7 days.</p>
            {codeField(true)}
            {errorLine}
            <button disabled={busy} className="btn-primary mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold">
              {busy ? "Checking…" : "Sign in"}
            </button>
            <button type="button" onClick={restart} className="mt-3 w-full text-sm text-muted hover:text-foreground">
              Use a different account
            </button>
          </form>
        )}

        {step === "setup" && setup && (
          <form onSubmit={run((f) => post<Result>(null, "/auth/totp", { ticket, code: f.get("code") }))}>
            <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
              <ShieldCheck className="size-5 text-accent" aria-hidden /> Turn on two-step sign in
            </h1>
            <p className="mt-1 text-sm text-muted">
              Needed for every staff account. Scan this with Google Authenticator, Microsoft Authenticator or any authenticator app.
            </p>
            <img src={setup.qr} alt="QR code to add Digibuggy Admin to your authenticator app" width={200} height={200} className="mx-auto mt-5 rounded-lg bg-white p-2" />
            <p className="mt-3 text-center text-xs text-muted">Can&apos;t scan? Enter this key in the app:</p>
            <p className="mt-1 text-center font-mono text-sm font-semibold break-all select-all">{setup.secret}</p>
            {codeField(false)}
            {errorLine}
            <button disabled={busy} className="btn-primary mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold">
              {busy ? "Checking…" : "Confirm and turn on"}
            </button>
          </form>
        )}

        {step === "codes" && codes && (
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Save your recovery codes</h1>
            <p className="mt-1 mb-4 text-sm text-muted">
              If you lose your phone, each code signs you in once instead of the app code. They are shown only now, so keep them somewhere safe.
            </p>
            <RecoveryCodes codes={codes} />
            <button
              type="button"
              onClick={() => {
                setCodes(null);
                if (after) route(after);
              }}
              className="btn-primary mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold"
            >
              I have saved them
            </button>
          </div>
        )}

        {step === "password" && (
          <form
            onSubmit={run(async (f) => {
              if (f.get("password") !== f.get("confirm")) throw new Error("The two passwords do not match.");
              return post<Result>(null, "/auth/first-password", { ticket, password: f.get("password") });
            })}
          >
            <h1 className="font-display text-2xl font-bold tracking-tight">Choose your own password</h1>
            <p className="mt-1 text-sm text-muted">You signed in with a temporary password. {PASSWORD_HELP}</p>
            <label className="mt-6 block">
              <span className="mb-1.5 block text-sm text-muted">New password</span>
              <PasswordInput name="password" autoComplete="new-password" minLength={12} />
            </label>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-sm text-muted">Type it again</span>
              <PasswordInput name="confirm" autoComplete="new-password" minLength={12} />
            </label>
            {errorLine}
            <button disabled={busy} className="btn-primary mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold">
              {busy ? "Saving…" : "Save and sign in"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
