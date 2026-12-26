import { NextResponse } from "next/server";
import { buildHealthPayload } from "@/lib/health";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Returns roll_no, problem number (2), and current Git commit hash.
 */
export async function GET() {
  return NextResponse.json(buildHealthPayload(), { status: 200 });
}
