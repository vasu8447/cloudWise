"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Sparkles, Trophy } from "lucide-react";
import { formatInr, formatInrCompact } from "@/lib/format";
import type { EstimateResult } from "@/lib/types";

interface CostComparisonSectionProps {
  estimate: EstimateResult;
}

export default function CostComparisonSection({
  estimate,
}: CostComparisonSectionProps) {
  const { costs, vmComparisons, mixedPlan, parameters } = estimate;

  const chartData = costs.map((item) => ({
    name: item.label.replace(" (Bonus)", ""),
    Compute: item.computeInr,
    Storage: item.storageInr,
    Transfer: item.transferInr,
    total: item.totalInr,
  }));

  return (
    <section className="cloud-card p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Monthly Cost Comparison ({parameters.daysPerMonth}-Day Month ·{" "}
            {parameters.hoursPerMonth} hrs)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Simulated ABES Cloud rate card — compute, storage (₹2/GB), and egress
            (₹5/GB) shown separately.
          </p>
        </div>
      </div>

      {/* Stacked bar chart */}
      <div className="h-72 w-full rounded-xl border border-slate-100 bg-slate-50/40 p-3">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 16, left: 6, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="name"
              tick={{ fill: "#334155", fontSize: 11 }}
              interval={0}
              angle={-10}
              textAnchor="end"
              height={46}
            />
            <YAxis
              tickFormatter={(v) => formatInrCompact(Number(v))}
              tick={{ fill: "#475569", fontSize: 11 }}
            />
            <Tooltip
              formatter={(value) => formatInr(Number(value), true)}
              contentStyle={{
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar dataKey="Compute" stackId="a" fill="#1d4ed8" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Storage" stackId="a" fill="#38bdf8" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Transfer" stackId="a" fill="#94a3b8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Main cost breakdown table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide border-b border-slate-200">
            <tr>
              <th className="py-3 px-4 font-semibold">Option</th>
              <th className="py-3 px-4 font-semibold">Sizing</th>
              <th className="py-3 px-4 font-semibold text-right">Compute</th>
              <th className="py-3 px-4 font-semibold text-right">Storage</th>
              <th className="py-3 px-4 font-semibold text-right">Transfer</th>
              <th className="py-3 px-4 font-semibold text-right">Monthly Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {costs.map((item) => (
              <tr
                key={item.id}
                className={
                  item.isCheapest ? "bg-emerald-50/70 font-medium" : "hover:bg-slate-50/60"
                }
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {item.label}
                    </span>
                    {item.isCheapest && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <Trophy className="h-3 w-3" />
                        Lowest
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{item.detail}</p>
                </td>
                <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                  {item.instancesSummary}
                </td>
                <td className="py-3 px-4 text-right tabular-nums text-slate-800">
                  {formatInr(item.computeInr, true)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                  {formatInr(item.storageInr, true)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                  {formatInr(item.transferInr, true)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums font-bold text-slate-900">
                  {formatInr(item.totalInr, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bonus: Mixed Plan Optimizer card */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 uppercase tracking-wide">
              <Sparkles className="h-3.5 w-3.5" />
              Bonus: Cheapest Mixed Plan (Reserved Base + On-Demand Peak)
            </span>
            <p className="text-sm text-slate-800">
              Best split:{" "}
              <strong>
                {mixedPlan.reservedInstances} Reserved + up to{" "}
                {mixedPlan.maxOnDemandInstances} On-Demand
              </strong>{" "}
              ({mixedPlan.vmLabel}, peak = {mixedPlan.peakInstances} VMs)
            </p>
            <p className="text-xs text-slate-600 tabular-nums">
              Reserved base: {formatInr(mixedPlan.reservedMonthlyComputeInr, true)} + On-demand burst:{" "}
              {formatInr(mixedPlan.onDemandMonthlyComputeInr, true)} + Storage &amp; egress:{" "}
              {formatInr(mixedPlan.storageInr + mixedPlan.transferInr, true)}
            </p>
          </div>

          <div className="text-left md:text-right shrink-0">
            <p className="text-2xl font-bold text-blue-900 tabular-nums">
              {formatInr(mixedPlan.totalInr, true)}
              <span className="text-xs font-normal text-slate-600"> /mo</span>
            </p>
            <p className="text-xs font-medium text-emerald-700 tabular-nums mt-0.5">
              Saves {formatInr(mixedPlan.savingsVsOnDemandInr)} vs On-Demand ·{" "}
              {formatInr(mixedPlan.savingsVsReservedInr)} vs pure Reserved
            </p>
          </div>
        </div>
      </div>

      {/* All 3 IaaS VM sizes breakdown */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2">
          IaaS VM Size Comparison (Monthly Compute Only)
        </h3>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2 px-3 font-semibold">VM Size</th>
                <th className="py-2 px-3 font-semibold">Rate / Capacity</th>
                <th className="py-2 px-3 font-semibold text-right">Peak VMs</th>
                <th className="py-2 px-3 font-semibold text-right">On-Demand (Dynamic)</th>
                <th className="py-2 px-3 font-semibold text-right">On-Demand (Fixed Peak)</th>
                <th className="py-2 px-3 font-semibold text-right">Reserved (40% off × 720h)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vmComparisons.map((vm) => (
                <tr key={vm.vmSize}>
                  <td className="py-2 px-3 font-semibold text-slate-900">{vm.label}</td>
                  <td className="py-2 px-3 text-slate-600 tabular-nums">
                    ₹{vm.hourlyRateInr}/hr · {vm.capacityRps} req/s
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums">{vm.peakInstances}</td>
                  <td className="py-2 px-3 text-right tabular-nums text-blue-800 font-medium">
                    {formatInr(vm.onDemandDynamicComputeInr, true)}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums text-slate-600">
                    {formatInr(vm.onDemandFixedPeakComputeInr, true)}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums text-slate-800">
                    {formatInr(vm.reservedComputeInr, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] text-slate-500">
        Note: For a fair apples-to-apples comparison, ABES Cloud storage (₹2/GB/month)
        and data transfer out (₹5/GB) are listed separately for every option including
        SaaS and On-Premise.
      </p>
    </section>
  );
}
