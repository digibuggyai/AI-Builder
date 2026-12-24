import {
  type Build,
  CATEGORIES,
  type Catalog,
  type Category,
  checkBuild,
  checkReadyBuilds,
  type PartByCategory,
  PREBUILD_PAGES,
  PREBUILDS,
  recommendBuild,
  resolveSelection,
  totalRupees,
  USE_CASE_IDS,
  USE_CASES,
  type UseCaseId,
} from "@pcb/shared";
import type { ToolDefinition } from "../ai/openai";

type AnyPart = PartByCategory[Category];

export const SITE_URL = process.env.PUBLIC_SITE_URL ?? "https://aipcbuilder.digibuggy.com";

const HIDDEN = new Set(["id", "buyUrl", "imageUrl", "sku", "details", "slug"]);

function publicPart(part: AnyPart) {
  return Object.fromEntries(Object.entries(part).filter(([k, v]) => !HIDDEN.has(k) && v != null && v !== ""));
}

export function buildSummary(build: Build) {
  return {
    parts: CATEGORIES.filter((c) => build[c]).map((c) => ({
      category: c,
      slug: build[c]!.slug,
      name: build[c]!.name,
      priceRupees: build[c]!.priceRupees,
      inStock: build[c]!.inStock,
    })),
    partsTotalRupees: totalRupees(build),
  };
}

function forModel(build: Build) {
  return CATEGORIES.filter((c) => build[c]).map((c) => ({ category: c, slug: build[c]!.slug, ...publicPart(build[c]!) }));
}

const nullable = (type: string, description: string) => ({ type: [type, "null"], description });

const LABEL = {
  type: "string",
  description: "Short title shown above the build card, like 'Recommended', 'Cheaper option', 'Step up' or 'Your build'.",
};

export const TOOLS: ToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "recommend_build",
      description:
        "Build a complete, compatible PC from live stock for a use case and a budget, with optional preferences. Returns every part with specs, the parts total and how much budget is left. Call it up to 3 times in parallel with different budgets to offer options. The customer sees each build as a card.",
      strict: true,
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["label", "use_case", "budget_rupees", "cpu_brand", "gpu_maker", "min_ram_gb", "min_storage_gb", "keep_parts"],
        properties: {
          label: LABEL,
          use_case: { type: "string", enum: [...USE_CASE_IDS] },
          budget_rupees: { type: "integer", description: "Budget for the parts in rupees, without monitor and without the ₹2,000 assembly." },
          cpu_brand: { type: ["string", "null"], enum: ["Intel", "AMD", null], description: "Only if the customer asked for a CPU brand." },
          gpu_maker: { type: ["string", "null"], enum: ["NVIDIA", "AMD", null], description: "Only if the customer asked, or needs CUDA (AI, Blender OptiX)." },
          min_ram_gb: nullable("integer", "Minimum memory if the customer wants more than usual, like 32 or 64."),
          min_storage_gb: nullable("integer", "Minimum storage in GB, like 2000 for 2 TB."),
          keep_parts: { type: "array", items: { type: "string" }, description: "Slugs of parts the customer insists on. The rest is built around them. Empty if none." },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_parts",
      description: "Search the catalogue in one category. Returns up to 8 parts with specs, price in rupees, stock and slug. Use it to find, compare or price parts, or to find a slug for keep_parts.",
      strict: true,
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["category", "query", "max_price_rupees", "in_stock_only", "sort"],
        properties: {
          category: { type: "string", enum: [...CATEGORIES] },
          query: nullable("string", "Words that must appear in the name, like 'RTX 5060' or '7700X'. Null for any."),
          max_price_rupees: nullable("integer", "Highest price in rupees. Null for no limit."),
          in_stock_only: { type: "boolean", description: "True to skip parts that are on demand (out of stock)." },
          sort: { type: "string", enum: ["cheapest", "priciest"] },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_build",
      description: "Check whether chosen parts work together (socket, memory, power, case and cooler fit) and total their price. Use it after swapping a part. The customer sees the result as a build card.",
      strict: true,
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["label", ...CATEGORIES],
        properties: {
          label: LABEL,
          ...Object.fromEntries(CATEGORIES.map((c) => [c, nullable("string", `Slug of the ${c}, or null.`)])),
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "ready_builds",
      description:
        "List Digibuggy's tested ready builds from the store brochures, with today's price when every part is priced (otherwise the listed price), a link to their page and a link to a downloadable quotation. Mention one when it closely fits the customer, especially for white builds or when they want a proven setup.",
      strict: true,
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["use", "max_price_rupees"],
        properties: {
          use: { type: ["string", "null"], enum: [...PREBUILDS.map((r) => r.slug), null], description: "Kind of build, or null for all." },
          max_price_rupees: nullable("integer", "Highest price in rupees, or null."),
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "offer_choices",
      description:
        "Show 2 to 5 tap-to-answer buttons under your next message, so the customer can reply with one tap. Use it whenever you ask a question with clear answers, like the use, the budget or a preference.",
      strict: true,
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["choices"],
        properties: {
          choices: { type: "array", items: { type: "string" }, description: "Short replies in the customer's words, at most 5 words each, like 'Gaming at 1440p' or '₹1.5 – 2 lakh'." },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "request_callback",
      description:
        "Save the customer's name and mobile number so a Digibuggy build expert calls or WhatsApps them. Only call this after the customer has agreed to be contacted and has given both.",
      strict: true,
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["name", "phone", "summary", "budget_rupees"],
        properties: {
          name: { type: "string", description: "The customer's name as they gave it." },
          phone: { type: "string", description: "Their 10-digit Indian mobile number as they gave it." },
          summary: { type: "string", description: "One or two sentences for the sales team: what they want, the build or parts discussed, and anything important." },
          budget_rupees: nullable("integer", "Their budget in rupees if known, or null."),
        },
      },
    },
  },
];

export type ToolOutcome = { result: unknown; build?: Build; label?: string; choices?: string[] };

type RecommendArgs = {
  label: string;
  use_case: UseCaseId;
  budget_rupees: number;
  cpu_brand: "Intel" | "AMD" | null;
  gpu_maker: "NVIDIA" | "AMD" | null;
  min_ram_gb: number | null;
  min_storage_gb: number | null;
  keep_parts: string[];
};

function narrow(catalog: Catalog, args: RecommendArgs) {
  const out = { ...catalog };
  const notes: string[] = [];
  if (args.cpu_brand) out.cpu = out.cpu.filter((p) => p.brand === args.cpu_brand);
  if (args.gpu_maker) out.gpu = out.gpu.filter((p) => p.chipMaker === args.gpu_maker);
  if (args.min_ram_gb) out.ram = out.ram.filter((p) => p.capacityGb >= args.min_ram_gb!);
  if (args.min_storage_gb) out.storage = out.storage.filter((p) => p.capacityGb >= args.min_storage_gb!);
  for (const slug of args.keep_parts) {
    const category = CATEGORIES.find((c) => (catalog[c] as AnyPart[]).some((p) => p.slug === slug));
    if (!category) {
      notes.push(`No part with slug ${slug}`);
      continue;
    }
    const part = (catalog[category] as AnyPart[]).find((p) => p.slug === slug)!;
    if (part.priceRupees == null) notes.push(`${part.name} has no price yet, so it can't be used in an automatic build`);
    (out as Record<Category, AnyPart[]>)[category] = [part];
  }
  return { catalog: out as Catalog, notes };
}

function recommend(catalog: Catalog, args: RecommendArgs): ToolOutcome {
  if (args.budget_rupees < 108_000) return { result: { ok: false, reason: "The minimum is ₹1,10,000 including assembly." } };
  const { catalog: narrowed, notes } = narrow(catalog, args);
  const r = recommendBuild(narrowed, args.use_case, args.budget_rupees);
  const needs = USE_CASES[args.use_case];
  if (!r.ok) {
    return {
      result: {
        ok: false,
        reason: r.reason,
        cheapestRupees: r.cheapestRupees,
        notes,
        hint: "Suggest a higher budget, fewer preferences, or a different part to keep.",
      },
    };
  }
  return {
    result: {
      ok: true,
      label: args.label,
      parts: forModel(r.build),
      partsTotalRupees: r.totalRupees,
      withAssemblyRupees: r.totalRupees + 2_000,
      budgetLeftRupees: args.budget_rupees - r.totalRupees,
      allInStock: CATEGORIES.every((c) => !r.build[c] || r.build[c]!.inStock),
      useCaseMinimums: { cores: needs.minCores, vramGb: needs.minVramGb, ramGb: needs.minRamGb, storageGb: needs.minStorageGb },
      warnings: r.issues.filter((i) => i.level !== "info").map((i) => i.message),
      notes,
    },
    build: r.build,
    label: args.label,
  };
}

function searchParts(catalog: Catalog, args: { category: Category; query: string | null; max_price_rupees: number | null; in_stock_only: boolean; sort: string }): ToolOutcome {
  const words = (args.query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const parts = (catalog[args.category] as AnyPart[])
    .filter((p) => p.priceRupees != null)
    .filter((p) => !args.in_stock_only || p.inStock)
    .filter((p) => args.max_price_rupees == null || p.priceRupees! <= args.max_price_rupees)
    .filter((p) => words.every((w) => `${p.brand} ${p.name} ${p.group ?? ""}`.toLowerCase().includes(w)))
    .sort((a, b) => (args.sort === "priciest" ? b.priceRupees! - a.priceRupees! : a.priceRupees! - b.priceRupees!));
  return { result: { found: parts.length, showing: parts.slice(0, 8).map((p) => ({ slug: p.slug, ...publicPart(p) })) } };
}

function check(catalog: Catalog, args: Record<Category, string | null> & { label: string }): ToolOutcome {
  const { label, ...slugs } = args;
  const selection = Object.fromEntries(Object.entries(slugs).filter(([, v]) => v)) as Partial<Record<Category, string>>;
  const { build, unknown } = resolveSelection(catalog, selection);
  const issues = checkBuild(build);
  return {
    result: {
      label,
      parts: forModel(build),
      partsTotalRupees: totalRupees(build),
      unknownSlugs: unknown,
      problems: issues.filter((i) => i.level === "error").map((i) => i.message),
      warnings: issues.filter((i) => i.level === "warning").map((i) => i.message),
    },
    build,
    label,
  };
}

function readyBuilds(catalog: Catalog, args: { use: string | null; max_price_rupees: number | null }): ToolOutcome {
  const live = new Map(checkReadyBuilds(catalog).builds.map((c) => [c.build.id, c.complete ? c.totalRupees + 2_000 : null]));
  const builds = PREBUILDS.filter((r) => !args.use || r.slug === args.use).flatMap((r) => {
    const page = PREBUILD_PAGES.find((p) => p.range === r.slug);
    return r.builds
      .map(({ id, lakh, ...parts }) => {
        const today = live.get(id) ?? null;
        return {
          kind: r.name,
          use: r.use,
          ...parts,
          priceRupees: today ?? Math.round(lakh * 100_000),
          priceIs: today != null ? "today's price incl. GST and assembly" : "listed price; the store confirms today's price",
          page: page ? `${SITE_URL}/builds/${page.path}` : null,
          quotation: `${SITE_URL}/quotation/${id}`,
        };
      })
      .filter((b) => args.max_price_rupees == null || b.priceRupees <= args.max_price_rupees);
  });
  return { result: { builds } };
}

export function runTool(catalog: Catalog, name: string, rawArgs: string): ToolOutcome {
  let args: unknown;
  try {
    args = JSON.parse(rawArgs);
  } catch {
    return { result: { error: "Arguments were not valid JSON" } };
  }
  switch (name) {
    case "recommend_build":
      return recommend(catalog, args as RecommendArgs);
    case "search_parts":
      return searchParts(catalog, args as Parameters<typeof searchParts>[1]);
    case "check_build":
      return check(catalog, args as Parameters<typeof check>[1]);
    case "ready_builds":
      return readyBuilds(catalog, args as Parameters<typeof readyBuilds>[1]);
    case "offer_choices": {
      const choices = ((args as { choices: string[] }).choices ?? []).map((c) => c.trim()).filter(Boolean).slice(0, 5);
      return { result: { shown: choices.length }, choices };
    }
    default:
      return { result: { error: `Unknown tool ${name}` } };
  }
}
