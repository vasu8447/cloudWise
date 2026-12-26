import { NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/calculator";
import { validateWorkloadInput } from "@/lib/validation";

/**
 * POST /api/estimate
 * Accepts a workload JSON object, validates every field, and returns the
 * full monthly cost breakdown, recommendation, elasticity simulation,
 * mixed-plan optimization, and break-even analysis.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON payload.",
        details: ["Please send a valid JSON body with Content-Type: application/json."],
      },
      { status: 400 }
    );
  }

  const validation = validateWorkloadInput(body);
  if (!validation.ok) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        details: validation.errors,
      },
      { status: 400 }
    );
  }

  const result = estimateWorkload(validation.data);
  return NextResponse.json(result, { status: 200 });
}
