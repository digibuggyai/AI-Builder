import { CATEGORIES, type Catalog, type Category, type Selection } from "@pcb/shared";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { chatJson, hasOpenAIKey, OpenAIError, type ChatMessage } from "../ai/openai";
import { rateLimit } from "../auth/limits";
import { getCatalog } from "../context";

export const importRoutes = new Hono();

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;

const importBody = z.union([
  z.object({ text: z.string().trim().min(3).max(20_000) }),
  z.object({ imageBase64: z.string().min(100).max(9_000_000), mediaType: z.enum(IMAGE_TYPES) }),
]);

const answerSchema = z.object({
  items: z.array(
    z.object({
      line: z.string(),
      category: z.enum(CATEGORIES).nullable(),
      slug: z.string().nullable(),
      confidence: z.enum(["high", "medium", "low"]),
    }),
  ),
});

const SYSTEM = `You read PC build lists: typed lists, shop quotations, invoices, chat messages, and screenshots or photos of them.
For every PC part in the input, find the matching product in the catalogue below.
Rules:
- Only use slugs that appear in the catalogue. If the exact product isn't listed, set slug to null.
- A different capacity, wattage, size or colour of the same model is not a match.
- Leave out things that aren't PC parts: keyboard, mouse, headphones, software licences, assembly, shipping, taxes.
- "line" is the part exactly as written in the input.
- confidence: "high" = clearly the same model, "medium" = very likely, "low" = a guess.`;

const answerJsonSchema = {
  name: "build_list_matches",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["items"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["line", "category", "slug", "confidence"],
          properties: {
            line: { type: "string" },
            category: { type: ["string", "null"], enum: [...CATEGORIES, null] },
            slug: { type: ["string", "null"] },
            confidence: { type: "string", enum: ["high", "medium", "low"] },
          },
        },
      },
    },
  },
};

function catalogText(catalog: Catalog): string {
  return CATEGORIES.map((c) => `## ${c}\n${catalog[c].map((p) => `${p.slug} | ${p.name}`).join("\n")}`).join("\n\n");
}

importRoutes.post(
  "/import",
  rateLimit({ windowMs: 60 * 60_000, max: 15, message: "Too many imports. Try again in an hour, or send us your list on WhatsApp." }),
  bodyLimit({
    maxSize: 10 * 1024 * 1024,
    onError: (c) => c.json({ error: "That file is too big. Use an image under 5 MB." }, 413),
  }),
  async (c) => {
    if (!hasOpenAIKey()) return c.json({ error: "Import isn't set up on this server yet." }, 503);

    const parsed = importBody.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Send a parts list as text, or an image of one." }, 400);

    const catalog = await getCatalog();

    const userMessage: ChatMessage =
      "text" in parsed.data
        ? { role: "user", content: `<build_list>
${parsed.data.text}
</build_list>` }
        : {
            role: "user",
            content: [
              { type: "text", text: "This image shows a PC build list. Read every part in it." },
              { type: "image_url", image_url: { url: `data:${parsed.data.mediaType};base64,${parsed.data.imageBase64}` } },
            ],
          };

    let raw: unknown;
    try {
      raw = await chatJson(
        [{ role: "developer", content: `${SYSTEM}

<catalogue>
${catalogText(catalog)}
</catalogue>` }, userMessage],
        answerJsonSchema,
      );
    } catch (err) {
      const status = err instanceof OpenAIError ? err.status : 0;
      if (status === 429) return c.json({ error: "Too many imports right now. Try again in a minute." }, 429);
      if (status === 400 || status === 422) return c.json({ error: "We couldn't read that. Try a clearer image or paste the text." }, 422);
      console.error("Import failed:", err);
      return c.json({ error: "Import failed. Try again." }, 502);
    }

    const result = answerSchema.safeParse(raw);
    if (!result.success) return c.json({ error: "We couldn't read that input." }, 422);

    const selection: Selection = {};
    const unmatched: string[] = [];
    const extras: string[] = [];

    for (const item of result.data.items) {
      const category = item.category as Category | null;
      const part = category && item.slug ? catalog[category].find((p) => p.slug === item.slug) : undefined;
      if (!category || !part || item.confidence === "low") {
        unmatched.push(item.line);
      } else if (selection[category]) {
        extras.push(item.line);
      } else {
        selection[category] = part.slug;
      }
    }

    return c.json({ selection, matched: Object.keys(selection).length, unmatched, extras });
  },
);
