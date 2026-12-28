import type { Category } from "@pcb/shared";
import { Box, CircuitBoard, Cpu, Fan, Gpu, HardDrive, Mail, MapPin, MemoryStick, MonitorCog, Phone, Plug, Wrench, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BANK, istDateTime, QUOTE_TERMS, QUOTE_VALID_HOURS } from "@/lib/quotation";
import { SITE } from "@/lib/site";

export type QuoteLine = { slot: Category; name: string; priceRupees: number | null };

type Row = { key: string; icon: LucideIcon; name: string; price: ReactNode };

const ICONS: Record<Category, LucideIcon> = {
  cpu: Cpu,
  motherboard: CircuitBoard,
  ram: MemoryStick,
  gpu: Gpu,
  storage: HardDrive,
  psu: Plug,
  cooler: Fan,
  case: Box,
  monitor: MonitorCog,
};

const NAVY = "text-[#13294b]";

export const rupeesSlash = (n: number) => `₹ ${Math.round(n).toLocaleString("en-IN")}/-`;

export function QuotationDocument({
  qid,
  now,
  buildName,
  customer,
  lines,
  assemblyRupees,
  total,
  totalLabel,
  note,
  scores,
}: {
  qid: string;
  now: Date;
  buildName: string;
  customer: { phone: string; email: string };
  lines: QuoteLine[];
  assemblyRupees: number;
  total: number;
  totalLabel: string;
  note?: ReactNode;
  scores?: { cpu: [number, number]; gpu: number } | null;
}) {
  const validTill = new Date(now.getTime() + QUOTE_VALID_HOURS * 60 * 60 * 1000);
  const rows: Row[] = [
    ...lines.map((l) => ({
      key: l.slot,
      icon: ICONS[l.slot],
      name: l.name,
      price: l.priceRupees != null ? `₹${l.priceRupees.toLocaleString("en-IN")}` : <span className="text-[11px] font-semibold text-[#7a8396]">On request</span>,
    })),
    { key: "windows", icon: MonitorCog, name: "30 Days Windows 11 Professional 64-Bit (Trial)", price: "FREE" },
    { key: "assembly", icon: Wrench, name: "Assembly, cable management and 24–48 hour stress test", price: `₹${assemblyRupees.toLocaleString("en-IN")}` },
  ];
  const half = Math.ceil(rows.length / 2);

  return (
    <div className="space-y-6 print:space-y-0">
      <Sheet page={1} qid={qid}>
        <img src="/quotation/bee.png" alt="" aria-hidden className="pointer-events-none absolute top-[54%] left-1/2 w-[120mm] -translate-x-1/2 -translate-y-1/2 opacity-[0.04]" />
        <Shard className="-top-[16mm] -right-[20mm] w-[78mm] rotate-[24deg]" />
        <Shard className="bottom-[22mm] -left-[24mm] w-[60mm] rotate-[200deg]" />

        <img src="/quotation/logo-stacked.png" alt="Digibuggy" width={883} height={386} className="relative w-[44mm] sm:w-[58mm] print:w-[58mm]" />

        <dl className={`relative mt-6 space-y-1 text-[14px] sm:text-[15px] print:text-[15px] ${NAVY}`}>
          <Detail label="Phone">
            <span className="tabular-nums">+91 {customer.phone.replace(/(\d{5})(\d{5})/, "$1 $2")}</span>
          </Detail>
          <Detail label="Email">{customer.email}</Detail>
          <Detail label="Build">{buildName}</Detail>
          <Detail label="Quotation ID">
            <span className="tabular-nums">{qid}</span>
          </Detail>
          <Detail label="Date">{istDateTime(now)}</Detail>
          <Detail label="Valid Till">{istDateTime(validTill)}</Detail>
        </dl>

        <div className="relative mt-8 grid grid-cols-1 sm:grid-cols-2 sm:gap-x-6 print:grid-cols-2 print:gap-x-6">
          <Column rows={rows.slice(0, half)} />
          <Column rows={rows.slice(half)} hideHeadOnPhone />
        </div>

        <div className="relative mt-auto flex flex-col gap-5 pt-8 sm:flex-row sm:items-end sm:justify-between print:flex-row print:items-end print:justify-between">
          <div className="max-w-[92mm] text-[11.5px] leading-relaxed text-[#5b6475]">{note}</div>
          <div className="shrink-0 text-center">
            <p className={`text-[22px] leading-none font-extrabold ${NAVY}`}>{totalLabel}</p>
            <p className={`mt-1 text-[13px] font-bold ${NAVY}`}>TAX INCLUSIVE</p>
            <p className={`mt-2 rounded-xl border-2 border-[#13294b] px-5 py-2 text-[26px] leading-tight font-extrabold tabular-nums ${NAVY}`}>{rupeesSlash(total)}</p>
          </div>
        </div>

        <footer className="relative pt-8">
          <div className="grid grid-cols-1 gap-2 text-[11px] text-[#1c2433] sm:grid-cols-3 sm:items-start print:grid-cols-3 print:items-start">
            <p className="inline-flex items-center gap-1.5 sm:justify-center print:justify-center">
              <Phone className="size-3.5 shrink-0" aria-hidden /> {SITE.storePhone.display}
            </p>
            <p className="inline-flex items-start gap-1.5 sm:justify-center sm:text-center print:justify-center print:text-center">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                207, Mansarovar Building, 90,
                <br />
                Nehru Place, Delhi -{SITE.address.postalCode}
              </span>
            </p>
            <p className="inline-flex items-center gap-1.5 sm:justify-center print:justify-center">
              <Mail className="size-3.5 shrink-0" aria-hidden /> {SITE.email}
            </p>
          </div>
          <p className="mt-4 text-center text-[11px] text-[#1c2433]">
            Review us on <b>Google</b> and <b>Reddit</b> with your PC&apos;s photo and get a Rs. 500 Amazon voucher. T&amp;C applied
          </p>
        </footer>
      </Sheet>

      <Sheet page={2} qid={qid}>
        <Shard className="-top-[14mm] -right-[18mm] w-[62mm] rotate-[24deg]" />
        <Shard className="top-[58mm] -left-[26mm] w-[52mm] rotate-[160deg]" />
        <img src="/quotation/hero.webp" alt="A Digibuggy custom PC with its parts" width={1100} height={761} className="relative mx-auto h-auto w-full max-w-[150mm]" />

        {scores && (
          <div className="relative mt-2 grid grid-cols-1 gap-6 text-center sm:grid-cols-[2fr_1fr] print:grid-cols-[2fr_1fr]">
            <div>
              <p className={`text-[24px] font-extrabold ${NAVY}`}>CPU SCORE</p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <Score value={scores.cpu[0]} note="Single-core" />
                <Score value={scores.cpu[1]} note="Multi-core" />
              </div>
            </div>
            <div>
              <p className={`text-[24px] font-extrabold ${NAVY}`}>GPU SCORE</p>
              <div className="mt-2">
                <Score value={scores.gpu} />
              </div>
            </div>
          </div>
        )}

        <Band title="Software, Testing & Delivery:" items={QUOTE_TERMS.delivery} />
        <Band title="Warranty and Authenticity:" items={QUOTE_TERMS.warranty} />
        <p className="mt-3 text-right text-[11px] text-[#1c2433]">Warranty is subject to applicable terms &amp; conditions</p>
      </Sheet>

      <Sheet page={3} qid={qid}>
        <Band title="Warranty Exclusions:" items={QUOTE_TERMS.exclusions} single first />
        <Band title="Free Value Add-Ons (At No Extra Cost):" items={QUOTE_TERMS.addOns} single />
        <Band title="Payment Terms:" items={QUOTE_TERMS.payment} />

        <section className="mt-6 break-inside-avoid">
          <BandTitle>Banking Details :</BandTitle>
          <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center print:flex-row print:items-center">
            <dl className="grid flex-1 grid-cols-1 gap-x-8 gap-y-3 text-[13px] text-[#1c2433] sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-4 print:grid-flow-col print:grid-cols-2 print:grid-rows-4">
              {BANK.map(([k, v]) => (
                <div key={k}>
                  <dt className="font-bold">{k}:</dt>
                  <dd className="mt-0.5 break-all">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex shrink-0 flex-col items-center">
              <img src="/quotation/upi-qr.svg" alt="UPI QR code for Digibuggy Global Technologies LLP" width={150} height={150} className="size-[38mm] border border-black p-1" />
              <p className="mt-1.5 text-[10px] text-[#5b6475]">Scan with any UPI app</p>
            </div>
          </div>
        </section>
      </Sheet>
    </div>
  );
}

function Sheet({ page, qid, children }: { page: number; qid: string; children: ReactNode }) {
  return (
    <section className="quote-sheet relative flex flex-col overflow-hidden rounded-xl bg-white p-5 text-[#1c2433] shadow-[0_20px_60px_-25px_rgb(0_0_0/0.45)] ring-1 ring-black/5 sm:min-h-[297mm] sm:p-[13mm] print:rounded-none print:p-[13mm] print:shadow-none print:ring-0">
      <div aria-hidden className="pointer-events-none absolute inset-[5mm] hidden border border-[#13294b] sm:block print:block" />
      {children}
      <p className="absolute right-[13mm] bottom-[7mm] hidden text-[9px] text-[#9aa3b2] tabular-nums sm:block print:block">
        Quotation {qid} · Page {page} of 3
      </p>
    </section>
  );
}

function Shard({ className }: { className: string }) {
  return <img src="/quotation/bee.png" alt="" aria-hidden className={`pointer-events-none absolute hidden sm:block print:block ${className}`} />;
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-1.5">
      <dt className="font-bold">{label}:</dt>
      <dd className="min-w-[40mm] flex-1 text-[#1c2433] sm:flex-none print:flex-none">{children}</dd>
    </div>
  );
}

function Column({ rows, hideHeadOnPhone = false }: { rows: Row[]; hideHeadOnPhone?: boolean }) {
  const head = `grid-cols-[minmax(0,1fr)_26mm] border-[#13294b] text-[15px] font-extrabold ${NAVY}`;
  return (
    <div>
      <div className={`grid ${head} ${hideHeadOnPhone ? "hidden sm:grid print:grid" : ""}`}>
        <p className="border-r-2 border-[#13294b] pb-2">COMPONENTS</p>
        <p className="pb-2 text-center">PRICE</p>
      </div>
      {rows.map((r) => {
        const Icon = r.icon;
        return (
          <div key={r.key} className="grid min-h-[17mm] grid-cols-[minmax(0,1fr)_26mm] items-center">
            <div className="flex h-full items-center gap-2.5 border-r-2 border-[#13294b] py-2 pr-3">
              <Icon className={`size-7 shrink-0 ${NAVY}`} strokeWidth={1.2} aria-hidden />
              <p className="text-[12px] leading-snug text-[#13294b]">{r.name}</p>
            </div>
            <p className={`text-center text-[14px] font-extrabold tabular-nums ${NAVY}`}>{r.price}</p>
          </div>
        );
      })}
    </div>
  );
}

function Score({ value, note }: { value: number; note?: string }) {
  return (
    <div>
      <p className="rounded-xl border-2 border-[#13294b] py-2 text-[26px] leading-tight font-extrabold text-black tabular-nums">{value.toLocaleString("en-IN")}</p>
      {note && <p className="mt-1 text-[10px] text-[#5b6475]">{note}</p>}
    </div>
  );
}

function BandTitle({ children }: { children: ReactNode }) {
  return <h2 className="-mx-5 bg-[#13294b] px-5 py-2.5 text-[14px] font-bold text-white sm:-mx-[13mm] sm:px-[13mm] print:-mx-[13mm] print:px-[13mm]">{children}</h2>;
}

function Band({ title, items, single = false, first = false }: { title: string; items: string[]; single?: boolean; first?: boolean }) {
  return (
    <section className={first ? "relative" : "relative mt-6"}>
      <BandTitle>{title}</BandTitle>
      <ul className={`mt-3 text-[12px] leading-snug text-[#1c2433] ${single ? "" : "gap-8 sm:columns-2 print:columns-2"}`}>
        {items.map((t) => (
          <li key={t} className="relative mb-1 break-inside-avoid pl-4 before:absolute before:top-[0.55em] before:left-1 before:size-1 before:rounded-full before:bg-[#1c2433]">
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}
