"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { AlertCircle, GitCompare } from "lucide-react";
import { formatInr, formatInrCompact } from "@/lib/format";
import type { SavedScenarioRecord } from "@/lib/types";

function CompareContent() {
  const searchParams = useSearchParams();
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [idA, setIdA] = useState<string>(searchParams.get("a") ?? "");
  const [idB, setIdB] = useState<string>(searchParams.get("b") ?? "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/scenarios");
        const data = await res.json();
        if (!res.ok) {
          setError(data?.error || "Unable to fetch saved scenarios.");
          return;
        }
        const list = data.scenarios as SavedScenarioRecord[];
        setScenarios(list);
        if (!idA && list.length >= 1) setIdA(list[0].id);
        if (!idB && list.length >= 2) setIdB(list[1].id);
      } catch {
        setError("Network error while loading scenarios.");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scA = scenarios.find((s) => s.id === idA) ?? null;
  const scB = scenarios.find((s) => s.id === idB) ?? null;

  const costCompareData =
    scA && scB
      ? scA.estimate.costs.map((costA) => {
          const costB = scB.estimate.costs.find((c) => c.id === costA.id);
          return {
            name: costA.label.replace(" (Bonus)", ""),
            [scA.name]: costA.totalInr,
            [scB.name]: costB?.totalInr ?? 0,
          };
        })
      : [];

  const trafficCompareData =
    scA && scB
      ? Array.from({ length: 24 }, (_, h) => ({
          hour: `${String(h).padStart(2, "0")}:00`,
          [scA.name]: scA.workload.trafficCurve[h],
          [scB.name]: scB.workload.trafficCurve[h],
        }))
      : [];

  const getCheapest = (sc: SavedScenarioRecord) =>
    sc.estimate.costs.find((c) => c.id === sc.estimate.cheapestOptionId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
          <GitCompare className="h-7 w-7 text-blue-700" />
          Compare Scenarios
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Pick any two saved scenarios from Neon PostgreSQL for a side-by-side cost,
          architecture, and SLA breach comparison.
        </p>
      </div>

      {loading && (
        <div className="cloud-card p-10 text-center text-sm text-slate-500">
          Loading saved scenarios...
        </div>
      )}

      {!loading && error && (
        <div className="cloud-card p-6 border-amber-200 bg-amber-50/70 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <AlertCircle className="h-4 w-4" />
            Database Not Available
          </div>
          <p className="text-xs text-amber-900/90">{error}</p>
        </div>
      )}

      {!loading && !error && scenarios.length < 2 && (
        <div className="cloud-card p-8 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            Save at least 2 scenarios to compare them
          </p>
          <p className="text-sm text-slate-500">
            Currently {scenarios.length} scenario{scenarios.length === 1 ? "" : "s"} saved.
          </p>
          <Link
            href="/"
            className="inline-block px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
          >
            Create Another Scenario
          </Link>
        </div>
      )}

      {!loading && !error && scenarios.length >= 2 && (
        <>
          {/* Scenario selectors */}
          <div className="cloud-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1.5">
                Scenario A
              </span>
              <select
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.workload.users} users)
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-teal-700 uppercase tracking-wide mb-1.5">
                Scenario B
              </span>
              <select
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.workload.users} users)
                  </option>
                ))}
              </select>
            </label>
          </div>

          {scA && scB && (
            <>
              {/* Side-by-side summary table */}
              <div className="cloud-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Metric</th>
                        <th className="py-3 px-4 font-semibold text-blue-800">
                          {scA.name}
                        </th>
                        <th className="py-3 px-4 font-semibold text-teal-800">
                          {scB.name}
                        </th>
                        <th className="py-3 px-4 font-semibold text-right">
                          Difference (B − A)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-3 px-4 text-slate-600">Users</td>
                        <td className="py-3 px-4 tabular-nums font-medium">
                          {scA.workload.users.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 tabular-nums font-medium">
                          {scB.workload.users.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                          {(scB.workload.users - scA.workload.users).toLocaleString("en-IN")}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 text-slate-600">Peak RPS</td>
                        <td className="py-3 px-4 tabular-nums font-medium">
                          {scA.estimate.recommendation.metrics.peakRps} req/s
                        </td>
                        <td className="py-3 px-4 tabular-nums font-medium">
                          {scB.estimate.recommendation.metrics.peakRps} req/s
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                          {scB.estimate.recommendation.metrics.peakRps -
                            scA.estimate.recommendation.metrics.peakRps}{" "}
                          req/s
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 text-slate-600">Service / Deployment</td>
                        <td className="py-3 px-4 font-semibold text-blue-800">
                          {scA.estimate.recommendation.serviceModel} ·{" "}
                          {scA.estimate.recommendation.deploymentModel}
                        </td>
                        <td className="py-3 px-4 font-semibold text-teal-800">
                          {scB.estimate.recommendation.serviceModel} ·{" "}
                          {scB.estimate.recommendation.deploymentModel}
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-slate-500">
                          {scA.estimate.recommendation.serviceModel ===
                            scB.estimate.recommendation.serviceModel &&
                          scA.estimate.recommendation.deploymentModel ===
                            scB.estimate.recommendation.deploymentModel
                            ? "Same"
                            : "Different"}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 text-slate-600">Lowest Monthly Cost</td>
                        <td className="py-3 px-4 tabular-nums font-bold text-slate-900">
                          {formatInr(getCheapest(scA)?.totalInr ?? 0, true)}{" "}
                          <span className="text-[11px] font-normal text-slate-500">
                            ({getCheapest(scA)?.label})
                          </span>
                        </td>
                        <td className="py-3 px-4 tabular-nums font-bold text-slate-900">
                          {formatInr(getCheapest(scB)?.totalInr ?? 0, true)}{" "}
                          <span className="text-[11px] font-normal text-slate-500">
                            ({getCheapest(scB)?.label})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums font-semibold">
                          {formatInr(
                            (getCheapest(scB)?.totalInr ?? 0) -
                              (getCheapest(scA)?.totalInr ?? 0),
                            true
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 text-slate-600">
                          Over-Provisioning Waste
                        </td>
                        <td className="py-3 px-4 tabular-nums">
                          {scA.estimate.iaasElasticity.overProvisioningWastePercent.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 tabular-nums">
                          {scB.estimate.iaasElasticity.overProvisioningWastePercent.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {(
                            scB.estimate.iaasElasticity.overProvisioningWastePercent -
                            scA.estimate.iaasElasticity.overProvisioningWastePercent
                          ).toFixed(1)}
                          %
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 text-slate-600">SLA Breach Hours</td>
                        <td className="py-3 px-4 tabular-nums font-semibold text-red-700">
                          {scA.estimate.iaasElasticity.slaBreachCount} / 24
                        </td>
                        <td className="py-3 px-4 tabular-nums font-semibold text-red-700">
                          {scB.estimate.iaasElasticity.slaBreachCount} / 24
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {scB.estimate.iaasElasticity.slaBreachCount -
                            scA.estimate.iaasElasticity.slaBreachCount}{" "}
                          hrs
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cost comparison chart */}
              <div className="cloud-card p-5 space-y-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Monthly Total Cost Side-by-Side
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costCompareData} margin={{ top: 10, right: 16, left: 6, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fill: "#334155", fontSize: 11 }} />
                      <YAxis
                        tickFormatter={(v) => formatInrCompact(Number(v))}
                        tick={{ fill: "#475569", fontSize: 11 }}
                      />
                      <Tooltip formatter={(v) => formatInr(Number(v), true)} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey={scA.name} fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey={scB.name} fill="#0d9488" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Traffic overlay chart */}
              <div className="cloud-card p-5 space-y-3">
                <h2 className="text-base font-semibold text-slate-900">
                  24-Hour Traffic Curve Comparison (req/s)
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trafficCompareData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="hour" tick={{ fill: "#475569", fontSize: 10 }} interval={1} />
                      <YAxis tick={{ fill: "#475569", fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Line type="monotone" dataKey={scA.name} stroke="#1d4ed8" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey={scB.name} stroke="#0d9488" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="cloud-card p-10 text-center text-sm text-slate-500">
          Loading comparison view...
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
