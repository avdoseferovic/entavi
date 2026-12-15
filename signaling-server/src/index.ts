import { Hono } from "hono";

import { countUsage, readUsage, type UsageBindings } from "./usage";
import { isAuthorizedAdmin, isUsageDate, parseUsagePing, usageMetricsForPing } from "./usage-rules";

export { Room } from "./room";
export { Usage } from "./usage";

type Env = {
  Bindings: {
    ROOM: DurableObjectNamespace;
    METERED_API_KEY?: string;
    ADMIN_TOKEN?: string;
  } & UsageBindings;
};

const app = new Hono<Env>();

// Anonymous usage pings carry no credentials or identifiers, so any origin
// (web app, Tauri webviews on each OS) may send them.
const USAGE_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

app.options("/usage", () => new Response(null, { status: 204, headers: USAGE_CORS }));

app.post("/usage", async (c) => {
  let body: unknown;
  try {
    // Clients send text/plain to avoid a CORS preflight, so parse manually.
    body = JSON.parse(await c.req.text());
  } catch {
    body = null;
  }
  const ping = parseUsagePing(body);
  if (!ping) return new Response(null, { status: 400, headers: USAGE_CORS });
  c.executionCtx.waitUntil(countUsage(c.env, usageMetricsForPing(ping)));
  return new Response(null, { status: 204, headers: USAGE_CORS });
});

app.get("/usage/:date", async (c) => {
  if (!isAuthorizedAdmin(c.req.header("Authorization"), c.env.ADMIN_TOKEN)) {
    return c.json({ error: "unauthorized" }, 401);
  }
  const date = c.req.param("date");
  if (!isUsageDate(date)) return c.json({ error: "invalid_date" }, 400);
  c.header("Cache-Control", "no-store");
  return c.json({ date, metrics: await readUsage(c.env, date) });
});

app.get("/ws/:roomId", async (c) => {
  const upgradeHeader = c.req.header("Upgrade");
  if (upgradeHeader !== "websocket") {
    return c.text("Expected WebSocket upgrade", 426);
  }

  const roomId = c.req.param("roomId");
  const id = c.env.ROOM.idFromName(roomId);
  const stub = c.env.ROOM.get(id);

  return stub.fetch(c.req.raw);
});

export default app;
