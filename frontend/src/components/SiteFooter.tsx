import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { SITE } from "@/lib/site";
import { FooterWordmark } from "./FooterWordmark";

type FooterLink = { label: string; href: string };

const MAIN = "https://digibuggy.com";

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Quick links",
    links: [
      { label: "Home", href: MAIN },
      { label: "About & Contact", href: `${MAIN}/about` },
      { label: "AI PC-Builder", href: "/" },
      { label: "Blogs", href: `${MAIN}/blogs` },
      { label: "Consultation", href: `${MAIN}/consultation` },
    ],
  },
  {
    title: "Featured PCs",
    links: [
      { label: "Gaming Rigs", href: `${MAIN}/products/gaming-rigs` },
      { label: "Workstation", href: `${MAIN}/products/workstation` },
      { label: "Content Creation", href: `${MAIN}/products/content-creation` },
      { label: "NAS", href: "https://www.nastown.com/" },
    ],
  },
  {
    title: "Policies",
    links: [
      { label: "Privacy Policy", href: `${MAIN}/privacy-policy` },
      { label: "Terms of Service", href: `${MAIN}/terms-and-conditions` },
      { label: "Shipping Policy", href: `${MAIN}/shipping-policy` },
      { label: "Warranty Policy", href: `${MAIN}/legal/warranty` },
      { label: "Drivers & Software", href: `${MAIN}/drivers-and-softwares` },
      { label: "FAQs", href: `${MAIN}/help/faq` },
    ],
  },
];

const ICON = { viewBox: "0 0 24 24", className: "size-[18px]", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const SOCIALS: { label: string; href: string; icon: ReactNode }[] = [
  {
    label: "Facebook",
    href: SITE.social.facebook,
    icon: (
      <svg {...ICON} aria-hidden>
        <path d="M15.5 3.5h-2.2c-2 0-3.3 1.3-3.3 3.4v2.6H7.8v3.1H10v7.9h3.2v-7.9h2.5l.4-3.1h-2.9V7.3c0-.8.3-1.2 1.1-1.2h1.2z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: SITE.social.instagram,
    icon: (
      <svg {...ICON} aria-hidden>
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
        <circle cx="12" cy="12" r="3.9" />
        <circle cx="17.1" cy="6.9" r="0.6" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: "YouTube",
    href: SITE.social.youtube,
    icon: (
      <svg {...ICON} aria-hidden>
        <rect x="2.8" y="5.5" width="18.4" height="13" rx="4" />
        <path d="m10.2 9.4 4.6 2.6-4.6 2.6z" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: SITE.social.linkedin,
    icon: (
      <svg {...ICON} aria-hidden>
        <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
        <path d="M8 10.5v5.5M8 7.9v.1M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.3-2.6s2.2.9 2.2 2.5V16" />
      </svg>
    ),
  },
];

const WORDMARK = {
  "--wm-edge": "rgb(255 255 255 / 0.03)",
  "--wm-center": "rgb(255 255 255 / 0.1)",
  "--wm-glow": "#f4bc44",
  "--wm-shadow": "rgb(244 188 68 / 0.35)",
} as CSSProperties;

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

const heading = "font-display text-sm font-bold tracking-[0.18em] text-white uppercase";
const linkClass = "transition-colors hover:text-gold focus-visible:text-gold";

function FooterAnchor({ link }: { link: FooterLink }) {
  return link.href.startsWith("/") ? (
    <Link href={link.href} className={linkClass}>
      {link.label}
    </Link>
  ) : (
    <a href={link.href} target="_blank" rel="noopener" className={linkClass}>
      {link.label}
    </a>
  );
}

export function SiteFooter() {
  return (
    <footer className="overflow-hidden bg-navy text-[#d5dde8]">
      <div className="mx-auto max-w-6xl px-4 pt-12 sm:pt-16">
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr_1.25fr]">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" aria-label="Digibuggy AI PC Builder, home" className="inline-block">
              <img src="/brand/digibuggy-logo-white.png" alt="Digibuggy" width={720} height={80} className="h-6 w-auto sm:h-7" />
            </Link>
            <p className="mt-5 max-w-sm leading-relaxed">Custom gaming PCs, workstations and NAS solutions for gamers, creators and professionals.</p>
            <ul className="mt-6 flex gap-3" aria-label="Digibuggy on social media">
              {SOCIALS.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Digibuggy on ${s.label}`}
                    className="grid size-11 place-items-center rounded-full ring-1 ring-white/25 transition-colors hover:bg-white/10 hover:text-gold hover:ring-gold/60"
                  >
                    {s.icon}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Footer" className="contents">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h2 className={heading}>{column.title}</h2>
                <ul className="mt-5 space-y-3.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterAnchor link={link} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div>
            <h2 className={heading}>Visit us</h2>
            <address className="mt-5 leading-relaxed not-italic">
              207, Second Floor,
              <br />
              Mansarovar Building, 90
              <br />
              Nehru Place, New Delhi {SITE.address.postalCode}
            </address>
            <a href={SITE.directions} target="_blank" rel="noopener noreferrer" className="group mt-4 inline-flex items-center gap-1.5 font-semibold text-gold hover:text-[#f7cb68]">
              Get directions <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </a>
            <ul className="mt-4 space-y-3">
              <li>
                <a href={SITE.storePhone.href} className={`tabular-nums ${linkClass}`}>
                  {SITE.storePhone.display}
                </a>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`} className={`break-all ${linkClass}`}>
                  {SITE.email}
                </a>
              </li>
              <li className="text-sm text-[#d5dde8]/70">{SITE.hours}</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/15 pt-6 text-sm text-[#d5dde8]/70 sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> Digibuggy. All rights reserved.
          </p>
          <p>Prices in Indian rupees, confirmed at the store before you pay.</p>
        </div>
      </div>

      <div className="mt-10" style={WORDMARK}>
        <FooterWordmark />
      </div>
    </footer>
  );
}
