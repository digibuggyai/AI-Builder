import { CATEGORIES, checkBuild, resolveSelection, type Selection } from "@pcb/shared";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { QuotationDocument } from "@/components/quotation/QuotationDocument";
import { ChangeContact, ContactGate, DownloadPdf, LeadPing } from "@/components/quotation/QuotationAccess";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getCatalog } from "@/lib/catalog";
import { buildMessage, CATEGORY_META, priceSummary } from "@/lib/parts";
import { readContact } from "@/lib/contact";
import { quotationId } from "@/lib/quotation";
import { SITE, whatsappWith } from "@/lib/site";

export const metadata: Metadata = {
  title: "Your PC quotation",
  description: "A printable Digibuggy quotation for your PC build.",
  robots: { index: false, follow: false },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function QuotePage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[70vh] max-w-3xl animate-pulse px-4 pt-6" />}>
      <Quote searchParams={searchParams} />
    </Suspense>
  );
}

async function Quote({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const selection: Selection = {};
  for (const c of CATEGORIES) {
    const v = params[c];
    if (typeof v === "string") selection[c] = v;
  }

  let catalog;
  try {
    catalog = await getCatalog();
  } catch {
    return <Empty title="We can't load prices right now" text="Try again in a minute, or message us and we'll send the quote on WhatsApp." />;
  }

  const { build } = resolveSelection(catalog, selection);
  const categories = CATEGORIES.filter((c) => build[c]);
  if (categories.length === 0) return <Empty title="This quote has no parts" text="Build a PC first, then download its quote." />;

  const query = new URLSearchParams(selection as Record<string, string>).toString();
  const contact = await readContact();
  if (!contact) return <ContactGate title="your custom PC" details={{ buildName: "Custom build" }} backHref={`/advanced?${query}`} backLabel="Back to the build" />;

  const partsTotal = categories.reduce((sum, c) => sum + (build[c]!.priceRupees ?? 0), 0);
  const { assembly, unpriced, grand } = priceSummary(build, partsTotal);
  const errors = checkBuild(build).filter((i) => i.level === "error");
  const now = new Date();
  const qid = quotationId(now);
  const lines = categories.map((c) => ({ slot: c, name: build[c]!.name, priceRupees: build[c]!.priceRupees }));
  const onDemand = categories.some((c) => !build[c]!.inStock);

  const details = {
    buildName: "Custom build",
    quotationId: qid,
    totalRupees: grand,
    priceIsLive: true,
    items: categories.map((c) => `${CATEGORY_META[c].label}: ${build[c]!.name}`),
  };

  return (
    <>
      <LeadPing contact={contact} details={details} />
      <div className="mx-auto max-w-[210mm] px-4 pt-4 pb-16 print:max-w-none print:p-0">
        <div className="no-print mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href={`/advanced?${query}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden /> Back to the build
            </Link>
            <div className="mt-1">
              <ChangeContact phone={contact.phone} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:flex">
            <a
              href={whatsappWith(buildMessage(build, partsTotal))}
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
          buildName="Custom build"
          customer={contact}
          lines={lines}
          assemblyRupees={assembly}
          total={grand}
          totalLabel="TOTAL PRICE"
          note={
            <>
              <p className={errors.length ? "font-semibold text-[#c2362f]" : "font-semibold text-[#1f7a46]"}>
                {errors.length ? `${errors.length} compatibility problem${errors.length === 1 ? "" : "s"} to fix before booking` : "✓ Every part checked and fits together"}
              </p>
              {errors.map((e) => (
                <p key={e.code} className="text-[#c2362f]">
                  {e.message}
                </p>
              ))}
              <p className="mt-1">
                Today&apos;s prices from our store, including 18% GST.
                {unpriced > 0 ? ` ${unpriced} part${unpriced === 1 ? " is" : "s are"} priced on request and not in the total.` : ""}
                {onDemand ? " Some parts are ordered for you on demand." : ""}
              </p>
              <p className="mt-1 break-all">Edit this build: {SITE.url}/advanced?{query}</p>
            </>
          }
        />
      </div>
    </>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted">{text}</p>
      <Link href="/advanced" className="btn-primary mt-6 inline-flex rounded-xl px-5 py-2.5 font-semibold">
        Build a PC
      </Link>
    </div>
  );
}
