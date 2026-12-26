-- CloudWise — Neon PostgreSQL Schema
-- Automatically created by src/lib/db.ts on first query,
-- or you can run this manually in the Neon SQL Editor.

CREATE TABLE IF NOT EXISTS scenarios (
  id UUID PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  template VARCHAR(40),
  workload_json JSONB NOT NULL,
  estimate_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
