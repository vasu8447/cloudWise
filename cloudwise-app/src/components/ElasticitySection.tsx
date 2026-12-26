"use client";

import { useState } from "react";
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { AlertTriangle, CheckCircle2, Gauge, TrendingDown } from "lucide-react";
import { formatInr } from "@/lib/format";
import type { ElasticitySummary } from "@/lib/types";

interface ElasticitySectionProps {
  iaasElasticity: ElasticitySummary;
  paasElasticity: ElasticitySummary;
}

export default function ElasticitySection({
  iaasElasticity,
  paasElasticity,
}: ElasticitySectionProps) {
  const [mode, setMode] = useState<"iaas" | "paas">("iaas");
  const sim = mode === "iaas" ? iaasElasticity : paasElasticity;

  const breachRows = sim.hours.filter((h) => h.isSlaBreach);

  const chartData = sim.hours.map((h) => ({
    label: h.label,
    Needed: h.neededInstances,
    Active: h.activeInstances,
    FixedPeak: h.fixedPeakInstances,
    Breach: h.isSlaBreach ? h.activeInstances : null,
    rps: h.rps,
  }));

  return (
    <section className="cloud-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            24-Hour Elasticity Simulator
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Target utilisation{" "}
            <strong>{Math.round(sim.targetUtilisation * 100)}%</strong> · Min{" "}
            <strong>{sim.minInstances}</strong> instance · Scale-up delay{" "}
            <strong>{sim.scaleUpDelayHours} hr</strong> ·{" "}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              ceil(rps / ({sim.capacityRps} × 0.70))
            </code>
          </p>
        </div>

        {/* Toggle between IaaS best VM and PaaS */}
        <div className="no-print inline-flex rounded-lg border border-slate-300 overflow-hidden bg-slate-50 self-start">
          <button
            type="button"
            onClick={() => setMode("iaas")}
            className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "iaas"
                ? "bg-blue-700 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {iaasElasticity.resourceLabel}
          </button>
          <button
            type="button"
            onClick={() => setMode("paas")}
            className={`px-3 py-1.5 text-xs font-semibold border-l border-slate-300 transition-colors ${
              mode === "paas"
                ? "bg-blue-700 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            PaaS (150 req/s)
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Gauge className="h-3.5 w-3.5 text-blue-600" />
            Over-Provisioning Waste
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {sim.overProvisioningWastePercent.toFixed(1)}%
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {sim.totalNeededInstanceHoursPerDay} needed vs{" "}
            {sim.totalFixedPeakInstanceHoursPerDay} peak inst-hrs/day
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 mb-1">
            <TrendingDown className="h-3.5 w-3.5" />
            Saved by Scaling / Month
          </div>
          <p className="text-2xl font-bold text-emerald-900 tabular-nums">
            {formatInr(sim.monthlySavingsInr)}
          </p>
          <p className="text-[11px] text-emerald-800/80 mt-0.5 tabular-nums">
            {formatInr(sim.dynamicMonthlyComputeInr)} vs{" "}
            {formatInr(sim.fixedPeakMonthlyComputeInr)} fixed
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <span className="block text-xs text-slate-500 mb-1">
            Fixed Peak Instances
          </span>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {sim.peakInstances}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            Peak traffic: {sim.peakRps} req/s
          </p>
        </div>

        <div
          className={`rounded-xl border p-3.5 ${
            sim.slaBreachCount > 0
              ? "border-red-200 bg-red-50/80"
              : "border-emerald-200 bg-emerald-50/70"
          }`}
        >
          <div
            className={`flex items-center gap-1.5 text-xs mb-1 ${
              sim.slaBreachCount > 0 ? "text-red-700" : "text-emerald-700"
            }`}
          >
            {sim.slaBreachCount > 0 ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            SLA Breach Hours
          </div>
          <p
            className={`text-2xl font-bold tabular-nums ${
              sim.slaBreachCount > 0 ? "text-red-800" : "text-emerald-900"
            }`}
          >
            {sim.slaBreachCount} / 24
          </p>
          <p
            className={`text-[11px] mt-0.5 ${
              sim.slaBreachCount > 0 ? "text-red-700" : "text-emerald-800/80"
            }`}
          >
            {sim.slaBreachCount > 0
              ? "Due to 1-hour scale-up delay"
              : "No breaches detected"}
          </p>
        </div>
      </div>

      {/* Instance scaling chart */}
      <div className="h-72 w-full rounded-xl border border-slate-100 bg-slate-50/40 p-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="label"
              tick={{ fill: "#475569", fontSize: 10 }}
              interval={1}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "#475569", fontSize: 11 }}
              label={{
                value: "Instances",
                angle: -90,
                position: "insideLeft",
                style: { fontSize: 11, fill: "#64748b" },
              }}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Area
              type="stepAfter"
              dataKey="Needed"
              name="Needed Instances"
              stroke="#2563eb"
              fill="#dbeafe"
              strokeWidth={2}
            />
            <Line
              type="stepAfter"
              dataKey="Active"
              name="Active (1h delay)"
              stroke="#0f766e"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="FixedPeak"
              name="Fixed Peak Provisioning"
              stroke="#64748b"
              strokeDasharray="5 5"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="Breach"
              name="SLA Breach Hour"
              stroke="transparent"
              dot={{ r: 5, fill: "#dc2626", stroke: "#ffffff", strokeWidth: 1.5 }}
              activeDot={{ r: 7, fill: "#b91c1c" }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Explicit SLA breach log — never hidden */}
      <div
        className={`rounded-xl border p-4 ${
          breachRows.length > 0
            ? "border-red-200 bg-red-50/50"
            : "border-emerald-200 bg-emerald-50/50"
        }`}
      >
        <div className="flex items-center gap-2 mb-2">
          {breachRows.length > 0 ? (
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          )}
          <h3
            className={`text-sm font-semibold ${
              breachRows.length > 0 ? "text-red-900" : "text-emerald-900"
            }`}
          >
            {breachRows.length > 0
              ? `SLA Breach Log — ${breachRows.length} Breach Hour${breachRows.length === 1 ? "" : "s"} Reported`
              : "SLA Breach Log — Zero Breaches"}
          </h3>
        </div>

        {breachRows.length === 0 ? (
          <p className="text-xs text-emerald-800">
            Active instances stayed at or above needed instances during every hour of
            the 24-hour curve at 70% target utilisation.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-red-200 bg-white mt-2">
            <table className="w-full text-xs text-left">
              <thead className="bg-red-50 text-red-900 border-b border-red-200">
                <tr>
                  <th className="py-2 px-3 font-semibold">Hour</th>
                  <th className="py-2 px-3 font-semibold text-right">Traffic (req/s)</th>
                  <th className="py-2 px-3 font-semibold text-right">Needed</th>
                  <th className="py-2 px-3 font-semibold text-right">Active</th>
                  <th className="py-2 px-3 font-semibold text-right">Shortfall</th>
                  <th className="py-2 px-3 font-semibold text-right">Utilisation</th>
                  <th className="py-2 px-3 font-semibold">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-100">
                {breachRows.map((h) => (
                  <tr key={h.hour}>
                    <td className="py-2 px-3 font-semibold text-slate-900 tabular-nums">
                      {h.label}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">{h.rps}</td>
                    <td className="py-2 px-3 text-right tabular-nums font-medium">
                      {h.neededInstances}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums text-red-700 font-bold">
                      {h.activeInstances}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums text-red-700">
                      -{h.shortfallInstances}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums font-semibold">
                      {h.utilisationPercent.toFixed(1)}%
                    </td>
                    <td className="py-2 px-3">
                      {h.isHardOverload ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-700 text-white">
                          Hard Overload (&gt;100%)
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                          Above 70% Target
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
