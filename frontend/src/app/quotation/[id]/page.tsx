import { BUILD_PARTS, READY_BUILDS, READY_RANGES, READY_SCORES, type Category } from "@pcb/shared";
import { ArrowLeft, Box, CircuitBoard, Cpu, Fan, Gpu, HardDrive, Mail, MapPin, MemoryStick, MonitorCog, Phone, Plug, Wrench, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { CustomerInput, DownloadQuotation, QuotationLead } from "@/components/quotation/QuotationLead";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { CATEGORY_META, formatINR } from "@/lib/parts";
import { listedRupees, pageForRange, type ReadyLine } from "@/lib/prebuilds";
import { BANK, istDate, istDateTime, QUOTE_TERMS, QUOTE_VALID_HOURS, quotationId } from "@/lib/quotation";
import { getReadyPrices } from "@/lib/readyPrices";
import { SITE, whatsappWith } from "@/lib/site";

export const metadata: Metadata = {
  title: "PC build quotation",
  description: "A printable Digibuggy quotation for a ready PC build, with today's prices.",
  robots: { index: false, follow: false },
};

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return READY_BUILDS.map((b) => ({ id: b.id }));
}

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

const ORDER: Category[] = ["cpu", "motherboard", "ram", "gpu", "storage", "cooler", "psu", "case"];

export default function QuotationPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[80vh] max-w-[210mm] animate-pulse px-4 pt-6" />}>
      <Quotation params={params} />
    </Suspense>
  );
}

async function Quotation({ params }: { params: Params }) {
  const { id } = await params;
  const build = READY_BUILDS.find((b) => b.id === id);
  if (!build) notFound();
  await connection();

  const prices = await getReadyPrices();
  const price = prices?.[id] ?? null;
  const fallback: ReadyLine[] = (Object.entries(build.parts) as [Category, string][]).map(([slot, partId]) => ({
    slot,
    name: BUILD_PARTS.find((p) => p.id === partId)?.name ?? partId,
    priceRupees: null,
    inStock: null,
  }));
  const lines = [...(price?.lines ?? fallback)].sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot));
  const live = price?.liveRupees ?? null;
  const total = live ?? listedRupees(build.lakh);
  const unpriced = lines.filter((l) => l.priceRupees == null).length;
  const onDemand = lines.some((l) => l.inStock === false);
  const scores = READY_SCORES[id];
  const range = READY_RANGES.find((r) => r.slug === build.range);
  const page = pageForRange(build.range);

  const now = new Date();
  const qid = quotationId(now);
  const validTill = new Date(now.getTime() + QUOTE_VALID_HOURS * 60 * 60 * 1000);

  const message = [
    `Hi Digibuggy, I have quotation ${qid} for the ${build.name} build (${formatINR(total)}${live ? "" : " listed"}).`,
    "",
    ...lines.map((l) => `• ${CATEGORY_META[l.slot].label}: ${l.name}`),
    "",
    live ? "I'd like to book it." : "Please confirm today's price. I'd like to book it.",
  ].join("\n");

  const details = {
    buildName: build.name,
    buildId: id,
    quotationId: qid,
    totalRupees: total,
    priceIsLive: Boolean(live),
    items: lines.map((l) => `${CATEGORY_META[l.slot].label}: ${l.name}`),
  };

  return (
    <QuotationLead details={details}>
      <div className="mx-auto max-w-[210mm] px-4 pt-4 pb-16 print:max-w-none print:p-0">
        <div className="no-print mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href={page ? `/builds/${page.path}` : "/builds"} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden /> Back to {range?.name.toLowerCase() ?? "all"} builds
            </Link>
            <p className="mt-1 text-sm text-muted">Add your name and phone below, then download.</p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:flex">
            <a
              href={whatsappWith(message)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 font-semibold text-white hover:bg-[#1fbe5b]"
            >
              <WhatsAppIcon className="size-4" /> Send on WhatsApp
            </a>
            <DownloadQuotation />
          </div>
        </div>

        <div className="space-y-6 print:space-y-0">
          <Sheet page={1}>
            <img src="/quotation/bee.png" alt="" aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 w-[120mm] -translate-x-1/2 -translate-y-1/2 opacity-[0.035]" />

            <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 print:flex-row print:items-start print:justify-between">
              <img src="/brand/digibuggy-logo-dark.png" alt="Digibuggy" width={720} height={80} className="mt-1 h-6 w-auto self-start sm:h-[7mm] print:h-[7mm]" />
              <div className="sm:text-right print:text-right">
                <p className="text-[11px] font-bold tracking-[0.3em] text-[#13294b]">QUOTATION</p>
                <p className="mt-1 text-lg leading-tight font-bold text-[#13294b]">{build.name}</p>
                <p className="text-xs text-[#5b6475]">{range?.name} · ready build</p>
              </div>
            </header>

            <div className="mt-7 grid grid-cols-1 gap-x-10 gap-y-2 text-[13px] sm:grid-cols-2 print:grid-cols-2">
              <div className="space-y-2">
                <Field label="Customer name">
                  <CustomerInput field="name" placeholder="Your name" />
                </Field>
                <Field label="Phone">
                  <CustomerInput field="phone" placeholder="Your mobile number" />
                </Field>
              </div>
              <div className="space-y-2">
                <Field label="Quotation ID">
                  <span className="font-semibold tabular-nums">{qid}</span>
                </Field>
                <Field label="Date">{istDate(now)}</Field>
                <Field label="Valid till">{istDateTime(validTill)}</Field>
              </div>
            </div>

            <table className="mt-7 w-full text-[13px]">
              <thead>
                <tr className="border-b-2 border-[#13294b] text-left text-[11px] font-bold tracking-[0.12em] text-[#13294b]">
                  <th className="py-2 pr-3" colSpan={2}>
                    COMPONENTS
                  </th>
                  <th className="py-2 text-right">PRICE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e7ee]">
                {lines.map((l) => {
                  const Icon = ICONS[l.slot];
                  return (
                    <tr key={l.slot} className="align-middle">
                      <td className="w-9 py-2.5 pr-2">
                        <Icon className="size-5 text-[#13294b]" strokeWidth={1.5} aria-hidden />
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="text-[10px] font-semibold tracking-[0.1em] text-[#7a8396] uppercase">{CATEGORY_META[l.slot].label}</p>
                        <p className="font-medium">{l.name}</p>
                      </td>
                      <td className="py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                        {l.priceRupees != null ? formatINR(l.priceRupees) : <span className="font-medium text-[#7a8396]">On request</span>}
                      </td>
                    </tr>
                  );
                })}
                <tr className="align-middle">
                  <td className="py-2.5 pr-2">
                    <MonitorCog className="size-5 text-[#13294b]" strokeWidth={1.5} aria-hidden />
                  </td>
                  <td className="py-2.5 pr-3">
                    <p className="text-[10px] font-semibold tracking-[0.1em] text-[#7a8396] uppercase">Software</p>
                    <p className="font-medium">30 days Windows 11 Professional 64-bit (trial)</p>
                  </td>
                  <td className="py-2.5 text-right font-bold text-[#1f7a46]">FREE</td>
                </tr>
                <tr className="align-middle">
                  <td className="py-2.5 pr-2">
                    <Wrench className="size-5 text-[#13294b]" strokeWidth={1.5} aria-hidden />
                  </td>
                  <td className="py-2.5 pr-3">
                    <p className="text-[10px] font-semibold tracking-[0.1em] text-[#7a8396] uppercase">Service</p>
                    <p className="font-medium">Assembly, cable management and 24–48 hour stress test</p>
                  </td>
                  <td className="py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">{formatINR(SITE.assemblyRupees)}</td>
                </tr>
              </tbody>
            </table>

            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between print:flex-row print:items-end print:justify-between">
              <div className="max-w-[95mm] text-[11.5px] leading-relaxed text-[#5b6475]">
                {live ? (
                  <p>Every price above is today&apos;s price from our store and includes 18% GST.</p>
                ) : (
                  <p>
                    {unpriced > 0
                      ? `${unpriced} part${unpriced === 1 ? " is" : "s are"} being re-priced, so the total is this build's listed price. `
                      : "The total is this build's listed price. "}
                    We confirm the final price on WhatsApp before you book.
                  </p>
                )}
                {onDemand && <p className="mt-1">Some parts are ordered for you on demand.</p>}
              </div>
              <div className="shrink-0 rounded-2xl border-2 border-[#13294b] px-6 py-3 text-right">
                <p className="text-[13px] leading-tight font-extrabold tracking-[0.08em] text-[#13294b]">{live ? "TOTAL PRICE" : "LISTED PRICE"}</p>
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#5b6475]">TAX INCLUSIVE</p>
                <p className="mt-1 text-[26px] leading-none font-extrabold text-[#13294b] tabular-nums">{formatINR(total)}</p>
              </div>
            </div>

            <footer className="mt-auto pt-8">
              <div className="grid grid-cols-1 gap-2 border-t border-[#e3e7ee] pt-4 text-[11px] text-[#1c2433] sm:grid-cols-3 print:grid-cols-3">
                <p className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5 shrink-0 text-[#13294b]" aria-hidden /> {SITE.phone.display}
                </p>
                <p className="inline-flex items-start gap-1.5 sm:justify-center print:justify-center">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#13294b]" aria-hidden />
                  <span>
                    {SITE.address.street}, Delhi-{SITE.address.postalCode}
                  </span>
                </p>
                <p className="inline-flex items-center gap-1.5 sm:justify-end print:justify-end">
                  <Mail className="size-3.5 shrink-0 text-[#13294b]" aria-hidden /> {SITE.email}
                </p>
              </div>
              <p className="mt-3 text-center text-[11px] text-[#1c2433]">
                Review us on <b>Google</b> and <b>Reddit</b> with your PC&apos;s photo and get a Rs. 500 Amazon voucher. T&amp;C apply.
              </p>
            </footer>
          </Sheet>

          <Sheet page={2}>
            <SmallHeader qid={qid} />
            <img src="/quotation/hero.webp" alt="A Digibuggy custom PC with its parts" width={1100} height={761} className="mx-auto mt-4 h-[62mm] w-auto" />

            {scores && (
              <div className="mt-4 grid grid-cols-1 gap-4 text-center min-[420px]:grid-cols-2 sm:gap-6 print:grid-cols-2">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#13294b]">CPU SCORE</p>
                  <div className="mt-1.5 flex justify-center gap-2">
                    <Score value={scores.cpu[0]} note="single core" />
                    <Score value={scores.cpu[1]} note="multi core" />
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#13294b]">GPU SCORE</p>
                  <div className="mt-1.5 flex justify-center">
                    <Score value={scores.gpu} />
                  </div>
                </div>
              </div>
            )}

            <Terms title="Software, testing & delivery" items={QUOTE_TERMS.delivery} />
            <Terms title="Warranty and authenticity" items={QUOTE_TERMS.warranty} />
            <p className="mt-2 text-right text-[11px] text-[#5b6475] italic">Warranty is subject to applicable terms &amp; conditions.</p>
          </Sheet>

          <Sheet page={3}>
            <SmallHeader qid={qid} />
            <Terms title="Warranty exclusions" items={QUOTE_TERMS.exclusions} single />
            <Terms title="Free value add-ons (at no extra cost)" items={QUOTE_TERMS.addOns} single />
            <Terms title="Payment terms" items={QUOTE_TERMS.payment} />

            <section className="mt-6 break-inside-avoid">
              <h2 className="text-[13px] font-extrabold tracking-[0.06em] text-[#13294b] uppercase">Banking details</h2>
              <div className="mt-3 flex flex-col gap-5 rounded-2xl border border-[#d5dbe5] p-4 sm:flex-row print:flex-row">
                <dl className="grid flex-1 grid-cols-1 gap-x-6 gap-y-2.5 text-[12px] sm:grid-cols-2 print:grid-cols-2">
                  {BANK.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[10px] font-semibold tracking-[0.1em] text-[#7a8396] uppercase">{k}</dt>
                      <dd className="font-semibold break-all">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="flex shrink-0 flex-col items-center justify-center">
                  <img src="/quotation/upi-qr.svg" alt="UPI QR code for Digibuggy Global Technologies LLP" width={132} height={132} className="size-[32mm]" />
                  <p className="mt-1 text-[10px] text-[#5b6475]">Scan with any UPI app</p>
                </div>
              </div>
            </section>
          </Sheet>
        </div>
      </div>
    </QuotationLead>
  );
}

function Sheet({ page, children }: { page: number; children: ReactNode }) {
  return (
    <section className="quote-sheet relative flex flex-col overflow-hidden rounded-xl bg-white p-5 text-[#1c2433] shadow-[0_20px_60px_-25px_rgb(0_0_0/0.45)] ring-1 ring-black/5 sm:min-h-[297mm] sm:p-[12mm] print:rounded-none print:p-[12mm] print:shadow-none print:ring-0">
      {children}
      <p className="absolute right-[12mm] bottom-[6mm] hidden text-[9px] text-[#9aa3b2] sm:block print:block">Page {page} of 3</p>
    </section>
  );
}

function SmallHeader({ qid }: { qid: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#e3e7ee] pb-3">
      <img src="/brand/digibuggy-logo-dark.png" alt="Digibuggy" width={720} height={80} className="h-4 w-auto sm:h-[5mm] print:h-[5mm]" />
      <p className="text-[11px] whitespace-nowrap text-[#5b6475] tabular-nums">Quotation {qid}</p>
    </header>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[28mm_1fr] items-baseline gap-2 sm:grid-cols-[34mm_1fr] print:grid-cols-[34mm_1fr]">
      <span className="font-bold text-[#13294b]">{label}:</span>
      <span>{children}</span>
    </div>
  );
}

function Score({ value, note }: { value: number; note?: string }) {
  return (
    <div className="rounded-xl border-2 border-[#13294b] px-4 py-1.5">
      <p className="text-lg leading-tight font-extrabold text-[#13294b] tabular-nums">{value}</p>
      {note && <p className="text-[9px] text-[#5b6475]">{note}</p>}
    </div>
  );
}

function Terms({ title, items, single = false }: { title: string; items: string[]; single?: boolean }) {
  return (
    <section className="mt-6">
      <h2 className="text-[13px] font-extrabold tracking-[0.06em] text-[#13294b] uppercase">{title}</h2>
      <ul className={`mt-2.5 text-[11.5px] leading-snug text-[#2c3445] ${single ? "" : "gap-8 sm:columns-2 print:columns-2"}`}>
        {items.map((t) => (
          <li key={t} className="relative mb-1.5 break-inside-avoid pl-3.5 before:absolute before:top-[0.5em] before:left-0 before:size-1.5 before:rounded-full before:bg-[#13294b]">
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}
