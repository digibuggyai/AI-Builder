"use client";

import { Check, Copy, Lock, MessageCircleQuestion, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { cleanMobile, MOBILE_HINT, sendLead } from "@/lib/leads";
import { buildMessage, CATEGORY_META, formatINR, priceSummary, type Priced } from "@/lib/parts";
import { SITE, openWhatsApp } from "@/lib/site";
import { copyText } from "@/lib/toast";

const origin = () => (typeof window === "undefined" ? SITE.url : window.location.origin);

export function BuildDecision({
  build,
  partsTotal,
  className = "",
  stacked = false,
}: {
  build: Priced;
  partsTotal: number;
  className?: string;
  stacked?: boolean;
}) {
  const [booking, setBooking] = useState(false);
  const empty = Object.values(build).filter(Boolean).length === 0;

  return (
    <>
      <div className={`grid gap-2 ${stacked ? "" : "sm:grid-cols-2"} ${className}`}>
        <button
          type="button"
          disabled={empty}
          onClick={() => openWhatsApp(buildMessage(build, partsTotal, origin(), "Hi Digibuggy, I'd like to discuss a few changes to this build with an expert:"))}
          className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left transition-colors hover:border-[#25D366]/60 disabled:opacity-50"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#25D366]/12 text-[#1a9e4b]">
            <MessageCircleQuestion className="size-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block font-display font-bold">Want changes?</span>
            <span className="block text-sm text-muted">Talk it through with our expert on WhatsApp</span>
          </span>
        </button>
        <button
          type="button"
          disabled={empty}
          onClick={() => setBooking(true)}
          className="group flex items-center gap-3 rounded-2xl bg-foreground p-4 text-left text-background transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
            <Lock className="size-[18px]" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block font-display font-bold">Liked it? Book now</span>
            <span className="block text-sm opacity-70">Lock today&apos;s price with {formatINR(SITE.bookingRupees)}</span>
          </span>
        </button>
      </div>
      {booking && <BookingSheet build={build} partsTotal={partsTotal} onClose={() => setBooking(false)} />}
    </>
  );
}

function BookingSheet({ build, partsTotal, onClose }: { build: Priced; partsTotal: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [paid, setPaid] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const amount = SITE.bookingRupees;
  const upi = SITE.upiId;
  const upiLink = upi
    ? `upi://pay?${new URLSearchParams({ pa: upi, pn: "Digibuggy", am: String(amount), cu: "INR", tn: "PC build booking advance" })}`
    : null;

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const sendBooking = () => {
    const customer = name.trim();
    const mobile = cleanMobile(phone);
    const next = { name: customer.length < 2 ? "Enter your name" : undefined, phone: mobile ? undefined : MOBILE_HINT };
    if (next.name || next.phone) {
      setErrors(next);
      (next.name ? nameRef : phoneRef).current?.focus();
      return;
    }
    const message = buildMessage(
      build,
      partsTotal,
      origin(),
      upi
        ? `Hi Digibuggy, I'm ${customer} (${mobile}). I've paid the ${formatINR(amount)} advance to book this build. Payment reference (UTR): `
        : `Hi Digibuggy, I'm ${customer} (${mobile}). I'd like to book this build with the ${formatINR(amount)} advance. Please share the payment details.`,
    );
    const categories = Object.keys(CATEGORY_META) as (keyof typeof CATEGORY_META)[];
    void sendLead({
      source: "booking",
      name: customer,
      phone: mobile!,
      details: {
        buildName: "Custom build",
        totalRupees: priceSummary(build, partsTotal).grand,
        priceIsLive: true,
        items: categories.filter((c) => build[c]).map((c) => `${CATEGORY_META[c].label}: ${build[c]!.name}`),
        page: window.location.pathname,
        link: message.match(/Edit build: (\S+)/)?.[1] ?? window.location.href,
      },
    }).catch(() => {});
    openWhatsApp(message, false);
  };

  const field = (key: "name" | "phone", value: string) => {
    if (key === "name") setName(value);
    else setPhone(value);
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-labelledby="booking-title"
      className="no-print m-auto w-[min(100%-2rem,460px)] rounded-3xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-navy-deep/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-accent-text uppercase">Book your build</p>
            <h2 id="booking-title" className="mt-1 font-display text-2xl font-bold tracking-tight">
              Lock today&apos;s price for {formatINR(amount)}
            </h2>
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface-2">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">
          Prices of PC parts change often. A {formatINR(amount)} advance books this build at today&apos;s prices. It&apos;s adjusted in your final bill, and you pay the
          rest at our {SITE.store} store when you see the PC.
        </p>

        <ol className="mt-5 space-y-3 text-sm">
          {(upi
            ? [`Pay ${formatINR(amount)} by UPI`, "Send us the booking on WhatsApp with the payment reference", "We confirm and start preparing your PC"]
            : ["Send us the booking on WhatsApp", `We share the details to pay ${formatINR(amount)}`, "We confirm and start preparing your PC"]
          ).map((t, i) => (
            <li key={t} className="flex items-start gap-3">
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums ${
                  upi && i === 0 && paid ? "bg-ok text-white" : "bg-surface-2"
                }`}
              >
                {upi && i === 0 && paid ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              <span className="pt-0.5">{t}</span>
            </li>
          ))}
        </ol>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium">Your name</span>
            <input
              ref={nameRef}
              value={name}
              onChange={(e) => field("name", e.target.value)}
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              className={`mt-1 w-full rounded-xl border bg-background px-3 py-2.5 outline-none focus:border-foreground ${errors.name ? "border-error" : "border-border"}`}
            />
            {errors.name && <span className="mt-1 block text-xs text-error">{errors.name}</span>}
          </label>
          <label className="block text-sm">
            <span className="font-medium">Mobile number</span>
            <input
              ref={phoneRef}
              value={phone}
              onChange={(e) => field("phone", e.target.value)}
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              aria-invalid={Boolean(errors.phone)}
              className={`mt-1 w-full rounded-xl border bg-background px-3 py-2.5 outline-none focus:border-foreground ${errors.phone ? "border-error" : "border-border"}`}
            />
            {errors.phone && <span className="mt-1 block text-xs text-error">{errors.phone}</span>}
          </label>
        </div>

        {upi && upiLink ? (
          <div className="mt-4 space-y-2">
            <a
              href={upiLink}
              onClick={() => setPaid(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 font-semibold text-accent-ink hover:bg-accent-hover sm:hidden"
            >
              Pay {formatINR(amount)} with UPI app
            </a>
            <div className="hidden items-center justify-between gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 sm:flex">
              <span className="min-w-0">
                <span className="block text-xs text-muted">Pay {formatINR(amount)} to UPI ID</span>
                <span className="block truncate font-mono text-sm font-semibold">{upi}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  void copyText(upi, "UPI ID");
                  setPaid(true);
                }}
                className="btn-secondary inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium"
              >
                <Copy className="size-3.5" aria-hidden /> Copy
              </button>
            </div>
            <button
              type="button"
              onClick={sendBooking}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white hover:bg-[#1fbe5b]"
            >
              <WhatsAppIcon className="size-4" /> I&apos;ve paid, send booking
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={sendBooking}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white hover:bg-[#1fbe5b]"
          >
            <WhatsAppIcon className="size-4" /> Book on WhatsApp
          </button>
        )}
        <p className="mt-3 text-center text-xs text-dim">
          Questions first? Call {SITE.phone.display} · {SITE.hours}
        </p>
      </div>
    </dialog>
  );
}
