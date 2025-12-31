# Balloons Backend

A Cloudflare Workers API built with Hono and TypeScript, with D1 SQLite database.

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm
- Cloudflare account (for D1 database)

### Installation

```bash
npm install
```

### Database Setup

1. Create the D1 database:

```bash
npx wrangler d1 create balloons-db
```

2. Copy the `database_id` from the output and update `wrangler.toml`

3. Run the schema migration:

```bash
npx wrangler d1 execute balloons-db --local --file=./schema.sql
```

For production:

```bash
npx wrangler d1 execute balloons-db --remote --file=./schema.sql
```

### Development

Start the local development server:

```bash
npm run dev
```

The API will be available at `http://localhost:8787`

### Deployment

Deploy to Cloudflare Workers:

```bash
npm run deploy
```

## API Endpoints

| Method | Path                           | Description                      |
| ------ | ------------------------------ | -------------------------------- |
| GET    | `/`                            | API info and available endpoints |
| GET    | `/health`                      | Health check                     |
| GET    | `/health/ping`                 | Quick connectivity check         |
| GET    | `/test`                        | Test GET endpoint                |
| POST   | `/test`                        | Test POST with JSON body         |
| GET    | `/test/:id`                    | Test with path parameter         |
| GET    | `/test/search/query?q=&limit=` | Test with query parameters       |
| POST   | `/orders`                      | Create a new order               |
| GET    | `/orders`                      | List orders (with filters)       |
| GET    | `/orders/:id`                  | Get order by ID                  |
| GET    | `/orders/number/:orderNumber`  | Get order by order number        |
| PATCH  | `/orders/:id/status`           | Update order status              |

## Orders API

### Create Order

```bash
POST /orders
Content-Type: application/json

{
  "order_number": "ORD-001",
  "customer_name": "John Doe",
  "email": "john@example.com",
  "mobile": "+1234567890",
  "total": 99.99,
  "order_details": {
    "items": [
      { "name": "Red Balloon", "qty": 10, "price": 5.99 },
      { "name": "Blue Balloon", "qty": 5, "price": 4.99 }
    ]
  },
  "shipping_address": "123 Main St, City",
  "notes": "Birthday party order"
}
```

### List Orders

```bash
GET /orders?status=pending&limit=50&offset=0
```

### Update Order Status

```bash
PATCH /orders/1/status
Content-Type: application/json

{
  "status": "confirmed"
}
```

Valid statuses: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`

## Project Structure

```
src/
├── index.ts           # App entry point and route mounting
├── types/
│   └── index.ts       # TypeScript types and interfaces
├── routes/
│   ├── health.ts      # Health check routes
│   ├── test.ts        # Test routes
│   └── orders.ts      # Orders CRUD routes
├── middleware/
│   └── logger.ts      # Request logging middleware
└── utils/
    └── response.ts    # Response helper utilities
schema.sql             # D1 database schema
```

## Adding New Routes

1. Create a new file in `src/routes/`
2. Define your Hono router with typed bindings
3. Import and mount in `src/index.ts`

Example:

```typescript
// src/routes/users.ts
import { Hono } from "hono";
import type { Env } from "../types/index.js";
import { success } from "../utils/response.js";

const users = new Hono<{ Bindings: Env }>();

users.get("/", (c) => {
  return success(c, { users: [] });
});

export { users };
```

```typescript
// src/index.ts
import { users } from "./routes/users.js";
app.route("/users", users);
```

// test
