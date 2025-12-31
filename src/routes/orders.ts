import { Hono } from "hono";
import type { Env, Order, CreateOrderInput } from "../types/index.js";
import { success, error } from "../utils/response.js";
import { getSydneyNow } from "../utils/datetime.js";
import { sendZohoEmail, buildOrderConfirmationEmail } from "../utils/email.js";

const orders = new Hono<{ Bindings: Env }>();

/**
 * Create a new order
 * POST /orders
 */
orders.post("/", async (c) => {
  const auth = c.req.header("Authorization");
  if (auth !== c.env.API_KEY) {
    return error(c, "Unauthorized", 401);
  }

  try {
    const body = await c.req.json<CreateOrderInput>();

    // Validate required fields
    const requiredFields = [
      "order_number",
      "customer_name",
      "email",
      "mobile",
      "total",
      "order_details",
      "stripe_session_id",
    ] as const;

    for (const field of requiredFields) {
      if (body[field] === undefined || body[field] === null) {
        return error(c, `Missing required field: ${field}`, 400);
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.email)) {
      return error(c, "Invalid email format", 400);
    }

    // Check if stripe_session_id already exists (prevent duplicate orders)
    const existingOrder = await c.env.DB.prepare(
      `SELECT id FROM orders WHERE stripe_session_id = ?`
    )
      .bind(body.stripe_session_id)
      .first<{ id: number }>();

    if (existingOrder) {
      return error(c, "Order with this Stripe session already exists", 409);
    }

    // Stringify order_details if it's an object
    const orderDetailsStr =
      typeof body.order_details === "string"
        ? body.order_details
        : JSON.stringify(body.order_details);

    const now = getSydneyNow();

    const result = await c.env.DB.prepare(
      `INSERT INTO orders (
        order_number,
        customer_name,
        email,
        mobile,
        total,
        order_details,
        shipping_address,
        notes,
        stripe_session_id,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        body.order_number,
        body.customer_name,
        body.email,
        body.mobile,
        body.total,
        orderDetailsStr,
        body.shipping_address ?? null,
        body.notes ?? null,
        body.stripe_session_id,
        now,
        now
      )
      .run();

    if (!result.success) {
      return error(c, "Failed to create order", 500);
    }

    // Fetch the created order
    const order = await c.env.DB.prepare(
      `SELECT * FROM orders WHERE id = ?`
    )
      .bind(result.meta.last_row_id)
      .first<Order>();

    // Send confirmation email (don't block response on email failure)
    if (order) {
      const emailResult = await sendZohoEmail(
        {
          oauth: {
            clientId: c.env.ZOHO_CLIENT_ID,
            clientSecret: c.env.ZOHO_CLIENT_SECRET,
            refreshToken: c.env.ZOHO_REFRESH_TOKEN,
            domain: c.env.ZOHO_DOMAIN,
          },
          accountId: c.env.ZOHO_ACCOUNT_ID,
          fromEmail: c.env.ZOHO_FROM_EMAIL,
        },
        {
          to: order.email,
          subject: `Order Confirmed - #${order.order_number}`,
          htmlBody: buildOrderConfirmationEmail(order),
        }
      );

      if (!emailResult.success) {
        console.error("Failed to send confirmation email:", emailResult.error);
      }
    }

    return success(c, { order }, 201);
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE constraint")) {
      return error(c, "Order number already exists", 400);
    }
    console.error("Create order error:", err);
    return error(c, "Failed to create order", 500);
  }
});

/**
 * Get all orders with optional filtering
 * GET /orders?status=pending&limit=50&offset=0
 */
orders.get("/", async (c) => {
  try {
    const status = c.req.query("status");
    const limit = Math.min(parseInt(c.req.query("limit") ?? "50", 10), 100);
    const offset = parseInt(c.req.query("offset") ?? "0", 10);

    let query = "SELECT * FROM orders";
    const params: (string | number)[] = [];

    if (status) {
      query += " WHERE status = ?";
      params.push(status);
    }

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    params.push(limit, offset);

    const result = await c.env.DB.prepare(query).bind(...params).all<Order>();

    return success(c, {
      orders: result.results,
      meta: {
        limit,
        offset,
        count: result.results.length,
      },
    });
  } catch (err) {
    console.error("Get orders error:", err);
    return error(c, "Failed to fetch orders", 500);
  }
});

/**
 * Get a single order by ID
 * GET /orders/:id
 */
orders.get("/:id", async (c) => {
  try {
    const id = c.req.param("id");

    const order = await c.env.DB.prepare(`SELECT * FROM orders WHERE id = ?`)
      .bind(id)
      .first<Order>();

    if (!order) {
      return error(c, "Order not found", 404);
    }

    return success(c, { order });
  } catch (err) {
    console.error("Get order error:", err);
    return error(c, "Failed to fetch order", 500);
  }
});

/**
 * Get order by order number
 * GET /orders/number/:orderNumber
 */
orders.get("/number/:orderNumber", async (c) => {
  try {
    const orderNumber = c.req.param("orderNumber");

    const order = await c.env.DB.prepare(
      `SELECT * FROM orders WHERE order_number = ?`
    )
      .bind(orderNumber)
      .first<Order>();

    if (!order) {
      return error(c, "Order not found", 404);
    }

    return success(c, { order });
  } catch (err) {
    console.error("Get order by number error:", err);
    return error(c, "Failed to fetch order", 500);
  }
});

/**
 * Update order status
 * PATCH /orders/:id/status
 */
orders.patch("/:id/status", async (c) => {
  try {
    const id = c.req.param("id");
    const { status } = await c.req.json<{ status: string }>();

    const validStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!status || !validStatuses.includes(status)) {
      return error(
        c,
        `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
        400
      );
    }

    const result = await c.env.DB.prepare(
      `UPDATE orders SET status = ?, updated_at = ? WHERE id = ?`
    )
      .bind(status, getSydneyNow(), id)
      .run();

    if (result.meta.changes === 0) {
      return error(c, "Order not found", 404);
    }

    const order = await c.env.DB.prepare(`SELECT * FROM orders WHERE id = ?`)
      .bind(id)
      .first<Order>();

    return success(c, { order });
  } catch (err) {
    console.error("Update order status error:", err);
    return error(c, "Failed to update order status", 500);
  }
});

export { orders };

