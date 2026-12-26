import { execSync } from "node:child_process";
import { HACKATHON_INFO } from "@/config/cloudwise.config";

/**
 * Resolves the current short Git commit hash for /health and /api/health.
 * Checks Vercel's automatic env var first, then custom env var, then local git CLI.
 */
export function getCommitHash(): string {
  const fromEnv =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    process.env.NEXT_PUBLIC_GIT_COMMIT_SHA;

  if (fromEnv && fromEnv.trim().length >= 7) {
    return fromEnv.trim().slice(0, 7);
  }

  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
}

export function buildHealthPayload() {
  return {
    roll_no: process.env.ROLL_NO || HACKATHON_INFO.defaultRollNo,
    problem: HACKATHON_INFO.problemNumber,
    commit: getCommitHash(),
  };
}
