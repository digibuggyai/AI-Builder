import { PLATFORMS, recommendBuild, toSelection } from "@pcb/shared";
import { Hono } from "hono";
import { z } from "zod";
import { getCatalog } from "../context";
import { budget, useCase } from "../schemas";

export const recommendRoutes = new Hono();

const recommendBody = z.object({
  useCase,
  budgetRupees: budget,
  platform: z.enum(PLATFORMS).nullish(),
  monitor: z.boolean().optional(),
});

recommendRoutes.post("/recommend", async (c) => {
  const parsed = recommendBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Send JSON like { "useCase": "gaming-1080p", "budgetRupees": 150000 }' }, 400);
  }

  const { useCase: use, budgetRupees, platform, monitor } = parsed.data;
  const result = recommendBuild(await getCatalog(), use, budgetRupees, { platform, monitor });
  if (!result.ok) return c.json(result);

  return c.json({
    ok: true,
    useCase: result.useCase,
    budgetRupees: result.budgetRupees,
    totalRupees: result.totalRupees,
    parts: toSelection(result.build),
    issues: result.issues,
  });
});
