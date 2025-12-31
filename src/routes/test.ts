import { Hono } from "hono";
import type { Env } from "../types/index.js";
import { success, error } from "../utils/response.js";

const test = new Hono<{ Bindings: Env }>();

/**
 * Test GET endpoint
 * GET /test
 */
test.get("/", (c) => {
  return success(c, {
    message: "Test endpoint is working!",
    method: "GET",
  });
});

/**
 * Test POST endpoint with body parsing
 * POST /test
 */
test.post("/", async (c) => {
  try {
    const body = await c.req.json();
    return success(
      c,
      {
        message: "Received your data",
        received: body,
      },
      201
    );
  } catch {
    return error(c, "Invalid JSON body", 400);
  }
});

/**
 * Test endpoint with path parameter
 * GET /test/:id
 */
test.get("/:id", (c) => {
  const id = c.req.param("id");
  return success(c, {
    message: `Fetched test item`,
    id,
  });
});

/**
 * Test endpoint with query parameters
 * GET /test/search?q=query&limit=10
 */
test.get("/search/query", (c) => {
  const q = c.req.query("q") ?? "";
  const limit = parseInt(c.req.query("limit") ?? "10", 10);

  return success(c, {
    query: q,
    limit,
    results: [],
  });
});

export { test };

