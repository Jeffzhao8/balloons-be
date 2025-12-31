import { Hono } from "hono";
import { cors } from "hono/cors";
import { prettyJSON } from "hono/pretty-json";
import type { Env } from "./types/index.js";
import { logger } from "./middleware/logger.js";
import { health } from "./routes/health.js";
import { test } from "./routes/test.js";
import { orders } from "./routes/orders.js";
import { error } from "./utils/response.js";

const app = new Hono<{ Bindings: Env }>();

// Global middleware
app.use("*", cors());
app.use("*", prettyJSON());
app.use("*", logger);

// Routes
app.route("/health", health);
app.route("/test", test);
app.route("/orders", orders);

// Root endpoint
app.get("/", (c) => {
  return c.json({
    name: "balloons-be",
    version: "1.0.0",
    endpoints: [
      "/health",
      "/health/ping",
      "/test",
      "/test/:id",
      "/test/search/query",
      "/orders",
      "/orders/:id",
      "/orders/number/:orderNumber",
      "/orders/:id/status",
    ],
  });
});

// 404 handler
app.notFound((c) => {
  return error(c, "Not found", 404);
});

// Global error handler
app.onError((err, c) => {
  console.error("Unhandled error:", err);
  return error(c, "Internal server error", 500);
});

export default app;

