import type { Context } from "hono";

/**
 * Environment bindings for the Worker
 */
export interface Env {
  DB: D1Database;
  API_KEY: string;
  // Zoho Mail API (OAuth with refresh token)
  ZOHO_CLIENT_ID: string;
  ZOHO_CLIENT_SECRET: string;
  ZOHO_REFRESH_TOKEN: string;
  ZOHO_ACCOUNT_ID: string;
  ZOHO_FROM_EMAIL: string;
  ZOHO_DOMAIN: string; // e.g., "com", "com.au", "eu", "in"
}

/**
 * Custom context type with environment bindings
 */
export type AppContext = Context<{ Bindings: Env }>;

/**
 * Standard API response structure
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

/**
 * Order status enum
 */
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

/**
 * Order model
 */
export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  email: string;
  mobile: string;
  total: number;
  order_details: string;
  shipping_address: string | null;
  status: OrderStatus;
  notes: string | null;
  stripe_session_id: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Create order input (fields required for insertion)
 */
export interface CreateOrderInput {
  order_number: string;
  customer_name: string;
  email: string;
  mobile: string;
  total: number;
  order_details: unknown; // Will be stringified
  shipping_address?: string;
  notes?: string;
  stripe_session_id: string;
}
