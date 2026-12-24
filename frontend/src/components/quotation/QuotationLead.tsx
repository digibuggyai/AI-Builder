"use client";

import { Download, LoaderCircle } from "lucide-react";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { cleanMobile, MOBILE_HINT, sendLead, type LeadDetails } from "@/lib/leads";

type Field = "name" | "phone";

type Ctx = {
  values: Record<Field, string>;
  errors: Partial<Record<Field, string>>;
  set: (field: Field, value: string) => void;
  register: (field: Field, el: HTMLInputElement | null) => void;
  download: () => Promise<void>;
  busy: boolean;
};

const LeadContext = createContext<Ctx | null>(null);

const useLead = () => {
  const ctx = useContext(LeadContext);
  if (!ctx) throw new Error("QuotationLead is missing");
  return ctx;
};

export function QuotationLead({ details, children }: { details: LeadDetails; children: ReactNode }) {
  const [values, setValues] = useState<Record<Field, string>>({ name: "", phone: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const inputs = useRef<Partial<Record<Field, HTMLInputElement>>>({});

  const set = (field: Field, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const register = (field: Field, el: HTMLInputElement | null) => {
    if (el) inputs.current[field] = el;
  };

  const download = async () => {
    const name = values.name.trim();
    const phone = cleanMobile(values.phone);
    const next: Partial<Record<Field, string>> = {};
    if (name.length < 2) next.name = "Enter your name";
    if (!phone) next.phone = MOBILE_HINT;
    if (next.name || next.phone) {
      setErrors(next);
      const first = next.name ? "name" : "phone";
      inputs.current[first]?.scrollIntoView({ behavior: "smooth", block: "center" });
      inputs.current[first]?.focus({ preventScroll: true });
      return;
    }
    const key = `${name}|${phone}`;
    if (saved !== key) {
      setBusy(true);
      const ok = await sendLead({ source: "quotation", name, phone: phone!, details: { ...details, page: window.location.pathname, link: window.location.href } }).then(
        () => true,
        () => false,
      );
      setBusy(false);
      if (ok) setSaved(key);
    }
    window.print();
  };

  return <LeadContext.Provider value={{ values, errors, set, register, download, busy }}>{children}</LeadContext.Provider>;
}

export function CustomerInput({ field, placeholder }: { field: Field; placeholder: string }) {
  const { values, errors, set, register } = useLead();
  const error = errors[field];
  return (
    <span className="block">
      <input
        ref={(el) => register(field, el)}
        name={field}
        type={field === "phone" ? "tel" : "text"}
        inputMode={field === "phone" ? "numeric" : undefined}
        autoComplete={field === "phone" ? "tel" : "name"}
        placeholder={placeholder}
        value={values[field]}
        onChange={(e) => set(field, e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${field}-error` : undefined}
        className={`w-full border-b border-dashed bg-transparent py-0.5 text-[#1c2433] outline-none placeholder:text-[#9aa3b2] focus:border-[#13294b] print:border-0 print:placeholder:text-transparent ${
          error ? "border-[#c2362f]" : "border-[#b8c0cf]"
        }`}
      />
      {error && (
        <span id={`${field}-error`} role="alert" className="no-print mt-0.5 block text-[11px] font-medium text-[#c2362f]">
          {error}
        </span>
      )}
    </span>
  );
}

export function DownloadQuotation() {
  const { download, busy } = useLead();
  return (
    <button
      type="button"
      onClick={() => void download()}
      disabled={busy}
      className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-semibold disabled:opacity-70"
    >
      {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />} Download PDF
    </button>
  );
}
