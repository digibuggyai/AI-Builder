import { ArrowRight, Check, FileDown, FileText } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { CallMeBack } from "@/components/CallMeBack";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { formatINR } from "@/lib/parts";
import { lakhLabel, PREBUILD_PAGES, prebuildImage, prebuildMessage, prebuildPdf, quotationPath, rangeFor, readyPrice } from "@/lib/prebuilds";
import { getReadyPrices } from "@/lib/readyPrices";
import { SITE, whatsappWith } from "@/lib/site";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return PREBUILD_PAGES.map((p) => ({ slug: p.path }));
}

function load(slug: string) {
  const page = PREBUILD_PAGES.find((p) => p.path === slug);
  return page ? { page, range: rangeFor(page) } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const found = load((await params).slug);
  if (!found) return {};
  const { page, range } = found;
  const prices = range.builds.map((b) => b.lakh);
  const from = lakhLabel(Math.min(...prices));
  const description = `${page.intro} ${range.builds.length} tested build${range.builds.length === 1 ? "" : "s"} from ${from}, with a ${SITE.warrantyYears}-year warranty.`;
  return {
    title: `${page.title} from ${from}`,
    description,
    keywords: [...page.keywords, "AI PC builder", "Digibuggy"],
    alternates: { canonical: `/builds/${page.path}` },
    openGraph: { title: `${page.title} from ${from} · Digibuggy`, description, images: [prebuildImage(range.slug, 0)] },
  };
}

const PARTS = [
  ["Processor", "cpu"],
  ["Graphics card", "gpu"],
  ["Memory", "ram"],
  ["Storage", "storage"],
  ["Motherboard", "board"],
  ["Power supply", "psu"],
  ["CPU cooler", "cooler"],
  ["Case", "case"],
] as const;

export default async function BuildRangePage({ params }: { params: Params }) {
  const found = load((await params).slug);
  if (!found) notFound();
  const { page, range } = found;
  const url = `${SITE.url}/builds/${page.path}`;
  const prices = await getReadyPrices();

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "PC builds", item: `${SITE.url}/builds` },
          { "@type": "ListItem", position: 3, name: page.heading, item: url },
        ],
      },
      {
        "@type": "ItemList",
        name: page.title,
        itemListElement: range.builds.map((b, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "Product",
            name: `${b.name} PC build by Digibuggy`,
            image: `${SITE.url}${prebuildImage(range.slug, i)}`,
            description: `${b.cpu}, ${b.gpu}, ${b.ram}, ${b.storage}, ${b.board}, ${b.psu}, ${b.cooler}, ${b.case}.`,
            brand: { "@type": "Brand", name: "Digibuggy" },
            offers: {
              "@type": "Offer",
              price: readyPrice(prices, b.id, b.lakh).rupees,
              priceCurrency: "INR",
              availability: "https://schema.org/InStock",
              seller: { "@id": `${SITE.url}/#store` },
            },
          },
        })),
      },
    ],
  };

  const others = PREBUILD_PAGES.filter((p) => p.path !== page.path);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:pb-24">
      <JsonLd data={schema} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span aria-hidden> / </span>
        <Link href="/builds" className="hover:text-foreground">PC builds</Link>
        <span aria-hidden> / </span>
        <span className="text-foreground">{page.heading}</span>
      </nav>

      <header className="mt-6 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-[clamp(32px,4.4vw,54px)] leading-[1.04] font-bold tracking-[-0.02em]">
            {page.heading}
            <span className="block text-dim">from {lakhLabel(Math.min(...range.builds.map((b) => b.lakh)))}</span>
          </h1>
          <p className="mt-4 text-lg text-muted">{page.intro}</p>
        </div>
        <a href={prebuildPdf(range.slug)} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-semibold text-accent-text hover:underline">
          <FileText className="size-4" aria-hidden /> Brochure (PDF)
        </a>
      </header>

      <div className="mt-10 space-y-6">
        {range.builds.map((b, i) => {
          const price = readyPrice(prices, b.id, b.lakh);
          const query = prices?.[b.id]?.query;
          return (
            <article key={b.id} className="grid overflow-hidden rounded-3xl border border-border bg-surface md:grid-cols-[minmax(0,360px)_1fr]">
              <div className="relative aspect-4/5 bg-[#0a0a0c]">
                <Image
                  src={prebuildImage(range.slug, i)}
                  alt={`${b.name} PC with ${b.cpu} and ${b.gpu}`}
                  fill
                  sizes="(min-width: 768px) 360px, 100vw"
                  className="object-cover"
                  loading={i === 0 ? "eager" : "lazy"}
                />
              </div>
              <div className="flex flex-col p-5 sm:p-7">
                <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.14em] text-dim uppercase">{b.tier}</p>
                    <h2 className="font-display text-3xl font-bold tracking-tight">{b.name}</h2>
                  </div>
                  <div className="lg:text-right">
                    <p className="font-display text-2xl font-bold tabular-nums">{formatINR(price.rupees)}</p>
                    <p className={`text-xs font-medium ${price.live ? "text-ok" : "text-dim"}`}>
                      {price.live ? "Today's price · incl. GST & assembly" : "Listed price · today's price on WhatsApp"}
                    </p>
                  </div>
                </div>
                <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  {PARTS.map(([label, key]) => (
                    <div key={key}>
                      <dt className="text-xs text-dim">{label}</dt>
                      <dd className="font-medium">{b[key]}</dd>
                    </div>
                  ))}
                </dl>
                <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted">
                  {["Compatibility checked", `${SITE.warrantyYears}-year warranty`, "Assembled and tested in store"].map((t) => (
                    <li key={t} className="inline-flex items-center gap-1.5">
                      <Check className="size-3.5 text-ok" strokeWidth={3} aria-hidden /> {t}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 grid gap-2 sm:flex sm:flex-wrap md:mt-auto md:grid md:pt-6 lg:flex">
                  <Link href={quotationPath(b.id)} className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-semibold">
                    <FileDown className="size-4" aria-hidden /> Get quotation (PDF)
                  </Link>
                  <a
                    href={whatsappWith(prebuildMessage(b, price))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 font-semibold text-white hover:bg-[#1fbe5b]"
                  >
                    <WhatsAppIcon className="size-4" /> Ask about this build
                  </a>
                  <Link href={query ? `/advanced?${query}` : "/advanced"} className="btn-secondary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-semibold">
                    Change parts <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="mt-14 rounded-3xl bg-surface-2 p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold tracking-tight">Want something different?</h2>
        <p className="mt-2 max-w-xl text-muted">
          Use the AI PC builder: tell it your use and budget and it picks every part, or choose them yourself. Prices are live, and every part is checked against the rest.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/beginner" className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-semibold">
            Build it for me <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link href="/advanced" className="btn-secondary inline-flex rounded-xl px-5 py-2.5 font-semibold">
            Pick every part
          </Link>
        </div>
        <CallMeBack className="mt-3 max-w-sm" />
      </section>

      <nav aria-labelledby="more-builds" className="mt-14">
        <h2 id="more-builds" className="font-display text-xl font-bold">More PC builds</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {others.map((p) => (
            <li key={p.path}>
              <Link href={`/builds/${p.path}`} className="inline-flex rounded-full bg-surface-2 px-4 py-2 text-sm font-medium text-muted hover:text-foreground">
                {p.heading}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
