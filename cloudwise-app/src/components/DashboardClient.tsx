"use client";

import { useState } from "react";
import Link from "next/link";
import { BookmarkPlus, Check, Copy, ExternalLink, AlertCircle } from "lucide-react";
import WorkloadForm from "@/components/WorkloadForm";
import EstimateReport from "@/components/EstimateReport";
import { WORKLOAD_TEMPLATES } from "@/config/cloudwise.config";
import type { EstimateResult, WorkloadInput } from "@/lib/types";

interface DashboardClientProps {
  initialWorkload: WorkloadInput;
  initialEstimate: EstimateResult;
}

export default function DashboardClient({
  initialWorkload,
  initialEstimate,
}: DashboardClientProps) {
  const [workload, setWorkload] = useState<WorkloadInput>(initialWorkload);
  const [estimate, setEstimate] = useState<EstimateResult>(initialEstimate);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Save scenario state
  const [showSaveBox, setShowSaveBox] = useState(false);
  const [scenarioName, setScenarioName] = useState(
    `${WORKLOAD_TEMPLATES["college-erp"].name} Estimate`
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runEstimate = async (input: WorkloadInput) => {
    setLoading(true);
    setErrors([]);
    setSavedUrl(null);
    setSaveError(null);

    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrors(
          Array.isArray(data?.details) && data.details.length > 0
            ? data.details
            : [data?.error || "Failed to calculate estimate."]
        );
        return;
      }

      setEstimate(data as EstimateResult);
      if (input.template) {
        setScenarioName(
          `${WORKLOAD_TEMPLATES[input.template].name} (${input.users} users)`
        );
      }
    } catch {
      setErrors(["Network error while contacting POST /api/estimate."]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSavedUrl(null);

    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: scenarioName,
          workload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data?.error || "Could not save scenario.");
        return;
      }
      setSavedUrl(data.shareUrl as string);
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!savedUrl) return;
    const full = `${window.location.origin}${savedUrl}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page hero */}
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full mb-2">
            ABES Cloud Rate Card · Simulated Costs
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Cloud Service Model &amp; Cost Advisor
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Enter your startup or campus workload to get an instant service &amp;
            deployment recommendation, monthly cost breakdown, and 24-hour
            elasticity simulation with SLA breach tracking.
          </p>
        </div>
      </div>

      {/* Workload form */}
      <div className="no-print">
        <WorkloadForm
          value={workload}
          onChange={setWorkload}
          onSubmit={runEstimate}
          loading={loading}
          errorMessages={errors}
        />
      </div>

      {/* Save scenario panel (toggleable) */}
      {showSaveBox && (
        <form
          onSubmit={handleSaveScenario}
          className="no-print cloud-card p-4 sm:p-5 border-blue-200 bg-blue-50/40 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <label className="flex-1 block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">
                Scenario Name (saved to Neon PostgreSQL)
              </span>
              <input
                type="text"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                minLength={2}
                maxLength={80}
                required
                placeholder="e.g., College ERP Peak Exam Week"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-semibold cursor-pointer"
            >
              <BookmarkPlus className="h-4 w-4" />
              {saving ? "Saving..." : "Save & Get Share Link"}
            </button>
          </div>

          {saveError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{saveError}</span>
            </div>
          )}

          {savedUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <span className="font-medium">
                Saved to Neon PostgreSQL! Share URL:{" "}
                <code className="font-bold">{savedUrl}</code>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-emerald-300 text-emerald-800 font-semibold hover:bg-emerald-100 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
                <Link
                  href={savedUrl}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold hover:bg-emerald-800"
                >
                  Open <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Results report */}
      <EstimateReport
        estimate={estimate}
        title="Analysis Results"
        headerActions={
          <button
            type="button"
            onClick={() => setShowSaveBox((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Save Scenario
          </button>
        }
      />
    </div>
  );
}
