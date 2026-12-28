import { PREBUILD_PAGES } from "@pcb/shared";

export const WA_TEXT = {
  general: "Hi Digibuggy, I'd like help planning a new PC.",
  home: "Hi Digibuggy, I have a question about a PC build, a part or a quote. Can you help?",
  error: "Hi Digibuggy, your PC builder site showed me an error. Can you help me plan my PC here instead?",
  notFound: "Hi Digibuggy, I couldn't find a page on your PC builder site. Can you help me with what I was looking for?",
  catalogDown: "Hi Digibuggy, the parts list isn't loading on your site. Can you help me plan my PC here instead?",
};

export function pageText(path: string): string {
  if (path.startsWith("/beginner")) return "Hi Digibuggy, I'm using your PC planner and need help choosing the right build for me.";
  if (path.startsWith("/advanced")) return "Hi Digibuggy, I'm building a custom PC on your site and have a question about the parts.";
  if (path.startsWith("/builds/")) {
    const page = PREBUILD_PAGES.find((p) => path === `/builds/${p.path}`);
    if (page) return `Hi Digibuggy, I'm looking at your ${page.heading.toLowerCase()}. Can you help me pick the right one?`;
  }
  if (path.startsWith("/builds")) return "Hi Digibuggy, I'm looking at your ready-to-buy PC builds. Can you help me pick one?";
  if (path.startsWith("/quotation") || path.startsWith("/quote")) return "Hi Digibuggy, I have a question about a quotation from your site.";
  if (path.startsWith("/get-quote")) return "Hi Digibuggy, I'd like a quotation for a new PC.";
  return WA_TEXT.general;
}

export function chatFallbackText(question?: string): string {
  const asked = question?.trim().replace(/\s+/g, " ").slice(0, 300);
  return asked
    ? `Hi Digibuggy, your AI assistant couldn't answer me, so I'd like to ask a person.\n\nMy question: "${asked}"`
    : "Hi Digibuggy, your AI assistant couldn't answer me, so I'd like to ask a person about my PC.";
}

export function quoteFollowUpText(name: string, use: string, budget: string): string {
  const first = name.trim().split(" ")[0];
  return `Hi Digibuggy, I'm ${first}. I just sent a quote request on your site for ${use ? `a ${use.toLowerCase()} PC` : "a new PC"}${budget ? ` (budget ${budget})` : ""}. Can we go over it now?`;
}
