import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { compress } from "hono/compress";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { db } from "./context";
import { adminRoutes } from "./routes/admin";
import { buildRoutes } from "./routes/builds";
import { chatRoutes } from "./routes/chat";
import { importRoutes } from "./routes/import";
import { partsRoutes } from "./routes/parts";
import { recommendRoutes } from "./routes/recommend";
import { startAtlasSchedule } from "./prices/atlas";
import { startPriceSchedule } from "./prices/live";
import { startSheetSchedule } from "./sheet/sync";

const app = new Hono();

app.use(logger());
app.use(compress());
app.use("*", cors({ origin: (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",") }));

app.get("/health", (c) => c.json({ ok: true }));
app.route("/", partsRoutes);
app.route("/", recommendRoutes);
app.route("/", buildRoutes);
app.route("/", importRoutes);
app.route("/", chatRoutes);
app.route("/", adminRoutes);

const port = Number(process.env.PORT ?? 4000);
serve({ fetch: app.fetch, port }, () => {
  console.log(`API running on http://localhost:${port}`);
  if (process.env.SHEET_SYNC !== "off") startSheetSchedule(db);
  startAtlasSchedule(db);
  if (process.env.PRICE_CHECK !== "off") startPriceSchedule(db);
});
