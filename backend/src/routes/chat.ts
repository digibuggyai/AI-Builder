import type { Build } from "@pcb/shared";
import { Hono } from "hono";
import { z } from "zod";
import { type ChatMessage, chatWithTools, hasOpenAIKey, OpenAIError } from "../ai/openai";
import { systemPrompt } from "../chat/prompt";
import { buildSummary, runTool, TOOLS } from "../chat/tools";
import { getCatalog } from "../context";
import { createLead } from "../leads/service";
import { indianMobile } from "./quotes";

export const chatRoutes = new Hono();

const MAX_ROUNDS = 6;
const LIMIT = { requests: 30, windowMs: 10 * 60_000 };

const body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(30)
    .refine((m) => m.at(-1)!.role === "user", "The last message must be from the user"),
});

const hits = new Map<string, number[]>();

function allowed(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < LIMIT.windowMs);
  if (recent.length >= LIMIT.requests) return false;
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

chatRoutes.post("/chat", async (c) => {
  if (!hasOpenAIKey()) return c.json({ error: "Chat isn't set up yet. Message us on WhatsApp instead." }, 503);

  const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allowed(ip)) return c.json({ error: "Too many messages. Try again in a few minutes, or message us on WhatsApp." }, 429);

  const parsed = body.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid chat" }, 400);

  const catalog = await getCatalog();
  const messages: ChatMessage[] = [{ role: "developer", content: systemPrompt() }, ...parsed.data.messages.slice(-12)];
  const builds: { label: string; build: Build }[] = [];
  let choices: string[] = [];
  let contactSaved = false;

  const respond = (reply: string) => {
    const seen = new Set<string>();
    const cards = builds
      .filter(({ build }) => {
        const key = Object.values(build).map((p) => p?.slug).join("|");
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(-3)
      .map(({ label, build }) => ({ label, ...buildSummary(build) }));
    return c.json({ reply, builds: cards, choices, contactSaved });
  };

  try {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const answer = await chatWithTools(messages, TOOLS);

      if (answer.toolCalls.length === 0) {
        return respond(answer.content?.trim() || "Sorry, I couldn't answer that. Please try asking another way.");
      }

      messages.push({ role: "assistant", content: answer.content, tool_calls: answer.toolCalls });
      for (const call of answer.toolCalls) {
        if (call.function.name === "request_callback") {
          const result = await saveCallback(call.function.arguments, builds.at(-1));
          if (result.ok) contactSaved = true;
          messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
          continue;
        }
        const outcome = runTool(catalog, call.function.name, call.function.arguments);
        if (outcome.build && Object.keys(outcome.build).length > 0) builds.push({ label: outcome.label ?? "Your build", build: outcome.build });
        if (outcome.choices) choices = outcome.choices;
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(outcome.result) });
      }
    }
    return respond("That took too many steps. Could you ask a simpler question?");
  } catch (err) {
    if (err instanceof OpenAIError) {
      console.error("Chat failed:", err.message);
      return c.json({ error: "The assistant is busy right now. Try again, or message us on WhatsApp." }, err.status === 429 ? 429 : 502);
    }
    throw err;
  }
});

const callbackArgs = z.object({
  name: z.string().trim().min(2).max(80),
  phone: indianMobile,
  summary: z.string().trim().max(1000),
  budget_rupees: z.number().int().positive().max(10_000_000).nullable(),
});

async function saveCallback(raw: string, last: { label: string; build: Build } | undefined) {
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Arguments were not valid JSON" };
  }
  const parsed = callbackArgs.safeParse(json);
  if (!parsed.success) {
    const phoneIssue = parsed.error.issues.some((i) => i.path[0] === "phone");
    return { ok: false, error: phoneIssue ? "That isn't a valid 10-digit Indian mobile number. Ask the customer to check it." : "Ask for the customer's name." };
  }
  const { name, phone, summary, budget_rupees } = parsed.data;
  const parts = last ? Object.values(last.build).filter((p) => p != null) : [];
  await createLead({
    source: "chat",
    name,
    phone,
    details: {
      summary,
      budgetRupees: budget_rupees ?? undefined,
      buildName: last ? `Chat build: ${last.label}` : undefined,
      totalRupees: parts.length ? parts.reduce((sum, p) => sum + (p.priceRupees ?? 0), 0) + 2_000 : undefined,
      items: parts.map((p) => p.name),
    },
  });
  return { ok: true };
}
