import { USE_CASE_IDS, USE_CASES } from "./profiles";

export const QUOTE_USES = [...USE_CASE_IDS, "not-sure"] as const;
export type QuoteUse = (typeof QUOTE_USES)[number];

export const quoteUseLabel = (id: string) => (id === "not-sure" ? "Not sure yet" : (USE_CASES[id as keyof typeof USE_CASES]?.label ?? id));

export const QUOTE_BUDGETS = ["Under ₹1 lakh", "₹1 – 1.5 lakh", "₹1.5 – 2.5 lakh", "₹2.5 – 4 lakh", "Above ₹4 lakh", "Not sure yet"] as const;

export const QUOTE_EXTRAS = ["Monitor", "Keyboard and mouse", "Headset", "Windows licence", "UPS"] as const;

export const QUOTE_TIMELINES = ["This week", "This month", "Just exploring"] as const;

export const QUOTE_CONTACT = ["whatsapp", "call"] as const;
