"use client";

import { Download } from "lucide-react";
import { useEffect } from "react";

export function PrintButton({ auto = false }: { auto?: boolean }) {
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [auto]);

  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-semibold"
    >
      <Download className="size-4" aria-hidden /> Download PDF
    </button>
  );
}
