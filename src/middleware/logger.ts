import type { MiddlewareHandler } from "hono";
import type { Env } from "../types/index.js";

/**
 * Simple request logger middleware
 */
export const logger: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
  const start = Date.now();
  const method = c.req.method;
  const path = c.req.path;

  await next();

  const duration = Date.now() - start;
  const status = c.res.status;

  console.log(`${method} ${path} - ${status} (${duration}ms)`);
};

