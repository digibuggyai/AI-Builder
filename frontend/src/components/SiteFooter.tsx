import { Clock, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { FooterWordmark } from "./FooterWordmark";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

type FooterLink = { label: string; href: string; external?: boolean };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Build",
    links: [
      { label: "Beginner", href: "/beginner" },
      { label: "Pro", href: "/pro" },
      { label: "Advanced", href: "/advanced" },
      { label: "Import a build list", href: "/advanced#import" },
      { label: "Gaming PC builds", href: "/builds/gaming-pc" },
      { label: "Editing PC builds", href: "/builds/video-editing-pc" },
      { label: "AI / ML PC builds", href: "/builds/ai-ml-pc" },
      { label: "All PC builds", href: "/builds" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "What we check", href: "/#how" },
      { label: "Questions", href: "/#faq" },
      { label: "Digibuggy.com", href: "https://digibuggy.com", external: true },
    ],
  },
];

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

const linkClass = "text-foreground/80 transition-colors hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t border-border">
      <div className="mx-auto max-w-6xl px-4 pt-12 sm:pt-14">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_2fr] lg:gap-12">
          <div>
            <Link href="/" aria-label="Digibuggy AI PC Builder, home" className="inline-flex items-center gap-3">
              <img src="/brand/digibuggy-logo-white.png" alt="Digibuggy" width={720} height={80} className="h-5 w-auto light:hidden" />
              <img src="/brand/digibuggy-logo-dark.png" alt="Digibuggy" width={720} height={80} className="hidden h-5 w-auto light:block" />
              <span className="border-l border-border-strong pl-3 font-display text-sm font-bold text-muted">PC Builder</span>
            </Link>
            <p className="mt-5 max-w-sm text-muted">Plan your PC here, then see it, pay and pick it up at our store.</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1.5 text-sm font-medium">
              <ShieldCheck className="size-4 text-ok" aria-hidden /> {SITE.warrantyYears}-year warranty on every build
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">{column.title}</h2>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.external ? (
                        <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                          {link.label}
                        </a>
                      ) : (
                        <Link href={link.href} className={linkClass}>
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="col-span-2 sm:col-span-1">
              <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Visit or call</h2>
              <ul className="mt-4 space-y-3">
                <li>
                  <a href={SITE.phone.href} className={`inline-flex items-center gap-2 ${linkClass}`}>
                    <Phone className="size-4 text-dim" aria-hidden />
                    <span className="tabular-nums">{SITE.phone.display}</span>
                  </a>
                </li>
                <li>
                  <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${linkClass}`}>
                    <WhatsAppIcon className="size-4 text-[#1fa855]" /> WhatsApp us
                  </a>
                </li>
                {SITE.email && (
                  <li>
                    <a href={`mailto:${SITE.email}`} className={`inline-flex items-center gap-2 break-all ${linkClass}`}>
                      <Mail className="size-4 shrink-0 text-dim" aria-hidden /> {SITE.email}
                    </a>
                  </li>
                )}
                <li className="flex items-start gap-2 text-muted">
                  <MapPin className="mt-1 size-4 shrink-0 text-dim" aria-hidden /> {SITE.store}
                </li>
                <li className="flex items-start gap-2 text-muted">
                  <Clock className="mt-1 size-4 shrink-0 text-dim" aria-hidden /> {SITE.hours}
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> Digibuggy. All rights reserved.
          </p>
          <p>Prices in Indian rupees, confirmed at the store before you pay.</p>
        </div>
      </div>

      <div className="mt-10">
        <FooterWordmark />
      </div>
    </footer>
  );
}
