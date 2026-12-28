import { BUILD_PARTS, READY_BUILDS, READY_RANGES, READY_SCORES, type Category } from "@pcb/shared";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { QuotationDocument } from "@/components/quotation/QuotationDocument";
import { ChangeContact, ContactGate, DownloadPdf, LeadPing } from "@/components/quotation/QuotationAccess";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { CATEGORY_META, formatINR } from "@/lib/parts";
import { listedRupees, pageForRange, type ReadyLine } from "@/lib/prebuilds";
import { readContact } from "@/lib/contact";
import { quotationId } from "@/lib/quotation";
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
  const range = READY_RANGES.find((r) => r.slug === build.range);
  const page = pageForRange(build.range);
  const backHref = page ? `/builds/${page.path}` : "/builds";
  const backLabel = `Back to ${range?.name.toLowerCase() ?? "all"} builds`;

  const contact = await readContact();
  if (!contact) return <ContactGate title={build.name} details={{ buildName: build.name, buildId: id }} backHref={backHref} backLabel={backLabel} />;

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

  const now = new Date();
  const qid = quotationId(now);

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
    <>
      <LeadPing contact={contact} details={details} />
      <div className="mx-auto max-w-[210mm] px-4 pt-4 pb-16 print:max-w-none print:p-0">
        <div className="no-print mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden /> {backLabel}
            </Link>
            <div className="mt-1">
              <ChangeContact phone={contact.phone} />
            </div>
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
            <DownloadPdf />
          </div>
        </div>

        <QuotationDocument
          qid={qid}
          now={now}
          buildName={`${build.name} (${range?.name ?? "ready"} build)`}
          customer={contact}
          lines={lines}
          assemblyRupees={SITE.assemblyRupees}
          total={total}
          totalLabel={live ? "TOTAL PRICE" : "LISTED PRICE"}
          scores={scores}
          note={
            <>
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
            </>
          }
        />
      </div>
    </>
  );
}
