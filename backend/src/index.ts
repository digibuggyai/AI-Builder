import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { compress } from "hono/compress";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { db } from "./context";
import { adminRoutes } from "./routes/admin";
import { authRoutes } from "./routes/auth";
import { buildRoutes } from "./routes/builds";
import { chatRoutes } from "./routes/chat";
import { importRoutes } from "./routes/import";
import { leadRoutes } from "./routes/leads";
import { partsRoutes } from "./routes/parts";
import { quoteRoutes } from "./routes/quotes";
import { recommendRoutes } from "./routes/recommend";
import { staffRoutes } from "./routes/staff";
import { startLeadSchedule } from "./leads/schedule";
import { startSheetSchedule } from "./sheet/sync";

const app = new Hono();
const smallBody = bodyLimit({ maxSize: 256 * 1024, onError: (c) => c.json({ error: "That request is too big." }, 413) });

app.use(logger());
app.use(secureHeaders({ crossOriginResourcePolicy: "cross-origin" }));
app.use(compress());
app.use("*", cors({ origin: (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",") }));
app.use("*", (c, next) => (c.req.path === "/import" ? next() : smallBody(c, next)));

app.get("/health", (c) => c.json({ ok: true }));
app.route("/", partsRoutes);
app.route("/", recommendRoutes);
app.route("/", buildRoutes);
app.route("/", importRoutes);
app.route("/", chatRoutes);
app.route("/", quoteRoutes);
app.route("/", leadRoutes);
app.route("/", authRoutes);
app.route("/", staffRoutes);
app.route("/", adminRoutes);

const port = Number(process.env.PORT ?? 4000);
serve({ fetch: app.fetch, port }, () => {
  console.log(`API running on http://localhost:${port}`);
  if (process.env.SHEET_SYNC !== "off") startSheetSchedule(db);
  startLeadSchedule();
});
