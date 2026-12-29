"use client";

import { useEffect } from "react";
import { newRef, trackTap, withRef } from "@/lib/leads";
import { SITE, whatsappWith } from "@/lib/site";
import { WA_TEXT } from "@/lib/whatsapp-text";

export function LeadTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.href.split("?")[0] !== SITE.whatsapp) return;
      const ref = newRef();
      const text = withRef(new URL(link.href).searchParams.get("text") ?? WA_TEXT.general, ref);
      link.href = whatsappWith(text);
      trackTap(text, ref, link.dataset.lead);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
