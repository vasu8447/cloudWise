import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/calculator";
import {
  createScenario,
  DatabaseConfigError,
  listScenarios,
} from "@/lib/db";
import { validateScenarioName, validateWorkloadInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * GET /api/scenarios
 * Returns recently saved scenarios from Neon PostgreSQL.
 */
export async function GET() {
  try {
    const scenarios = await listScenarios(50);
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json(
        { error: err.message, configured: false },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to load saved scenarios from PostgreSQL." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/scenarios
 * Validates name + workload, recalculates estimate server-side (so clients can't
 * tamper with prices), stores the scenario in Neon PostgreSQL, and returns a shareable URL.
 */
export async function POST(request: Request) {
  let raw: Record<string, unknown>;
  try {
    raw = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const nameCheck = validateScenarioName(raw?.name);
  if (!nameCheck.ok) {
    return NextResponse.json({ error: nameCheck.error }, { status: 400 });
  }

  const workloadCheck = validateWorkloadInput(raw?.workload);
  if (!workloadCheck.ok) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        details: workloadCheck.errors,
      },
      { status: 400 }
    );
  }

  const estimate = estimateWorkload(workloadCheck.data);
  const id = randomUUID();

  try {
    const saved = await createScenario({
      id,
      name: nameCheck.value,
      template: workloadCheck.data.template ?? null,
      workload: workloadCheck.data,
      estimate,
    });

    return NextResponse.json(
      {
        scenario: saved,
        shareUrl: `/scenario/${saved.id}`,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json(
        { error: err.message, configured: false },
        { status: 503 }
      );
    }
    console.error("POST /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to PostgreSQL." },
      { status: 500 }
    );
  }
}
