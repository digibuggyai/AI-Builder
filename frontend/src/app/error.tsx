"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { whatsappWith } from "@/lib/site";
import { WA_TEXT } from "@/lib/whatsapp-text";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto max-w-xl px-4 py-20 text-center sm:py-28">
      <p className="text-xs font-semibold tracking-[0.16em] text-error uppercase">Something broke</p>
      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">This page hit a problem.</h1>
      <p className="mt-3 text-muted">
        It&apos;s on our side, not yours. Try again, and if it keeps happening, message us and we&apos;ll sort your build out directly.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button type="button" onClick={() => retry()} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-semibold">
          <RotateCcw className="size-4" aria-hidden /> Try again
        </button>
        <a
          href={whatsappWith(WA_TEXT.error)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-semibold"
        >
          <WhatsAppIcon className="size-4" /> WhatsApp us
        </a>
      </div>
      <Link href="/" className="mt-6 inline-block text-sm text-muted hover:text-foreground">
        Back to the home page
      </Link>
    </section>
  );
}
