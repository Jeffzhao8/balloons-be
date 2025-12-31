-- Orders table schema
-- Drop existing table to recreate with new schema (remove this line after initial setup)
-- DROP TABLE IF EXISTS orders; // enable this to drop the table and recreate it

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  
  -- Customer info
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT NOT NULL,
  
  -- Order info
  total REAL NOT NULL,
  order_details TEXT NOT NULL, -- JSON string for flexibility
  
  -- Shipping
  shipping_address TEXT,
  
  -- Status tracking
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  
  -- Optional
  notes TEXT,
  stripe_session_id TEXT,
  
  -- Timestamps (Sydney time, set explicitly in application code)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Index for common queries
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);
CREATE INDEX IF NOT EXISTS idx_orders_mobile ON orders(mobile);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_stripe_session_id ON orders(stripe_session_id);

