-- GlowBoost database schema (PostgreSQL / Neon)
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  username      TEXT NOT NULL UNIQUE,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  balance       NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  total_spent   NUMERIC(14,2) NOT NULL DEFAULT 0,
  api_key       TEXT UNIQUE,
  referred_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS services (
  id                  SERIAL PRIMARY KEY,
  provider_service_id INTEGER UNIQUE,
  name                TEXT NOT NULL,
  category            TEXT NOT NULL DEFAULT 'Other',
  platform            TEXT NOT NULL DEFAULT 'Other',
  type                TEXT NOT NULL DEFAULT 'Default',
  description         TEXT,
  rate                NUMERIC(14,4) NOT NULL DEFAULT 0,   -- provider cost per 1000 (provider currency)
  price               NUMERIC(14,2) NOT NULL DEFAULT 0,   -- our selling price per 1000 (NGN)
  price_locked        BOOLEAN NOT NULL DEFAULT false,     -- true = keep admin's custom price on sync
  min_qty             INTEGER NOT NULL DEFAULT 10,
  max_qty             INTEGER NOT NULL DEFAULT 100000,
  refill              BOOLEAN NOT NULL DEFAULT false,
  cancel              BOOLEAN NOT NULL DEFAULT false,
  enabled             BOOLEAN NOT NULL DEFAULT true,
  sort                INTEGER NOT NULL DEFAULT 0,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id        INTEGER NOT NULL REFERENCES services(id),
  service_name      TEXT NOT NULL,
  provider_order_id TEXT,
  link              TEXT NOT NULL,
  quantity          INTEGER NOT NULL,
  charge            NUMERIC(14,2) NOT NULL,
  cost              NUMERIC(14,4) NOT NULL DEFAULT 0,
  status            TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','processing','in_progress','completed','partial','canceled','failed')),
  start_count       INTEGER,
  remains           INTEGER,
  refunded          NUMERIC(14,2) NOT NULL DEFAULT 0,
  refund_done       BOOLEAN NOT NULL DEFAULT false,
  error             TEXT,
  source            TEXT NOT NULL DEFAULT 'web',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);

CREATE TABLE IF NOT EXISTS transactions (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('deposit','order','refund','admin_credit','admin_debit','referral')),
  amount        NUMERIC(14,2) NOT NULL,              -- positive = credit, negative = debit
  balance_after NUMERIC(14,2) NOT NULL,
  description   TEXT,
  reference     TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tx_user_idx ON transactions(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS payments (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  gateway    TEXT NOT NULL CHECK (gateway IN ('paystack','flutterwave')),
  reference  TEXT NOT NULL UNIQUE,
  amount     NUMERIC(14,2) NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','failed')),
  gateway_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at    TIMESTAMPTZ,
  -- checkout: an order to place automatically once this payment succeeds
  pending_service_id INTEGER,
  pending_link       TEXT,
  pending_qty        INTEGER,
  pending_order_id   INTEGER,
  pending_error      TEXT,
  last_checked_at    TIMESTAMPTZ,            -- payment recovery: last time we asked the gateway
  check_count        INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS payments_user_idx ON payments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payments_pending_idx ON payments(status, created_at) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS tickets (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject    TEXT NOT NULL,
  order_id   INTEGER,
  status     TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ticket_messages (
  id         SERIAL PRIMARY KEY,
  ticket_id  INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_admin   BOOLEAN NOT NULL DEFAULT false,
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS refills (
  id                 SERIAL PRIMARY KEY,
  order_id           INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider_refill_id TEXT,
  status             TEXT NOT NULL DEFAULT 'requested',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id         SERIAL PRIMARY KEY,
  admin_id   INTEGER NOT NULL REFERENCES users(id),
  action     TEXT NOT NULL,
  details    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES
  ('site_name', 'GlowBoost'),
  ('markup_percent', '0'),
  ('markup_flat', '1800'),
  ('fx_rate', '1600'),
  ('min_deposit', '500'),
  ('paystack_enabled', 'true'),
  ('flutterwave_enabled', 'true'),
  ('announcement', ''),
  ('support_contact', ''),
  ('provider_url', ''),
  ('provider_key', '')
ON CONFLICT (key) DO NOTHING;

-- Coupons (percent off an order)
CREATE TABLE IF NOT EXISTS coupons (
  code          TEXT PRIMARY KEY,
  percent       NUMERIC(5,2) NOT NULL CHECK (percent > 0 AND percent <= 90),
  min_order     NUMERIC(14,2) NOT NULL DEFAULT 0,
  max_uses      INTEGER,
  used_count    INTEGER NOT NULL DEFAULT 0,
  once_per_user BOOLEAN NOT NULL DEFAULT true,
  expires_at    TIMESTAMPTZ,
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id         SERIAL PRIMARY KEY,
  code       TEXT NOT NULL REFERENCES coupons(code) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id   INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  discount   NUMERIC(14,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS pending_coupon TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_notifications BOOLEAN NOT NULL DEFAULT true;

-- Self-service password reset links
CREATE TABLE IF NOT EXISTS password_resets (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Customer reviews (shown on the home page once approved)
CREATE TABLE IF NOT EXISTS reviews (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id   INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body       TEXT,
  approved   BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
