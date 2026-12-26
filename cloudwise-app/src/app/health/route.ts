import { NextResponse } from "next/server";
import { buildHealthPayload } from "@/lib/health";

export const dynamic = "force-dynamic";

/**
 * GET /health
 * Mirrors GET /api/health so evaluators hitting either URL get the required JSON format.
 */
export async function GET() {
  return NextResponse.json(buildHealthPayload(), { status: 200 });
}
