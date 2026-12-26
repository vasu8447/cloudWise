import {
  SYSTEM_PARAMETERS,
  VALIDATION_LIMITS,
  type TemplateId,
} from "@/config/cloudwise.config";
import type { WorkloadInput } from "@/lib/types";

export interface ValidationOutcome {
  ok: true;
  data: WorkloadInput;
}

export interface ValidationFailure {
  ok: false;
  errors: string[];
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Validates raw JSON workload payloads for both the frontend form and POST /api/estimate.
 * Returns readable field-level error messages so invalid inputs are rejected clearly.
 */
export function validateWorkloadInput(
  raw: unknown
): ValidationOutcome | ValidationFailure {
  const errors: string[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      errors: ["Request body must be a JSON object describing the workload."],
    };
  }

  const body = raw as Record<string, unknown>;

  // Users
  const users = Number(body.users);
  if (
    body.users === undefined ||
    body.users === null ||
    body.users === "" ||
    !isFiniteNumber(users) ||
    !Number.isInteger(users)
  ) {
    errors.push("users must be a whole number (integer).");
  } else if (
    users < VALIDATION_LIMITS.MIN_USERS ||
    users > VALIDATION_LIMITS.MAX_USERS
  ) {
    errors.push(
      `users must be between ${VALIDATION_LIMITS.MIN_USERS} and ${VALIDATION_LIMITS.MAX_USERS.toLocaleString("en-IN")}.`
    );
  }

  // Storage GB
  const storageGb = Number(body.storageGb);
  if (
    body.storageGb === undefined ||
    body.storageGb === null ||
    body.storageGb === "" ||
    !isFiniteNumber(storageGb)
  ) {
    errors.push("storageGb must be a valid number.");
  } else if (
    storageGb < VALIDATION_LIMITS.MIN_STORAGE_GB ||
    storageGb > VALIDATION_LIMITS.MAX_STORAGE_GB
  ) {
    errors.push(
      `storageGb must be between ${VALIDATION_LIMITS.MIN_STORAGE_GB} and ${VALIDATION_LIMITS.MAX_STORAGE_GB.toLocaleString("en-IN")} GB.`
    );
  }

  // Data transfer out GB
  const dataOutGb = Number(body.dataOutGb);
  if (
    body.dataOutGb === undefined ||
    body.dataOutGb === null ||
    body.dataOutGb === "" ||
    !isFiniteNumber(dataOutGb)
  ) {
    errors.push("dataOutGb must be a valid number.");
  } else if (
    dataOutGb < VALIDATION_LIMITS.MIN_DATA_OUT_GB ||
    dataOutGb > VALIDATION_LIMITS.MAX_DATA_OUT_GB
  ) {
    errors.push(
      `dataOutGb must be between ${VALIDATION_LIMITS.MIN_DATA_OUT_GB} and ${VALIDATION_LIMITS.MAX_DATA_OUT_GB.toLocaleString("en-IN")} GB.`
    );
  }

  // 24-hour traffic curve
  let trafficCurve: number[] = [];
  if (!Array.isArray(body.trafficCurve)) {
    errors.push(
      `trafficCurve must be an array of exactly ${SYSTEM_PARAMETERS.HOURS_PER_DAY} numeric req/s values.`
    );
  } else if (body.trafficCurve.length !== SYSTEM_PARAMETERS.HOURS_PER_DAY) {
    errors.push(
      `trafficCurve must contain exactly ${SYSTEM_PARAMETERS.HOURS_PER_DAY} hourly values (received ${body.trafficCurve.length}).`
    );
  } else {
    trafficCurve = body.trafficCurve.map((val, hour) => {
      const parsed = Number(val);
      if (val === "" || val === null || val === undefined || !isFiniteNumber(parsed)) {
        errors.push(`trafficCurve[${hour}] (hour ${String(hour).padStart(2, "0")}:00) must be a valid number.`);
        return 0;
      }
      if (parsed < VALIDATION_LIMITS.MIN_RPS || parsed > VALIDATION_LIMITS.MAX_RPS) {
        errors.push(
          `trafficCurve[${hour}] must be between ${VALIDATION_LIMITS.MIN_RPS} and ${VALIDATION_LIMITS.MAX_RPS.toLocaleString("en-IN")} req/s.`
        );
        return 0;
      }
      return parsed;
    });
  }

  // Booleans
  if (typeof body.osControlRequired !== "boolean") {
    errors.push("osControlRequired must be a boolean (true or false).");
  }
  if (typeof body.dataOnCampus !== "boolean") {
    errors.push("dataOnCampus must be a boolean (true or false).");
  }

  // Optional template label
  let template: TemplateId | null = null;
  if (body.template !== undefined && body.template !== null && body.template !== "") {
    if (body.template === "college-erp" || body.template === "food-delivery") {
      template = body.template;
    } else {
      errors.push('template must be "college-erp", "food-delivery", or null.');
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      users,
      trafficCurve,
      storageGb,
      dataOutGb,
      osControlRequired: body.osControlRequired as boolean,
      dataOnCampus: body.dataOnCampus as boolean,
      template,
    },
  };
}

export function validateScenarioName(name: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof name !== "string" || name.trim().length < 2) {
    return { ok: false, error: "Scenario name must be at least 2 characters long." };
  }
  const trimmed = name.trim();
  if (trimmed.length > VALIDATION_LIMITS.MAX_SCENARIO_NAME_LENGTH) {
    return {
      ok: false,
      error: `Scenario name cannot exceed ${VALIDATION_LIMITS.MAX_SCENARIO_NAME_LENGTH} characters.`,
    };
  }
  return { ok: true, value: trimmed };
}

/** Validates standard UUID v4 format for /scenario/[id] database queries */
export function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
