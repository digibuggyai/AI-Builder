"use client";

import { Check, Copy, LoaderCircle, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { cleanMobile, MOBILE_HINT, newRef, sendLead, withRef } from "@/lib/leads";
import { formatINR } from "@/lib/parts";
import { SITE, whatsappWith } from "@/lib/site";
import { UPI, cleanUtr, upiPayLink } from "@/lib/upi";

const AMOUNT = SITE.consultRupees;
const PAY_LINK = upiPayLink(AMOUNT, "PC consultation");
const field = "mt-1 w-full rounded-xl border bg-background px-3 py-2.5 text-base font-normal outline-none focus:border-foreground sm:text-sm";

type Values = { name: string; phone: string; utr: string };
type Errors = Partial<Record<keyof Values, string>> & { form?: string };

export function ConsultButton({ className, children }: { className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && <ConsultSheet onClose={() => setOpen(false)} />}
    </>
  );
}

function ConsultSheet({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [ref] = useState(newRef);
  const [values, setValues] = useState<Values>({ name: "", phone: "", utr: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"pay" | "sending" | "done">("pay");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const set = (key: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  const chatUrl = whatsappWith(
    withRef(
      `Hi Digibuggy, I'm ${values.name.trim()} (${values.phone.trim()}). I've paid ${formatINR(AMOUNT)} for the expert consultation.\n\nUPI reference: ${values.utr.replace(/\D/g, "")}\n\nWhen can we talk about my PC?`,
      ref,
    ),
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    const name = values.name.trim();
    const phone = cleanMobile(values.phone);
    const utr = cleanUtr(values.utr);
    const next: Errors = {
      utr: utr ? undefined : "Enter the 12-digit number from your UPI app",
      name: name.length >= 2 ? undefined : "Enter your name",
      phone: phone ? undefined : MOBILE_HINT,
    };
    const first = (["utr", "name", "phone"] as const).find((k) => next[k]);
    if (first) {
      setErrors(next);
      (form.current?.elements.namedItem(first) as HTMLInputElement | null)?.focus();
      return;
    }
    setErrors({});
    setState("sending");
    try {
      await sendLead({ source: "consultation", name, phone: phone!, details: { utr: utr!, paidRupees: AMOUNT, ref, page: window.location.pathname } });
      setState("done");
      if (window.matchMedia("(pointer: coarse)").matches) window.location.href = chatUrl;
      else window.open(chatUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setState("pay");
      setErrors({ form: err instanceof Error ? err.message : "We couldn't save your booking. Try again." });
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(UPI.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const input = (key: keyof Values, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => (
    <label className="block text-sm font-medium">
      {label}
      <input
        {...props}
        name={key}
        value={values[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={`consult-${key}`}
        className={`${field} ${errors[key] ? "border-error" : "border-border"}`}
      />
      <span id={`consult-${key}`} className={`mt-1 block text-xs font-normal empty:hidden ${errors[key] ? "text-error" : "text-muted"}`}>
        {errors[key] ?? hint}
      </span>
    </label>
  );

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      aria-labelledby="consult-title"
      className="no-print m-auto max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,460px)] overflow-y-auto rounded-3xl border border-border bg-surface p-0 text-left text-base font-normal text-foreground shadow-2xl backdrop:bg-navy-deep/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-accent-text uppercase">Expert consultation</p>
            <h2 id="consult-title" className="mt-1 font-display text-2xl font-bold tracking-tight">
              {state === "done" ? "Now say hello on WhatsApp" : `Pay ${formatINR(AMOUNT)} to book`}
            </h2>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-surface-2">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {state === "done" ? (
          <div role="status">
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-ok-tint px-4 py-3 text-sm text-ok">
              <Check className="mt-0.5 size-4 shrink-0" strokeWidth={3} aria-hidden />
              We have your details. Once we find your payment, our expert replies during store hours, {SITE.hours}.
            </p>
            <a
              href={chatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white hover:bg-[#1fbe5b]"
            >
              <WhatsAppIcon className="size-4" /> Open WhatsApp
            </a>
            <p className="mt-3 text-center text-xs text-muted">Your booking reference is {ref}.</p>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">Pay by UPI, enter the reference number, and we&apos;ll take you to our expert on WhatsApp.</p>

            <div className="mt-5 rounded-2xl border border-border p-4">
              <a href={PAY_LINK} className="btn-primary flex w-full items-center justify-center rounded-xl px-4 py-3 font-semibold sm:hidden">
                Pay {formatINR(AMOUNT)} with a UPI app
              </a>
              <div className="flex flex-col items-center gap-4 max-sm:mt-4 sm:flex-row">
                <img
                  src={`/pay/upi-${AMOUNT}.svg`}
                  alt={`UPI QR code to pay ${formatINR(AMOUNT)} to ${UPI.payee}`}
                  width={184}
                  height={184}
                  className="size-[184px] shrink-0 rounded-xl border border-border bg-white p-1.5"
                />
                <div className="w-full min-w-0 text-sm max-sm:text-center">
                  <p className="font-semibold">
                    <span className="max-sm:hidden">Scan with any UPI app</span>
                    <span className="sm:hidden">Or scan from another phone</span>
                  </p>
                  <p className="mt-1 text-xs text-muted">Paid to {UPI.payee}</p>
                  <p className="mt-3 font-mono text-xs break-all">{UPI.id}</p>
                  <button type="button" onClick={copy} className="btn-secondary mt-2 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium">
                    {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />} {copied ? "Copied" : "Copy UPI ID"}
                  </button>
                </div>
              </div>
            </div>

            <form ref={form} onSubmit={submit} noValidate className="mt-5 space-y-3">
              {input("utr", "UPI reference number", { inputMode: "numeric", autoComplete: "off", maxLength: 20, placeholder: "12 digits" }, "Open the payment in your UPI app. It's called UTR or UPI transaction ID.")}
              <div className="grid gap-3 sm:grid-cols-2">
                {input("name", "Your name", { autoComplete: "name", maxLength: 80 })}
                {input("phone", "Mobile number", { type: "tel", inputMode: "numeric", autoComplete: "tel", placeholder: "98XXXXXXXX" })}
              </div>
              {errors.form && (
                <p role="alert" ref={(el) => el?.scrollIntoView({ block: "nearest" })} className="rounded-xl bg-error-tint px-3.5 py-2.5 text-sm text-error">
                  {errors.form} If you&apos;ve already paid,{" "}
                  <a href={chatUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
                    message us on WhatsApp
                  </a>
                  .
                </p>
              )}
              <button
                type="submit"
                disabled={state === "sending"}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white hover:bg-[#1fbe5b] disabled:opacity-70"
              >
                {state === "sending" ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <WhatsAppIcon className="size-4" />}
                I&apos;ve paid, continue to WhatsApp
              </button>
            </form>
            <p className="mt-3 text-center text-xs text-muted">
              Trouble paying? Call{" "}
              <a href={SITE.phone.href} className="font-medium text-foreground">
                {SITE.phone.display}
              </a>
            </p>
          </>
        )}
      </div>
    </dialog>
  );
}
