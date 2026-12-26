"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  ExternalLink,
  Trash2,
  GitCompare,
  AlertCircle,
  Plus,
} from "lucide-react";
import { formatDate, formatInr } from "@/lib/format";
import type { SavedScenarioRecord } from "@/lib/types";

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadScenarios = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios");
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not load saved scenarios.");
        setScenarios([]);
        return;
      }
      setScenarios(data.scenarios as SavedScenarioRecord[]);
    } catch {
      setError("Network error while contacting GET /api/scenarios.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScenarios();
  }, []);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
        setSelectedIds((prev) => prev.filter((x) => x !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Bookmark className="h-7 w-7 text-blue-700" />
            Saved Scenarios
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Stored persistently in Neon PostgreSQL. Every scenario has a unique shareable
            URL at <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">/scenario/[id]</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length === 2 && (
            <Link
              href={`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm"
            >
              <GitCompare className="h-3.5 w-3.5" />
              Compare Selected (2)
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            New Estimate
          </Link>
        </div>
      </div>

      {loading && (
        <div className="cloud-card p-10 text-center text-sm text-slate-500">
          Loading saved scenarios from Neon PostgreSQL...
        </div>
      )}

      {!loading && error && (
        <div className="cloud-card p-6 border-amber-200 bg-amber-50/70 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <AlertCircle className="h-4 w-4" />
            Database Not Available
          </div>
          <p className="text-xs text-amber-900/90 leading-relaxed">{error}</p>
          <p className="text-xs text-slate-600">
            To enable saving and sharing scenarios, create a free Neon PostgreSQL
            database (no credit card needed), copy its connection string into{" "}
            <code className="bg-white px-1.5 py-0.5 rounded border border-amber-200">
              .env.local
            </code>{" "}
            as <code>DATABASE_URL</code>, and restart the dev server.
          </p>
        </div>
      )}

      {!loading && !error && scenarios.length === 0 && (
        <div className="cloud-card p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-800">
            No saved scenarios yet
          </p>
          <p className="text-sm text-slate-500">
            Run an estimate on the Dashboard and click <strong>Save Scenario</strong> to
            generate a shareable URL.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
          >
            Go to Dashboard
          </Link>
        </div>
      )}

      {!loading && !error && scenarios.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            Tip: Select any <strong>2 scenarios</strong> using the checkboxes to compare
            them side by side.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scenarios.map((sc) => {
              const cheapest = sc.estimate.costs.find(
                (c) => c.id === sc.estimate.cheapestOptionId
              );
              const isSelected = selectedIds.includes(sc.id);

              return (
                <div
                  key={sc.id}
                  className={`cloud-card p-5 space-y-3 transition-colors ${
                    isSelected ? "border-emerald-500 ring-1 ring-emerald-400" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(sc.id)}
                        className="mt-1 h-4 w-4 accent-emerald-600 rounded"
                      />
                      <div>
                        <h2 className="font-semibold text-slate-900 leading-snug">
                          {sc.name}
                        </h2>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Saved {formatDate(sc.createdAt)}
                        </p>
                      </div>
                    </label>
                    <span className="shrink-0 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                      {sc.estimate.recommendation.serviceModel} ·{" "}
                      {sc.estimate.recommendation.deploymentModel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 border border-slate-100 p-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Users</span>
                      <strong className="text-slate-900 tabular-nums">
                        {sc.workload.users.toLocaleString("en-IN")}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Lowest Cost</span>
                      <strong className="text-emerald-700 tabular-nums">
                        {cheapest ? formatInr(cheapest.totalInr) : "—"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">SLA Breaches</span>
                      <strong
                        className={`tabular-nums ${
                          sc.estimate.iaasElasticity.slaBreachCount > 0
                            ? "text-red-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {sc.estimate.iaasElasticity.slaBreachCount} hrs
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Link
                      href={`/scenario/${sc.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      Open /scenario/{sc.id.slice(0, 8)}…
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDelete(sc.id)}
                      disabled={deletingId === sc.id}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                      aria-label={`Delete ${sc.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingId === sc.id ? "Removing..." : "Delete"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
