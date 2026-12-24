"use client";

import { useEffect } from "react";
import { trackTap } from "@/lib/leads";

export function LeadTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || !/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(link.href)) return;
      const text = new URL(link.href).searchParams.get("text");
      trackTap(text, link.dataset.lead);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
