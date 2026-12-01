"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useEffect, useState } from "react";
import { dismiss, subscribe, type Toast } from "@/lib/toast";

const STYLE = {
  success: { Icon: CircleCheck, tone: "text-ok" },
  error: { Icon: CircleAlert, tone: "text-error" },
  info: { Icon: Info, tone: "text-accent-text" },
};

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);

  useEffect(() => subscribe(setItems), []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-20 z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:top-auto sm:right-5 sm:bottom-5 sm:items-end"
    >
      {items.map((t) => {
        const { Icon, tone } = STYLE[t.kind];
        return (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className="toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-border bg-surface p-3.5 pr-2 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)]"
          >
            <Icon className={`mt-0.5 size-5 shrink-0 ${tone}`} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t.title}</p>
              {t.text && <p className="mt-0.5 text-sm text-muted">{t.text}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
              className="grid size-7 shrink-0 place-items-center rounded-full text-dim hover:bg-surface-2 hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
