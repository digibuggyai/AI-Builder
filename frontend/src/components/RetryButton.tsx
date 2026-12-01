"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function RetryButton({ label = "Try again" }: { label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      onClick={() => start(() => router.refresh())}
      disabled={pending}
      className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-semibold"
    >
      <RotateCcw className={`size-4 ${pending ? "animate-spin" : ""}`} aria-hidden />
      {pending ? "Trying again…" : label}
    </button>
  );
}
