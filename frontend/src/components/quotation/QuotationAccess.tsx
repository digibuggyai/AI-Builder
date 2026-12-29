"use client";

import { ArrowLeft, ArrowRight, Download, FileText, LoaderCircle, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { cleanEmail, cleanMobile, CONTACT_COOKIE, MOBILE_HINT, sendLead, type Contact, type LeadDetails } from "@/lib/leads";

const DAYS = 30;

function saveContact(contact: Contact | null) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const value = contact ? encodeURIComponent(JSON.stringify(contact)) : "";
  const age = contact ? DAYS * 24 * 60 * 60 : 0;
  document.cookie = `${CONTACT_COOKIE}=${value}; Max-Age=${age}; Path=/; SameSite=Lax${secure}`;
}

const field =
  "mt-1.5 w-full rounded-xl border bg-background px-3.5 py-3 text-base outline-none transition-colors placeholder:text-dim focus:border-foreground sm:text-sm";

export function ContactGate({ title, details, backHref, backLabel }: { title: string; details: LeadDetails; backHref: string; backLabel: string }) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ phone?: string; email?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const mobile = cleanMobile(phone);
    const mail = cleanEmail(email);
    const next = { phone: mobile ? undefined : MOBILE_HINT, email: mail ? undefined : "Enter a valid email" };
    if (next.phone || next.email) {
      setErrors(next);
      (next.phone ? phoneRef : emailRef).current?.focus();
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await sendLead({
        source: "quotation",
        phone: mobile!,
        email: mail!,
        note: note.trim() || undefined,
        details: { ...details, page: window.location.pathname, link: window.location.href },
      });
      saveContact({ phone: mobile!, email: mail! });
      sessionStorage.setItem(`lead:${details.buildId ?? window.location.href}`, "1");
      router.refresh();
    } catch (err) {
      setBusy(false);
      setErrors({ form: err instanceof Error ? err.message : "We couldn't save your details. Try again." });
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 pt-6 pb-20 sm:pt-10">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> {backLabel}
      </Link>

      <div className="mt-4 overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_24px_60px_-30px_rgb(0_35_76/0.45)]">
        <div className="relative bg-navy px-5 py-6 text-white sm:px-7">
          <div aria-hidden className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-gold/20 blur-3xl" />
          <span className="relative grid size-11 place-items-center rounded-2xl bg-gold text-navy">
            <FileText className="size-5" aria-hidden />
          </span>
          <h1 className="relative mt-4 font-display text-2xl leading-tight font-bold tracking-tight">
            Your quotation for <span className="text-gold">{title}</span>
          </h1>
          <p className="relative mt-1.5 text-sm text-[#d5dde8]">Tell us where to reach you and it opens right away, ready to download.</p>
        </div>

        <form onSubmit={submit} noValidate className="space-y-4 px-5 py-6 sm:px-7">
          <label className="block text-sm font-medium">
            Mobile number
            <input
              ref={phoneRef}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setErrors((x) => ({ ...x, phone: undefined }));
              }}
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="98XXXXXXXX"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "gate-phone-error" : undefined}
              className={`${field} ${errors.phone ? "border-error" : "border-border"}`}
            />
            {errors.phone && (
              <span id="gate-phone-error" className="mt-1 block text-xs font-normal text-error">
                {errors.phone}
              </span>
            )}
          </label>

          <label className="block text-sm font-medium">
            Email
            <input
              ref={emailRef}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((x) => ({ ...x, email: undefined }));
              }}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "gate-email-error" : undefined}
              className={`${field} ${errors.email ? "border-error" : "border-border"}`}
            />
            {errors.email && (
              <span id="gate-email-error" className="mt-1 block text-xs font-normal text-error">
                {errors.email}
              </span>
            )}
          </label>

          <label className="block text-sm font-medium">
            Note <span className="font-normal text-muted">(optional)</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 500))}
              rows={3}
              placeholder="Anything we should know? A part to swap, a deadline…"
              className={`${field} resize-none border-border`}
            />
          </label>

          {errors.form && (
            <p role="alert" className="rounded-xl bg-error-tint px-3.5 py-2.5 text-sm text-error">
              {errors.form}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-primary group inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-display font-bold disabled:opacity-70"
          >
            {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
            Show my quotation
            {!busy && <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />}
          </button>

          <p className="flex items-start gap-2 text-xs text-muted">
            <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            We use these to share this quotation and follow up with you, including when you message us on WhatsApp. No spam.
          </p>
        </form>
      </div>
    </div>
  );
}

export function LeadPing({ contact, details }: { contact: Contact; details: LeadDetails }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    const key = `lead:${details.buildId ?? window.location.href}`;
    const already = sessionStorage.getItem(key) === "2";
    if (already) return;
    void sendLead({ source: "quotation", phone: contact.phone, email: contact.email, details: { ...details, page: window.location.pathname, link: window.location.href } })
      .then(() => sessionStorage.setItem(key, "2"))
      .catch(() => {});
  }, [contact, details]);
  return null;
}

export function DownloadPdf() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-semibold">
      <Download className="size-4" aria-hidden /> Download PDF
    </button>
  );
}

export function ChangeContact({ phone }: { phone: string }) {
  const router = useRouter();
  return (
    <p className="text-sm text-muted">
      For <span className="font-medium text-foreground tabular-nums">+91 {phone.replace(/(\d{5})(\d{5})/, "$1 $2")}</span> ·{" "}
      <button
        type="button"
        onClick={() => {
          saveContact(null);
          router.refresh();
        }}
        className="font-medium text-accent-text underline-offset-2 hover:underline"
      >
        Not you? Change details
      </button>
    </p>
  );
}
