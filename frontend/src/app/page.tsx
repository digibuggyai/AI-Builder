import { ArrowRight, ArrowUpRight, Box, Check, ChevronDown, Fan, Headset, ListChecks, MapPin, MemoryStick, Plug, ShieldCheck, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleReviews } from "@/components/GoogleReviews";
import { LiveQuote } from "@/components/home/LiveQuote";
import { SectionHead } from "@/components/home/SectionHead";
import { JsonLd } from "@/components/JsonLd";
import { HeroModes } from "@/components/ModeCards";
import { ReadyBuilds } from "@/components/ReadyBuilds";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { heroQuotes } from "@/lib/heroQuote";
import { formatINR } from "@/lib/parts";
import { getReadyPrices } from "@/lib/readyPrices";
import { SITE, whatsappWith } from "@/lib/site";
import whitePc from "../../public/builds/white.jpg";

const NAVY = "bg-[linear-gradient(160deg,#00234c_0%,#00183a_55%,#001229_100%)]";

const REPORT: { group: string; icon: LucideIcon; items: [string, string][] }[] = [
  {
    group: "Fit",
    icon: Box,
    items: [
      ["CPU socket", "matches the motherboard: AM4, AM5 or LGA1700"],
      ["Board size", "fits the case: ATX, Micro-ATX or Mini-ITX"],
      ["GPU length", "fits inside the case, in millimetres"],
      ["Cooler height", "clears the side panel"],
      ["Radiator", "has a mount in the case"],
      ["Power supply", "fits the case's PSU bay"],
    ],
  },
  {
    group: "Memory and storage",
    icon: MemoryStick,
    items: [
      ["RAM type", "matches the motherboard: DDR4 or DDR5"],
      ["RAM and CPU", "the processor supports that memory"],
      ["Sticks", "no more sticks than slots"],
      ["Capacity", "within the board's maximum"],
      ["NVMe drive", "the board has an M.2 slot for it"],
    ],
  },
  {
    group: "Heat",
    icon: Fan,
    items: [
      ["Cooler mount", "fits the CPU socket"],
      ["Cooler rating", "handles the CPU's heat"],
      ["Headroom", "25% spare, so the fans stay quiet"],
    ],
  },
  {
    group: "Power and display",
    icon: Plug,
    items: [
      ["Total draw", "CPU boost plus GPU load, within the supply"],
      ["GPU minimum", "meets the maker's recommended wattage"],
      ["Spare power", "about 30% extra on the supply"],
      ["Display", "a graphics card when the CPU has none built in"],
    ],
  },
];

const OFFSETS = REPORT.map((_, i) => REPORT.slice(0, i).reduce((sum, g) => sum + g.items.length, 0));

const faqs = [
  {
    q: "What is the Digibuggy AI PC Builder?",
    a: "A free online PC builder for India by Digibuggy, a computer store in Nehru Place, New Delhi. Tell it your use and budget and it suggests a complete build, or pick every part yourself. It checks every part for compatibility and shows live prices in rupees.",
  },
  {
    q: "How does the AI pick parts for my PC?",
    a: "It starts from what you'll use the PC for, such as gaming, video editing, 3D or AI work, and your budget. Then it chooses parts that are in stock, fit together and balance each other, so the graphics card isn't held back by the processor or the power supply.",
  },
  {
    q: "Which mode should I pick?",
    a: "Beginner if it's your first PC or you just want a build that works: tell us your use and budget, and we pick every part. Advanced if you want to choose or change each part yourself, with every part checked as you go.",
  },
  {
    q: "What exactly is checked?",
    a: "CPU and motherboard socket, memory type and slots, cooler fit and heat, GPU, cooler and radiator clearance in the case, board size, and power supply headroom.",
  },
  {
    q: "Can I import a quote I already have?",
    a: "Yes, in Advanced mode. Paste the parts list or upload a photo of it, and each line is matched to a part.",
  },
  {
    q: "Where do I buy the PC?",
    a: `At our store in ${SITE.store}, open ${SITE.hours}. Plan the build here, send it to us on WhatsApp, and we'll have it ready to see before you pay.`,
  },
  {
    q: "What does assembly and warranty cost?",
    a: `Assembly, testing and in-store service is ${formatINR(SITE.assemblyRupees)}. Every build comes with a ${SITE.warrantyYears}-year warranty.`,
  },
  {
    q: "What does On demand mean?",
    a: "The part isn't in our store today. We order it for you, confirm the price when you ask, and tell you when it arrives before you pay.",
  },
  {
    q: "What is the minimum budget for a custom PC?",
    a: "Builds start at ₹1,10,000 for the PC itself. Beginner mode picks the best parts for your budget and use, from esports to 4K gaming and AI work.",
  },
  {
    q: "Can I see the PC before I pay?",
    a: `Yes. Send your build on WhatsApp and visit our ${SITE.store} store. We show you the parts and build, and you pay in person.`,
  },
  { q: "Do I need an account?", a: "No. You can build, check and share a PC without signing up." },
];

async function HeroQuote() {
  return <LiveQuote quotes={heroQuotes(await getReadyPrices())} />;
}

async function ReadyBuildsWithPrices() {
  return <ReadyBuilds prices={await getReadyPrices()} />;
}

function Hero() {
  return (
    <section className={`relative isolate overflow-hidden ${NAVY} text-white`}>
      <div aria-hidden className="absolute -bottom-64 -left-40 -z-10 size-[680px] rounded-full bg-[radial-gradient(closest-side,rgb(244_188_68/0.2),transparent)]" />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_70%_40%,#000_20%,transparent_70%)]"
      />
      <div className="hero-grid mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 pt-28 pb-16 sm:pt-32 lg:min-h-[min(100svh,880px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,450px)] lg:items-center lg:gap-12 lg:pt-24 lg:pb-14">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-gold uppercase ring-1 ring-gold/35">
            <MapPin className="size-3.5" aria-hidden /> AI PC Builder · {SITE.store}
          </p>
          <h1 className="mt-6 font-display text-[clamp(36px,4.3vw,58px)] leading-[1.04] font-bold tracking-[-0.025em] text-balance">
            Build a PC that <span className="text-gold">works the first time.</span>
          </h1>
          <p className="mt-5 max-w-md text-[#d5dde8]">
            Tell it what you need, or pick every part yourself. Every part is checked against the rest, with live prices in rupees, and the
            quotation is ready the moment you are.
          </p>
          <HeroModes />
          <dl className="hero-stats mt-8 grid max-w-md grid-cols-3 divide-x divide-white/15 border-y border-white/15 py-4 text-center">
            {[
              ["18", "compatibility checks"],
              [`${SITE.warrantyYears} yr`, "warranty"],
              ["10", "use cases"],
            ].map(([n, label]) => (
              <div key={label} className="px-2">
                <dt className="font-display text-2xl font-bold text-gold">{n}</dt>
                <dd className="mt-0.5 text-xs text-[#d5dde8]/75">{label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Suspense fallback={<LiveQuote quotes={heroQuotes(null)} />}>
          <HeroQuote />
        </Suspense>
      </div>
    </section>
  );
}

function BeginOptions() {
  const consult = SITE.consultUrl ?? whatsappWith(`Hi Digibuggy, I'd like to book the ₹${SITE.consultRupees} expert consultation for a new PC.`);
  return (
    <section aria-labelledby="begin-title" className="mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
      <SectionHead id="begin-title" label="Where to start" meta="Free quote or a ₹99 expert call" title="Two ways to begin" highlight="your build." />

      <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Link
          href="/get-quote"
          className="group relative flex min-h-[300px] flex-col overflow-hidden rounded-3xl border border-border bg-surface p-6 transition-[translate,border-color] hover:-translate-y-1 hover:border-foreground/30 sm:p-8"
        >
          <div className="flex items-start justify-between">
            <span className="grid size-12 place-items-center rounded-2xl bg-navy text-gold">
              <ListChecks className="size-6" aria-hidden />
            </span>
            <span className="rounded-full bg-ok-tint px-3 py-1 text-xs font-semibold text-ok">Free</span>
          </div>
          <h3 className="mt-8 font-display text-3xl font-bold tracking-[-0.02em]">Get a quote</h3>
          <p className="mt-2 max-w-sm text-muted">
            Tell us your budget and what the PC is for. Our build team sends you a full price list, or you can build it yourself online.
          </p>
          <div aria-hidden className="mt-6 grid max-w-sm grid-cols-2 gap-x-6 gap-y-3 text-[10px] font-semibold tracking-[0.16em] text-dim uppercase">
            <span className="border-b border-dashed border-border-strong pb-1.5">Budget</span>
            <span className="border-b border-dashed border-border-strong pb-1.5">Use</span>
          </div>
          <span className="mt-auto inline-flex items-center gap-2 pt-8 font-semibold">
            Start my quote
            <span className="grid size-8 place-items-center rounded-full bg-navy text-white transition-colors group-hover:bg-accent group-hover:text-accent-ink">
              <ArrowRight className="size-4" aria-hidden />
            </span>
          </span>
        </Link>

        <a
          href={consult}
          target="_blank"
          rel="noopener noreferrer"
          className={`group relative isolate flex min-h-[300px] flex-col overflow-hidden rounded-3xl ${NAVY} p-6 text-white transition-transform hover:-translate-y-1 sm:p-8`}
        >
          <div aria-hidden className="absolute -right-24 -bottom-24 -z-10 size-80 rounded-full bg-[radial-gradient(closest-side,rgb(244_188_68/0.28),transparent)]" />
          <div className="flex items-start justify-between">
            <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-gold ring-1 ring-white/15">
              <Headset className="size-6" aria-hidden />
            </span>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">{formatINR(SITE.consultRupees)}</span>
          </div>
          <h3 className="mt-8 font-display text-3xl font-bold tracking-[-0.02em]">Talk to an expert</h3>
          <p className="mt-2 max-w-sm text-[#d5dde8]">
            Not sure what you need? A Digibuggy build expert plans the PC with you, around your work, your games and your budget.
          </p>
          <span className="mt-auto inline-flex items-center gap-2 pt-8 font-semibold">
            Book a consultation
            <span className="grid size-8 place-items-center rounded-full bg-white text-navy transition-colors group-hover:bg-accent group-hover:text-accent-ink">
              <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </span>
        </a>
      </div>
    </section>
  );
}

function CompatibilityReport() {
  return (
    <section id="how" aria-labelledby="how-title" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:py-24">
      <SectionHead id="how-title" label="Compatibility report" meta="Runs every time you add a part" title="Most builders check the socket." highlight="We check eighteen things." />

      <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative min-h-[360px] overflow-hidden rounded-3xl bg-[#0a0a0c] lg:min-h-0">
          <Image
            src={whitePc}
            alt="A white PC with a glass side panel, built by Digibuggy"
            fill
            sizes="(min-width: 1024px) 460px, 100vw"
            placeholder="blur"
            className="scale-[1.3] object-cover object-[62%_55%]"
          />
          <span className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-navy shadow-lg">
            <span className="grid size-6 place-items-center rounded-full bg-navy text-gold">
              <Check className="size-3" strokeWidth={3} aria-hidden />
            </span>
            Built at Digibuggy
          </span>
          <div className="absolute inset-x-4 bottom-4 flex items-center gap-4 rounded-2xl bg-gold p-4 text-navy">
            <span className="font-display text-5xl leading-none font-bold tracking-tight">18</span>
            <span className="text-sm leading-snug font-medium">
              checks on every build, before it reaches the bench. Then a 24–48 hour stress test on the real PC.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {REPORT.map(({ group, icon: Icon, items }, g) => (
            <div key={group} className="rounded-3xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-3 border-b-2 border-foreground pb-3">
                <span className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-navy text-gold">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="font-display font-bold">{group}</span>
                </span>
                <span className="text-xs whitespace-nowrap text-muted">{items.length} checks</span>
              </div>
              <ul className="mt-1">
                {items.map(([title, text], i) => {
                  const n = OFFSETS[g]! + i + 1;
                  return (
                    <li key={title} className="flex gap-3 border-b border-border py-2.5 last:border-0">
                      <span className="pt-0.5 font-display text-[11px] text-highlight tabular-nums">{String(n).padStart(2, "0")}</span>
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="font-semibold">{title}</span> <span className="text-muted">{text}</span>
                      </span>
                      <Check className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={2.5} aria-label="Checked" />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 sm:pb-24">
      <SectionHead id="faq-title" label="Questions" meta={`${faqs.length} answers`} title="Questions," highlight="answered." />
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
        <div className="flex flex-col">
          <p className="max-w-xs text-sm text-muted">
            Still unsure about a part or a build? Message us, or call{" "}
            <a href={SITE.phone.href} className="font-medium whitespace-nowrap text-foreground underline-offset-2 hover:underline">
              {SITE.phone.display}
            </a>
            .
          </p>
          <a
            href={SITE.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-8 max-w-xs rounded-3xl bg-gold p-5 text-navy transition-transform hover:-translate-y-1 lg:mt-auto"
          >
            <span className="grid size-9 place-items-center rounded-full bg-navy text-gold">
              <WhatsAppIcon className="size-4" />
            </span>
            <span className="mt-4 block font-display text-lg font-bold">Talk to Digibuggy</span>
            <span className="mt-1 block text-sm">Ask about a build, a part or a quote.</span>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1.5 text-xs font-semibold text-white">
              Message on WhatsApp <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </a>
        </div>
        <div className="border-t-2 border-foreground">
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-4 shrink-0 text-dim transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="-mt-1 pb-5 pr-10 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function SignOff() {
  return (
    <section className={`relative isolate overflow-hidden ${NAVY} px-5 py-20 text-white sm:py-24`}>
      <div aria-hidden className="absolute -top-40 right-0 -z-10 size-[560px] rounded-full bg-[radial-gradient(closest-side,rgb(244_188_68/0.14),transparent)]" />
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-gold uppercase">No sign-up needed</p>
          <h2 className="mt-4 max-w-2xl font-display text-[clamp(34px,4.6vw,60px)] leading-[1.03] font-bold tracking-[-0.025em]">
            Your next PC, <span className="text-gold">checked properly.</span>
          </h2>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/beginner" className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold">
              Build it for me <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/advanced" className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white/10">
              Pick my own parts
            </Link>
          </div>
        </div>

        <div className="relative w-full max-w-sm rotate-[-1.5deg] rounded-2xl bg-white p-6 text-[#1c2433] shadow-[0_30px_70px_-25px_rgb(0_0_0/0.7)]">
          <p className="text-[9px] font-bold tracking-[0.3em] text-navy">EVERY BUILD COMES WITH</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              `${SITE.warrantyYears}-year warranty, with original invoices`,
              "Parts opened in front of you, in store or on video",
              "24–48 hour stress test before handover",
              `See it at our ${SITE.store} store before you pay`,
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-end justify-between gap-4">
            <div className="flex-1">
              <div className="h-8 border-b border-dashed border-[#b8c0cf]" />
              <p className="mt-1.5 text-[10px] tracking-[0.14em] text-[#5b6475] uppercase">Your signature</p>
            </div>
            <img src="/quotation/bee.png" alt="" aria-hidden className="size-12 opacity-80" />
          </div>
        </div>
      </div>
    </section>
  );
}

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export default function HomePage() {
  return (
    <div className="doc-root">
      <JsonLd data={faqSchema} />
      <Hero />
      <BeginOptions />
      <CompatibilityReport />
      <Suspense fallback={<ReadyBuilds prices={null} />}>
        <ReadyBuildsWithPrices />
      </Suspense>
      <Suspense fallback={null}>
        <GoogleReviews />
      </Suspense>
      <Faq />
      <SignOff />
    </div>
  );
}
