CREATE TABLE IF NOT EXISTS guardrayl_idempotency (
  key TEXT PRIMARY KEY,
  receipt JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS guardrayl_idempotency_age ON guardrayl_idempotency (created_at);
