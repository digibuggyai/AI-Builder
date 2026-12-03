"use client";

import { ArrowRight, Clock, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/lib/site";
import { ThemeToggle } from "./ThemeToggle";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

const NAV = [
  { href: "/beginner", label: "Beginner", hint: "Tell us your use and budget" },
  { href: "/pro", label: "Pro", hint: "Our pick at every step" },
  { href: "/advanced", label: "Advanced", hint: "Choose every part yourself" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const onLanding = pathname === "/";
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const lastY = useRef(0);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      setHidden(y > lastY.current && y > 80);
      setAtTop(y < 40);
      lastY.current = y;
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const overHero = onLanding && atTop && !open;
  const close = () => setOpenAt(null);

  return (
    <>
      {open && <div aria-hidden onClick={close} className="no-print fixed inset-0 z-30 bg-black/40 backdrop-blur-[2px] md:hidden" />}
      <header
        className={`fixed inset-x-0 top-3 z-40 px-3 transition-transform duration-300 ease-out ${
          hidden && !open ? "-translate-y-[150%]" : "translate-y-0"
        }`}
      >
        <nav
          aria-label="Main"
          className={`mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border pr-2 pl-5 transition-[background-color,border-color,box-shadow] duration-300 ${
            overHero
              ? "border-transparent bg-transparent text-white"
              : "border-border bg-surface/90 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.18)] backdrop-blur-md"
          }`}
        >
          <Link href="/" onClick={close} aria-label="Digibuggy PC Builder, home" className="flex shrink-0 items-center gap-3">
            {overHero ? (
              <img src="/brand/digibuggy-logo-white.png" alt="Digibuggy" width={720} height={80} className="h-[18px] w-auto sm:h-5" />
            ) : (
              <>
                <img src="/brand/digibuggy-logo-white.png" alt="Digibuggy" width={720} height={80} className="h-[18px] w-auto light:hidden sm:h-5" />
                <img src="/brand/digibuggy-logo-dark.png" alt="Digibuggy" width={720} height={80} className="hidden h-[18px] w-auto light:block sm:h-5" />
              </>
            )}
            <span
              className={`hidden border-l pl-3 font-display text-sm font-bold tracking-wide sm:inline ${
                overHero ? "border-white/25 text-white/70" : "border-border-strong text-muted"
              }`}
            >
              PC Builder
            </span>
          </Link>

          <div className="flex items-center gap-1.5">
            {NAV.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`hidden rounded-full px-3 py-1.5 text-sm font-medium transition-colors md:block ${
                    overHero
                      ? "text-white/75 hover:bg-white/10 hover:text-white"
                      : active
                        ? "bg-surface-2 text-foreground"
                        : "text-muted hover:bg-surface-2 hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <ThemeToggle className={`hidden md:grid ${overHero ? "text-white/75 hover:bg-white/10 hover:text-white" : "text-muted hover:bg-surface-2 hover:text-foreground"}`} />
            <a
              href={SITE.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Digibuggy on WhatsApp"
              className="inline-flex size-10 items-center justify-center gap-2 rounded-full bg-[#25D366] text-white shadow-[0_6px_18px_-8px_rgb(37_211_102/0.7)] transition-[background-color,transform] hover:bg-[#1fbe5b] active:scale-95 lg:w-auto lg:px-4"
            >
              <WhatsAppIcon className="size-[22px] lg:size-[18px]" />
              <span className="hidden text-sm font-semibold lg:inline">WhatsApp</span>
            </a>
            <Link
              href="/beginner"
              className={`hidden h-10 items-center rounded-full px-4 text-sm font-semibold sm:inline-flex transition-colors ${
                overHero ? "bg-white text-[#111] hover:bg-white/90" : "bg-foreground text-background hover:opacity-90"
              }`}
            >
              Start building
            </Link>
            <button
              type="button"
              onClick={() => setOpenAt(open ? null : pathname)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className={`grid size-10 place-items-center rounded-full transition-colors md:hidden ${
                overHero ? "text-white hover:bg-white/10" : "hover:bg-surface-2"
              }`}
            >
              {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            </button>
          </div>
        </nav>

        {open && (
          <div
            id="mobile-menu"
            className="menu-in mx-auto mt-2 max-h-[calc(100svh-6rem)] max-w-6xl overflow-y-auto rounded-3xl border border-border bg-surface p-2 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.45)] md:hidden"
          >
            <p className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-[0.14em] text-dim uppercase">Build your PC</p>
            <ul>
              {NAV.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between gap-3 rounded-2xl px-3 py-3 transition-colors ${
                        active ? "bg-accent-tint" : "hover:bg-surface-2"
                      }`}
                    >
                      <span>
                        <span className="block font-display text-base font-bold">{item.label}</span>
                        <span className="block text-sm text-muted">{item.hint}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-dim" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border p-1 pt-3">
              <a
                href={SITE.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#1fbe5b]"
              >
                <WhatsAppIcon className="size-4" /> WhatsApp
              </a>
              <a href={SITE.phone.href} className="btn-secondary inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold">
                <Phone className="size-4" aria-hidden /> Call us
              </a>
            </div>

            <div className="mt-1 flex items-center justify-between gap-3 px-3 py-2.5 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <Clock className="size-4" aria-hidden /> {SITE.hours}
              </span>
              <ThemeToggle className="grid text-muted hover:bg-surface-2 hover:text-foreground" />
            </div>
          </div>
        )}
      </header>
      {!onLanding && <div aria-hidden className="no-print h-20" />}
    </>
  );
}
