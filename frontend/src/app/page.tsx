import { ArrowRight, ArrowUpRight, Check, ChevronDown, Gamepad2, Headset, ListChecks } from "lucide-react";
import Image from "next/image";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleReviews } from "@/components/GoogleReviews";
import { JsonLd } from "@/components/JsonLd";
import { LivePc } from "@/components/LivePc";
import { HeroModes } from "@/components/ModeCards";
import { PcAnatomy, type PartStats } from "@/components/PcAnatomy";
import { ReadyBuilds } from "@/components/ReadyBuilds";
import { getCatalog } from "@/lib/catalog";
import { formatINR } from "@/lib/parts";
import { SITE, whatsappWith } from "@/lib/site";
import whitePc from "../../public/builds/white.jpg";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

const checks = [
  { title: "Socket and memory", text: "CPU, motherboard and RAM have to agree: AM4, AM5 or LGA1700, DDR4 or DDR5." },
  { title: "Case clearance", text: "GPU length, cooler height, radiator and board size, in millimetres." },
  { title: "Cooling", text: "The cooler has to handle the CPU's heat, with room to spare." },
  { title: "Power", text: "CPU boost plus GPU load, with about 30% spare on the supply." },
];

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
    a: "Beginner if it's your first PC or you just want a build that works. Pro if you know the basics and want help choosing each part. Advanced if you already know what you want.",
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
    q: "What does Pre-book mean?",
    a: "The part isn't on our shelf today. We order it for you, and we'll tell you when it arrives before you pay.",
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

function Eyebrow({ children, light }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-[11px] font-semibold tracking-[0.16em] uppercase ${light ? "text-white/60" : "text-muted"}`}>{children}</p>
  );
}

async function AnatomyWithStats() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  let stats: PartStats | null = null;
  try {
    const catalog = await getCatalog();
    const parts = ["cpu", "motherboard", "ram", "gpu", "storage", "psu", "cooler", "case"] as const;
    stats = Object.fromEntries(
      parts.map((p) => {
        const list = catalog[p] as { inStock: boolean; brand: string }[];
        return [p, { total: list.length, inStock: list.filter((x) => x.inStock).length, brands: new Set(list.map((x) => x.brand)).size }];
      }),
    ) as PartStats;
  } catch {
    stats = null;
  }
  return <PcAnatomy stats={stats} />;
}

function BeginOptions() {
  const consult = SITE.consultUrl ?? whatsappWith(`Hi Digibuggy, I'd like to book the ₹${SITE.consultRupees} expert consultation for a new PC.`);
  return (
    <section aria-labelledby="begin-title" className="mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <Eyebrow>Where to start</Eyebrow>
          <h2 id="begin-title" className="mt-3 font-display text-[clamp(30px,3.6vw,46px)] leading-[1.05] font-bold tracking-[-0.035em]">
            Two ways to begin
            <br />
            <span className="text-dim">your build.</span>
          </h2>
        </div>
        <p className="max-w-xs text-muted lg:text-right">Plan it yourself in a few minutes, or sit down with one of our build experts first.</p>
      </div>

      <div className="mt-10 grid gap-3 md:grid-cols-2">
        <Link
          href="/get-quote"
          className="group relative flex min-h-[300px] flex-col overflow-hidden rounded-3xl border border-border bg-surface p-6 transition-transform hover:-translate-y-1 sm:p-8"
        >
          <div className="flex items-start justify-between">
            <span className="grid size-12 place-items-center rounded-2xl bg-surface-2">
              <ListChecks className="size-6" aria-hidden />
            </span>
            <span className="rounded-full bg-ok-tint px-3 py-1 text-xs font-semibold text-ok">Free</span>
          </div>
          <h3 className="mt-8 font-display text-3xl font-bold tracking-[-0.03em]">Get a quote</h3>
          <p className="mt-2 max-w-sm text-muted">
            Build your PC online and get a full price list. Choose Beginner, Pro or Advanced, whichever suits how much you want to decide.
          </p>
          <span className="mt-auto inline-flex items-center gap-2 pt-8 font-semibold">
            Start my quote
            <span className="grid size-8 place-items-center rounded-full bg-foreground text-background transition-colors group-hover:bg-accent group-hover:text-accent-ink">
              <ArrowRight className="size-4" aria-hidden />
            </span>
          </span>
        </Link>

        <a
          href={consult}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative isolate flex min-h-[300px] flex-col overflow-hidden rounded-3xl bg-[#0a0a0c] p-6 text-white transition-transform hover:-translate-y-1 sm:p-8"
        >
          <div
            aria-hidden
            className="absolute -right-24 -bottom-24 -z-10 size-80 rounded-full bg-[radial-gradient(closest-side,rgb(245_160_40/0.45),transparent)]"
          />
          <div className="flex items-start justify-between">
            <span className="grid size-12 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <Headset className="size-6" aria-hidden />
            </span>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">{formatINR(SITE.consultRupees)}</span>
          </div>
          <h3 className="mt-8 font-display text-3xl font-bold tracking-[-0.03em]">Talk to an expert</h3>
          <p className="mt-2 max-w-sm text-white/70">
            Not sure what you need? A Digibuggy build expert plans the PC with you, around your work, your games and your budget.
          </p>
          <span className="mt-auto inline-flex items-center gap-2 pt-8 font-semibold">
            Book a consultation
            <span className="grid size-8 place-items-center rounded-full bg-white text-[#111] transition-colors group-hover:bg-accent group-hover:text-accent-ink">
              <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </span>
        </a>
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
    <>
      <JsonLd data={faqSchema} />
      <section className="relative isolate overflow-hidden bg-[#0a0a0c] text-white">
        <div
          aria-hidden
          className="absolute -bottom-56 -left-32 -z-10 size-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(245_160_40/0.42),transparent)]"
        />
        <div className="relative mx-auto flex min-h-[min(100svh,860px)] max-w-6xl px-5 pt-32 pb-12">
          <LivePc className="pc-fade absolute top-1/2 right-[-20%] -z-10 w-[90%] -translate-y-1/2 opacity-35 sm:right-[-6%] sm:w-[62%] lg:right-0 lg:w-[min(48%,560px)] lg:opacity-100" />
            <div className="flex flex-col justify-between gap-16 self-stretch">
              <div>
                <h1 className="max-w-xl">
                  <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/80 ring-1 ring-white/15">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                    Digibuggy AI PC Builder
                  </span>
                  <span className="block font-display text-[clamp(38px,5.2vw,68px)] leading-[1.02] font-bold tracking-[-0.04em]">
                    Build a PC that
                    <br />
                    <span className="text-white/50">works the first time.</span>
                  </span>
                </h1>
                <p className="mt-5 max-w-md text-white/70">
                  The AI PC builder for India. Tell it what you need, or pick every part yourself. Each part is checked against the rest, with live prices in rupees.
                </p>
                <HeroModes />
              </div>
              <dl className="flex flex-wrap gap-x-10 gap-y-4">
                {[
                  ["18", "compatibility checks"],
                  ["10", "use cases"],
                  [`${SITE.warrantyYears} yr`, "warranty on every build"],
                ].map(([n, label]) => (
                  <div key={label}>
                    <dt className="font-display text-2xl font-bold">{n}</dt>
                    <dd className="text-sm text-white/60">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>
        </div>
      </section>

      <BeginOptions />

      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:py-24">
        <div className="max-w-2xl sm:ml-auto sm:text-right">
          <Eyebrow>What gets checked</Eyebrow>
          <h2 className="mt-3 font-display text-[clamp(30px,3.6vw,46px)] leading-[1.05] font-bold tracking-[-0.035em]">
            Most builders check the socket.
            <br />
            <span className="text-dim">We check eighteen things.</span>
          </h2>
          <p className="mt-4 text-muted">Size, power, heat and memory, every time you add a part.</p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-[1.1fr_0.75fr_1fr]">
          <div className="relative min-h-[320px] overflow-hidden rounded-3xl bg-[#0a0a0c] sm:min-h-[420px]">
            <Image
              src={whitePc}
              alt="A white PC with a glass side panel, built by Digibuggy"
              fill
              sizes="(min-width: 1024px) 440px, 100vw"
              placeholder="blur"
              className="scale-[1.35] object-cover object-[62%_55%]"
            />
            <span className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-[#15140f] shadow-lg">
              <span className="grid size-6 place-items-center rounded-full bg-[#15140f] text-white">
                <Check className="size-3" strokeWidth={3} aria-hidden />
              </span>
              Built at Digibuggy
            </span>
          </div>

          <div className="grid gap-4">
            <div className="flex min-h-[190px] flex-col justify-between rounded-3xl bg-[linear-gradient(150deg,#ffc95c,#f59a2a_55%,#ec6e1f)] p-6 text-[#1f1203]">
              <span className="font-display text-6xl leading-none font-bold tracking-tight">18</span>
              <span className="text-sm font-medium">compatibility checks on every build</span>
            </div>
            <div className="flex min-h-[210px] flex-col justify-between rounded-3xl bg-surface-2 p-6">
              <span className="grid size-11 place-items-center self-end rounded-full bg-foreground text-background">
                <Gamepad2 className="size-5" aria-hidden />
              </span>
              <div>
                <span className="font-display text-6xl leading-none font-bold tracking-tight">10</span>
                <span className="mt-2 block text-sm text-muted">use cases, from esports to AI work</span>
              </div>
            </div>
          </div>

          <ol className="flex flex-col">
            {checks.map((c, i) => (
              <li key={c.title} className="border-b border-border py-5 first:pt-1">
                <p className="flex items-baseline gap-3 font-semibold">
                  <span className="font-display text-xs tabular-nums text-dim">{String(i + 1).padStart(2, "0")}</span>
                  {c.title}
                </p>
                <p className="mt-1.5 pl-7 text-sm text-muted">{c.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Suspense fallback={<PcAnatomy stats={null} />}>
        <AnatomyWithStats />
      </Suspense>

      <ReadyBuilds />

      <Suspense fallback={null}>
        <GoogleReviews />
      </Suspense>

      <section id="faq" className="mx-auto grid max-w-6xl scroll-mt-24 grid-cols-1 gap-10 px-4 pb-16 sm:pb-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
        <div className="flex flex-col">
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="mt-3 font-display text-[clamp(30px,3.6vw,46px)] leading-[1.05] font-bold tracking-[-0.035em]">
            Questions,
            <br />
            <span className="text-dim">answered.</span>
          </h2>
          <p className="mt-4 max-w-xs text-sm text-muted">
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
            className="group mt-8 max-w-xs rounded-3xl bg-[linear-gradient(150deg,#ffc95c,#f59a2a_55%,#ec6e1f)] p-5 text-[#1f1203] transition-transform hover:-translate-y-1 lg:mt-auto"
          >
            <span className="grid size-9 place-items-center rounded-full bg-[#1f1203] text-white">
              <WhatsAppIcon className="size-4" />
            </span>
            <span className="mt-4 block font-display text-lg font-bold">Talk to Digibuggy</span>
            <span className="mt-1 block text-sm">Ask about a build, a part or a quote.</span>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold">
              Message on WhatsApp <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </a>
        </div>
        <div className="border-t border-border">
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
      </section>

      <section>
        <div className="relative isolate overflow-hidden bg-[#0a0a0c] px-6 py-20 text-center text-white sm:py-28">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-[-0.18em] -z-10 font-display text-[19vw] leading-none font-extrabold tracking-[-0.06em] whitespace-nowrap text-white/[0.04] select-none"
          >
            PC BUILDER
          </span>
          <div
            aria-hidden
            className="absolute -top-40 left-1/2 -z-10 size-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(245_160_40/0.22),transparent)]"
          />
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] text-white/75 ring-1 ring-white/15">No sign-up needed</span>
          <h2 className="mx-auto mt-6 max-w-2xl font-display text-[clamp(34px,4.6vw,60px)] leading-[1.03] font-bold tracking-[-0.04em]">
            Your next PC,
            <br />
            <span className="text-white/45">checked properly.</span>
          </h2>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/beginner" className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold">
              Build it for me <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/advanced"
              className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm font-semibold ring-1 ring-white/15 transition-colors hover:bg-white/15"
            >
              Pick my own parts
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
