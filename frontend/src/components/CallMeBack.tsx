"use client";

import { Check, LoaderCircle, Phone } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { cleanMobile, MOBILE_HINT, sendLead, type LeadDetails } from "@/lib/leads";
import { SITE } from "@/lib/site";

const field = "mt-1 w-full rounded-xl border bg-background px-3 py-2.5 text-base outline-none focus:border-foreground sm:text-sm";

export function CallMeBack({
  source = "callback",
  label = "Or leave your number, we'll call you",
  details,
  note,
  onSent,
  className = "",
  toggleClassName = "text-muted hover:text-foreground",
}: {
  source?: "callback" | "chat";
  label?: string;
  details?: LeadDetails;
  note?: string;
  onSent?: () => void;
  className?: string;
  toggleClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<{ phone?: string; form?: string }>({});
  const phoneRef = useRef<HTMLInputElement>(null);
  const call = source === "callback";

  async function submit(e: FormEvent) {
    e.preventDefault();
    const mobile = cleanMobile(phone);
    if (!mobile) {
      setError({ phone: MOBILE_HINT });
      phoneRef.current?.focus();
      return;
    }
    setError({});
    setState("sending");
    try {
      const customer = name.trim();
      await sendLead({
        source,
        phone: mobile,
        name: customer.length >= 2 ? customer : undefined,
        note: note?.slice(0, 500),
        details: { link: window.location.href, ...details, page: window.location.pathname },
      });
      setState("sent");
      onSent?.();
    } catch (err) {
      setState("idle");
      setError({ form: err instanceof Error ? err.message : "We couldn't save your number. Try again." });
    }
  }

  if (state === "sent") {
    return (
      <p role="status" className={`flex items-start gap-2 rounded-2xl bg-ok-tint px-4 py-3 text-sm text-ok ${className}`}>
        <Check className="mt-0.5 size-4 shrink-0" strokeWidth={3} aria-hidden />
        <span>
          Got it. We&apos;ll {call ? "call you" : "message you on WhatsApp"} during store hours, {SITE.hours}.
        </span>
      </p>
    );
  }

  if (!open) {
    return (
      <div className={className}>
        <button type="button" onClick={() => setOpen(true)} className={`inline-flex items-center gap-2 py-1.5 text-left text-sm font-medium underline-offset-4 hover:underline ${toggleClassName}`}>
          <Phone className="size-4 shrink-0" aria-hidden /> {label}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={`rounded-2xl border border-border bg-surface p-4 text-foreground ${className}`}>
      <div className="grid grid-cols-1 gap-3">
        <label className="block text-sm font-medium">
          Mobile number
          <input
            ref={phoneRef}
            autoFocus
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setError({});
            }}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="98XXXXXXXX"
            aria-invalid={Boolean(error.phone)}
            className={`${field} ${error.phone ? "border-error" : "border-border"}`}
          />
          {error.phone && <span className="mt-1 block text-xs font-normal text-error">{error.phone}</span>}
        </label>
        <label className="block text-sm font-medium">
          Name <span className="font-normal text-muted">(optional)</span>
          <input value={name} onChange={(e) => setName(e.target.value.slice(0, 80))} autoComplete="name" className={`${field} border-border`} />
        </label>
      </div>
      {error.form && (
        <p role="alert" className="mt-3 text-sm text-error">
          {error.form}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="submit" disabled={state === "sending"} className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-70">
          {state === "sending" && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
          {call ? "Call me back" : "Message me"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:text-foreground">
          Cancel
        </button>
      </div>
      <p className="mt-2.5 text-xs text-muted">We use your number only to help with your PC.</p>
    </form>
  );
}
