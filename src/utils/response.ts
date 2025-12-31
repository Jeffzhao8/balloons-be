import type { Context } from "hono";
import type { ApiResponse } from "../types/index.js";

/**
 * Create a successful API response
 */
export function success<T>(c: Context, data: T, status: 200 | 201 = 200) {
  const response: ApiResponse<T> = {
    success: true,
    data,
    timestamp: new Date().toISOString(),
  };
  return c.json(response, status);
}

/**
 * Create an error API response
 */
export function error(
  c: Context,
  message: string,
  status: 400 | 401 | 403 | 404 | 409 | 500 = 500
) {
  const response: ApiResponse = {
    success: false,
    error: message,
    timestamp: new Date().toISOString(),
  };
  return c.json(response, status);
}

