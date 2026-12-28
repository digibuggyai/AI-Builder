import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { whatsappWith } from "@/lib/site";
import { WA_TEXT } from "@/lib/whatsapp-text";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page doesn't exist. Start a new PC build or message Digibuggy for help.",
};

const MODES = [
  { href: "/beginner", label: "Beginner", text: "Tell us your use and budget" },
  { href: "/advanced", label: "Advanced", text: "Choose every part yourself" },
];

export default function NotFound() {
  return (
    <section className="relative isolate mx-auto max-w-6xl overflow-hidden px-4 pt-10 pb-20 sm:pt-16 sm:pb-28">
      <p
        aria-hidden
        className="pointer-events-none absolute -top-4 right-0 -z-10 font-display text-[clamp(140px,30vw,340px)] leading-none font-extrabold tracking-[-0.06em] text-foreground/[0.05] select-none"
      >
        404
      </p>

      <p className="text-xs font-semibold tracking-[0.16em] text-accent-text uppercase">Error 404</p>
      <h1 className="mt-3 max-w-2xl font-display text-[clamp(34px,6vw,60px)] leading-[1.03] font-bold tracking-[-0.02em]">
        This page isn&apos;t part of the build.
      </h1>
      <p className="mt-4 max-w-md text-lg text-muted">
        The link may be old or mistyped. Start a build below, or message us and we&apos;ll help.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold">
          Back to home
        </Link>
        <a
          href={whatsappWith(WA_TEXT.notFound)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold"
        >
          <WhatsAppIcon className="size-4" /> Ask us on WhatsApp
        </a>
      </div>

      <ul className="mt-14 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {MODES.map((m) => (
          <li key={m.href}>
            <Link
              href={m.href}
              className="group flex h-full items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent"
            >
              <span>
                <span className="block font-display text-lg font-bold">{m.label}</span>
                <span className="mt-0.5 block text-sm text-muted">{m.text}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-dim transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
