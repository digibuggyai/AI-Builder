const API_URL = "https://api.openai.com/v1/chat/completions";

export const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-5-mini";

export class OpenAIError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type ContentPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

export type ChatMessage =
  | { role: "system" | "developer"; content: string }
  | { role: "user"; content: string | ContentPart[] }
  | { role: "assistant"; content: string | null };

type JsonSchema = { name: string; schema: Record<string, unknown> };

export function hasOpenAIKey() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function chatJson(messages: ChatMessage[], format: JsonSchema, timeoutMs = 55_000): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages,
        max_completion_tokens: 8000,
        response_format: { type: "json_schema", json_schema: { name: format.name, strict: true, schema: format.schema } },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    throw new OpenAIError(timedOut ? "OpenAI took too long to answer" : "Couldn't reach OpenAI", 504);
  }

  const data = (await res.json().catch(() => null)) as {
    error?: { message?: string };
    choices?: { finish_reason: string; message: { content: string | null; refusal?: string | null } }[];
  } | null;

  if (!res.ok) throw new OpenAIError(data?.error?.message ?? `OpenAI answered ${res.status}`, res.status);

  const choice = data?.choices?.[0];
  if (!choice || choice.message.refusal) throw new OpenAIError("The model refused this input", 422);
  if (choice.finish_reason === "length" || !choice.message.content) throw new OpenAIError("The answer was cut off", 422);

  try {
    return JSON.parse(choice.message.content);
  } catch {
    throw new OpenAIError("The answer wasn't valid JSON", 422);
  }
}
