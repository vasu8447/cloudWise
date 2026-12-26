import { neon } from "@neondatabase/serverless";
import type { EstimateResult, SavedScenarioRecord, WorkloadInput } from "@/lib/types";

/** Thrown when DATABASE_URL is not configured in environment variables */
export class DatabaseConfigError extends Error {
  constructor(message = "DATABASE_URL is not configured. Add your Neon PostgreSQL connection string in .env.local (or Vercel Environment Variables).") {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || connectionString.trim() === "") {
    throw new DatabaseConfigError();
  }
  return neon(connectionString);
}

let tableReady = false;

/**
 * Ensures the scenarios table exists.
 * Because serverless functions can cold-start on new instances, calling CREATE TABLE IF NOT EXISTS
 * once per warm instance keeps setup zero-friction with zero data stored in memory.
 */
async function ensureTable(sql: ReturnType<typeof neon>) {
  if (tableReady) return;
  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id UUID PRIMARY KEY,
      name VARCHAR(80) NOT NULL,
      template VARCHAR(40),
      workload_json JSONB NOT NULL,
      estimate_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  tableReady = true;
}

interface ScenarioRow {
  id: string;
  name: string;
  template: string | null;
  workload_json: WorkloadInput;
  estimate_json: EstimateResult;
  created_at: string | Date;
}

function mapRow(row: ScenarioRow): SavedScenarioRecord {
  return {
    id: row.id,
    name: row.name,
    template: row.template,
    workload: row.workload_json,
    estimate: row.estimate_json,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function createScenario(params: {
  id: string;
  name: string;
  template: string | null;
  workload: WorkloadInput;
  estimate: EstimateResult;
}): Promise<SavedScenarioRecord> {
  const sql = getSql();
  await ensureTable(sql);

  const rows = (await sql`
    INSERT INTO scenarios (id, name, template, workload_json, estimate_json)
    VALUES (
      ${params.id},
      ${params.name},
      ${params.template},
      ${JSON.stringify(params.workload)}::jsonb,
      ${JSON.stringify(params.estimate)}::jsonb
    )
    RETURNING id, name, template, workload_json, estimate_json, created_at
  `) as ScenarioRow[];

  return mapRow(rows[0]);
}

export async function listScenarios(limit = 50): Promise<SavedScenarioRecord[]> {
  const sql = getSql();
  await ensureTable(sql);

  const rows = (await sql`
    SELECT id, name, template, workload_json, estimate_json, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as ScenarioRow[];

  return rows.map(mapRow);
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  const sql = getSql();
  await ensureTable(sql);

  const rows = (await sql`
    SELECT id, name, template, workload_json, estimate_json, created_at
    FROM scenarios
    WHERE id = ${id}
    LIMIT 1
  `) as ScenarioRow[];

  if (rows.length === 0) return null;
  return mapRow(rows[0]);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  const sql = getSql();
  await ensureTable(sql);

  const rows = (await sql`
    DELETE FROM scenarios
    WHERE id = ${id}
    RETURNING id
  `) as Array<{ id: string }>;

  return rows.length > 0;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim() !== "");
}
