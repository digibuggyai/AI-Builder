import { CATEGORIES, checkBuild, resolveSelection, type Selection } from "@pcb/shared";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PrintButton } from "@/components/PrintButton";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getCatalog } from "@/lib/catalog";
import { buildMessage, CATEGORY_META, formatINR, priceSummary, specChips } from "@/lib/parts";
import { SITE, whatsappWith } from "@/lib/site";

export const metadata: Metadata = {
  title: "Your PC quote",
  description: "A printable quote for your Digibuggy PC build.",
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

  const partsTotal = categories.reduce((sum, c) => sum + (build[c]!.priceRupees ?? 0), 0);
  const { assembly, unpriced, grand } = priceSummary(build, partsTotal);
  const issues = checkBuild(build);
  const errors = issues.filter((i) => i.level === "error");
  const query = new URLSearchParams(selection as Record<string, string>).toString();
  const buildLink = `${SITE.url}/advanced?${query}`;
  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 pb-16 print:max-w-none print:p-0">
      <div className="no-print mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link href={`/advanced?${query}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Back to the build
        </Link>
        <div className="grid grid-cols-1 gap-2 sm:flex">
          <a
            href={whatsappWith(buildMessage(build, partsTotal))}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 font-semibold text-white hover:bg-[#1fbe5b]"
          >
            <WhatsAppIcon className="size-4" /> Send on WhatsApp
          </a>
          <PrintButton auto={params.print === "1"} />
        </div>
      </div>

      <article className="rounded-2xl border border-border bg-surface p-5 sm:p-8 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <img src="/brand/digibuggy-logo-white.png" alt="Digibuggy" width={720} height={80} className="h-6 w-auto light:hidden print:hidden" />
            <img src="/brand/digibuggy-logo-dark.png" alt="Digibuggy" width={720} height={80} className="hidden h-6 w-auto light:block print:block" />
            <p className="mt-2 text-sm text-muted">
              {SITE.store} · {SITE.phone.display}
            </p>
          </div>
          <div className="sm:text-right">
            <h1 className="font-display text-2xl font-bold tracking-tight">PC build quote</h1>
            <p className="text-sm text-muted">{date}</p>
          </div>
        </header>

        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-xs text-dim">
            <tr>
              <th className="py-2 pr-3 font-medium">Part</th>
              <th className="py-2 pr-3 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border border-y border-border">
            {categories.map((c) => {
              const part = build[c]!;
              return (
                <tr key={c} className="break-inside-avoid align-top">
                  <td className="py-3 pr-3 whitespace-nowrap text-muted">{CATEGORY_META[c].label}</td>
                  <td className="py-3 pr-3">
                    <p className="font-medium">{part.name}</p>
                    <p className="mt-0.5 text-xs text-muted">{specChips(c, part).join(" · ")}</p>
                    <p className={`mt-0.5 text-xs font-medium ${part.inStock ? "text-ok" : "text-warn"}`}>{part.inStock ? "In stock" : "On demand"}</p>
                  </td>
                  <td className="py-3 text-right whitespace-nowrap tabular-nums">{formatINR(part.priceRupees)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <dl className="mt-4 ml-auto max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Parts</dt>
            <dd className="tabular-nums">{formatINR(partsTotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Assembly and testing</dt>
            <dd className="tabular-nums">{formatINR(assembly)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatINR(grand)}</dd>
          </div>
          {unpriced > 0 && (
            <p className="text-xs text-warn">
              + {unpriced} part{unpriced === 1 ? "" : "s"} priced on request
            </p>
          )}
        </dl>

        <section className="mt-6 rounded-xl bg-surface-2 p-4 text-sm print:border print:border-border print:bg-transparent">
          <p className={`font-semibold ${errors.length ? "text-error" : "text-ok"}`}>
            {errors.length ? `${errors.length} compatibility problem${errors.length === 1 ? "" : "s"} to fix` : "✓ Every part checked and fits together"}
          </p>
          {errors.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-muted">
              {errors.map((e) => (
                <li key={e.code}>{e.message}</li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-muted">
            {SITE.warrantyYears}-year warranty on every build. Prices are as on {date} and are confirmed at our store before you pay.
          </p>
        </section>

        <footer className="mt-6 grid gap-1 border-t border-border pt-4 text-xs text-muted sm:grid-cols-2">
          <p>
            Digibuggy, {SITE.store} · {SITE.hours}
          </p>
          <p className="sm:text-right">
            Call or WhatsApp {SITE.phone.display}
            {SITE.email ? ` · ${SITE.email}` : ""}
          </p>
          <p className="break-all sm:col-span-2">Edit this build: {buildLink}</p>
        </footer>
      </article>
    </div>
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
