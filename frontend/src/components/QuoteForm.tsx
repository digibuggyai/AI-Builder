"use client";

import { QUOTE_BUDGETS, QUOTE_EXTRAS, QUOTE_TIMELINES, QUOTE_USES, quoteUseLabel } from "@pcb/shared";
import { ArrowRight, Check, Phone } from "lucide-react";
import { useState } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { submitQuote } from "@/lib/api";
import { SITE, whatsappWith } from "@/lib/site";
import { quoteFollowUpText } from "@/lib/whatsapp-text";

type Field = "name" | "phone" | "email" | "useCase" | "budget";

const input =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-3 text-[15px] outline-none transition-colors placeholder:text-dim focus:border-accent aria-[invalid=true]:border-error";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
        on ? "border-accent bg-accent-tint font-medium text-accent-text" : "border-border bg-surface hover:border-border-strong"
      }`}
    >
      {on && <Check className="size-3.5" strokeWidth={2.5} aria-hidden />}
      {children}
    </button>
  );
}

function Group({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">
        {label}
        {hint && <span className="ml-1.5 font-normal text-dim">{hint}</span>}
      </legend>
      <div className="mt-2.5 flex flex-wrap gap-2">{children}</div>
      {error && <p className="mt-1.5 text-sm text-error">{error}</p>}
    </fieldset>
  );
}

export function QuoteForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [useCase, setUseCase] = useState("");
  const [budget, setBudget] = useState("");
  const [extras, setExtras] = useState<string[]>([]);
  const [timeline, setTimeline] = useState("");
  const [contactVia, setContactVia] = useState<"whatsapp" | "call">("whatsapp");
  const [message, setMessage] = useState("");
  const [company, setCompany] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [serverError, setServerError] = useState("");

  function validate() {
    const next: Partial<Record<Field, string>> = {};
    if (name.trim().length < 2) next.name = "Enter your name";
    const digits = phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) next.phone = "Enter a 10-digit mobile number";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Check the email address";
    if (!useCase) next.useCase = "Pick what the PC is for";
    if (!budget) next.budget = "Pick a budget";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setState("sending");
    try {
      await submitQuote({
        name: name.trim(),
        phone,
        email: email.trim() || undefined,
        useCase,
        budget,
        extras,
        timeline: timeline || undefined,
        contactVia,
        message: message.trim() || undefined,
        company: company || undefined,
      });
      setState("sent");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Couldn't send. Try again.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10">
        <span className="grid size-12 place-items-center rounded-full bg-ok-tint text-ok">
          <Check className="size-6" strokeWidth={2.5} aria-hidden />
        </span>
        <h2 className="mt-6 font-display text-3xl font-bold tracking-[-0.02em]">Thanks, {name.trim().split(" ")[0]}. We&apos;ve got it.</h2>
        <p className="mt-3 max-w-lg text-muted">
          Our build team will pick parts from what&apos;s in the store and {contactVia === "call" ? "call you" : "message you on WhatsApp"} with a full price
          list. We reply {SITE.hours}.
        </p>
        <a
          href={whatsappWith(quoteFollowUpText(name, useCase ? quoteUseLabel(useCase) : "", budget))}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline"
        >
          <WhatsAppIcon className="size-4" /> Need it sooner? Message us now
        </a>
      </div>
    );
  }

  const toggleExtra = (x: string) => setExtras((list) => (list.includes(x) ? list.filter((e) => e !== x) : [...list, x]));
  const clear = (f: Field) => errors[f] && setErrors((e) => ({ ...e, [f]: undefined }));

  return (
    <form onSubmit={submit} noValidate className="space-y-8 rounded-3xl border border-border bg-surface p-5 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold">Your name</span>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clear("name");
            }}
            autoComplete="name"
            aria-invalid={!!errors.name}
            className={`${input} mt-2`}
          />
          {errors.name && <span className="mt-1.5 block text-sm text-error">{errors.name}</span>}
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Mobile number</span>
          <span className="mt-2 flex">
            <span className="grid place-items-center rounded-l-xl border border-r-0 border-border bg-surface-2 px-3 text-[15px] text-muted">+91</span>
            <input
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clear("phone");
              }}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              aria-invalid={!!errors.phone}
              className={`${input} rounded-l-none`}
            />
          </span>
          {errors.phone && <span className="mt-1.5 block text-sm text-error">{errors.phone}</span>}
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm font-semibold">
            Email <span className="font-normal text-dim">optional</span>
          </span>
          <input
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clear("email");
            }}
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            className={`${input} mt-2`}
          />
          {errors.email && <span className="mt-1.5 block text-sm text-error">{errors.email}</span>}
        </label>
      </div>

      <Group label="What's the PC for?" error={errors.useCase}>
        {QUOTE_USES.map((id) => (
          <Chip
            key={id}
            on={useCase === id}
            onClick={() => {
              setUseCase(id);
              clear("useCase");
            }}
          >
            {quoteUseLabel(id)}
          </Chip>
        ))}
      </Group>

      <Group label="Budget for the PC" hint="monitor and accessories extra" error={errors.budget}>
        {QUOTE_BUDGETS.map((b) => (
          <Chip
            key={b}
            on={budget === b}
            onClick={() => {
              setBudget(b);
              clear("budget");
            }}
          >
            {b}
          </Chip>
        ))}
      </Group>

      <Group label="Also need" hint="optional">
        {QUOTE_EXTRAS.map((x) => (
          <Chip key={x} on={extras.includes(x)} onClick={() => toggleExtra(x)}>
            {x}
          </Chip>
        ))}
      </Group>

      <Group label="When do you need it?" hint="optional">
        {QUOTE_TIMELINES.map((t) => (
          <Chip key={t} on={timeline === t} onClick={() => setTimeline(timeline === t ? "" : t)}>
            {t}
          </Chip>
        ))}
      </Group>

      <label className="block">
        <span className="text-sm font-semibold">
          Anything else? <span className="font-normal text-dim">optional</span>
        </span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          maxLength={1500}
          placeholder="Games or software you'll run, a colour or cabinet you like, parts you already have…"
          className={`${input} mt-2 resize-y`}
        />
      </label>

      <label aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        Company
        <input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
      </label>

      <div className="flex flex-col gap-5 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div role="radiogroup" aria-label="How should we reach you?" className="flex items-center gap-1 rounded-full border border-border bg-surface-2 p-1 text-sm">
          {(
            [
              ["whatsapp", "WhatsApp me", <WhatsAppIcon key="w" className="size-4" />],
              ["call", "Call me", <Phone key="c" className="size-4" aria-hidden />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={contactVia === id}
              onClick={() => setContactVia(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors ${
                contactVia === id ? "bg-surface font-semibold shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
        <button
          type="submit"
          disabled={state === "sending"}
          className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold"
        >
          {state === "sending" ? "Sending…" : "Send my request"}
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
      {serverError && <p className="rounded-xl bg-error-tint px-4 py-3 text-sm text-error">{serverError}</p>}
    </form>
  );
}
