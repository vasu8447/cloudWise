import { NextResponse } from "next/server";
import {
  DatabaseConfigError,
  deleteScenarioById,
  getScenarioById,
} from "@/lib/db";
import { isValidUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/scenarios/[id]
 * Fetches a single saved scenario by UUID for /scenario/[id].
 */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format (expected UUID)." },
      { status: 400 }
    );
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json(
        { error: err.message, configured: false },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to retrieve scenario from PostgreSQL." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/scenarios/[id]
 * Removes a saved scenario by UUID.
 */
export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format (expected UUID)." },
      { status: 400 }
    );
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json(
        { error: err.message, configured: false },
        { status: 503 }
      );
    }
    console.error("DELETE /api/scenarios/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to delete scenario from PostgreSQL." },
      { status: 500 }
    );
  }
}
