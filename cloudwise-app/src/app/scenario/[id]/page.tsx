"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Copy, GitCompare, AlertCircle } from "lucide-react";
import EstimateReport from "@/components/EstimateReport";
import { formatDate } from "@/lib/format";
import type { SavedScenarioRecord } from "@/lib/types";

export default function ShareScenarioPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const [scenario, setScenario] = useState<SavedScenarioRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/scenarios/${id}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data?.error || "Scenario could not be loaded.");
          return;
        }
        setScenario(data.scenario as SavedScenarioRecord);
      } catch {
        if (active) setError("Network error while fetching scenario.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="cloud-card p-10 text-center text-sm text-slate-500">
        Loading shared scenario from Neon PostgreSQL...
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="cloud-card p-8 max-w-xl mx-auto text-center space-y-4">
        <AlertCircle className="h-8 w-8 text-red-600 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">Scenario Unavailable</h1>
        <p className="text-sm text-slate-600">{error || "Scenario not found."}</p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/scenarios"
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            All Saved Scenarios
          </Link>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex items-center justify-between gap-3">
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Saved Scenarios
        </Link>
        <span className="text-xs text-slate-500 tabular-nums">
          ID: <code>{scenario.id}</code>
        </span>
      </div>

      <EstimateReport
        estimate={scenario.estimate}
        title={scenario.name}
        subtitle={`Saved in Neon PostgreSQL on ${formatDate(scenario.createdAt)} · ${scenario.workload.users.toLocaleString("en-IN")} users · ${scenario.workload.storageGb} GB storage · ${scenario.workload.dataOutGb} GB egress`}
        headerActions={
          <>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Link Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy Share Link
                </>
              )}
            </button>
            <Link
              href={`/compare?a=${scenario.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              <GitCompare className="h-3.5 w-3.5" />
              Compare
            </Link>
          </>
        }
      />
    </div>
  );
}
