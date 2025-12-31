import { Hono } from "hono";
import type { Env } from "../types/index.js";
import { success } from "../utils/response.js";

const health = new Hono<{ Bindings: Env }>();

/**
 * Health check endpoint
 * GET /health
 */
health.get("/", (c) => {
  return success(c, {
    status: "healthy",
    service: "balloons-be",
    version: "1.0.0",
  });
});

/**
 * Ping endpoint for quick connectivity check
 * GET /health/ping
 */
health.get("/ping", (c) => {
  return success(c, { pong: true });
});

export { health };

