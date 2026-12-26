"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { formatInr, formatInrCompact } from "@/lib/format";
import type { BreakEvenAnalysis } from "@/lib/types";

interface BreakEvenChartProps {
  breakEven: BreakEvenAnalysis;
}

export default function BreakEvenChart({ breakEven }: BreakEvenChartProps) {
  const chartData = breakEven.points.map((pt) => ({
    month: pt.month,
    OnPremise: pt.onPremiseCumulativeInr,
    Cloud: pt.cloudCumulativeInr,
  }));

  return (
    <section className="cloud-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1">
            <TrendingUp className="h-3.5 w-3.5" />
            Bonus: On-Premise vs Cloud Break-Even Analysis
          </span>
          <h2 className="text-lg font-semibold text-slate-900">
            48-Month Cumulative Cost Crossover
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {breakEven.onPremiseServers} on-premise server
            {breakEven.onPremiseServers === 1 ? "" : "s"} (
            {formatInr(breakEven.onPremiseUpfrontInr)} upfront +{" "}
            {formatInr(breakEven.onPremiseMonthlyRecurringInr)}/mo) vs{" "}
            <strong>{breakEven.cheapestCloudOptionLabel}</strong> (
            {formatInr(breakEven.cheapestCloudMonthlyInr)}/mo)
          </p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-center shrink-0">
          <span className="block text-[10px] font-semibold uppercase tracking-wide text-blue-700">
            Break-Even Month
          </span>
          <span className="block text-xl font-bold text-blue-950 tabular-nums">
            {breakEven.breakEvenMonth !== null
              ? `Month ${breakEven.breakEvenMonth}`
              : `> ${breakEven.horizonMonths} mo`}
          </span>
        </div>
      </div>

      <div className="h-64 w-full rounded-xl border border-slate-100 bg-slate-50/40 p-3">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 10, right: 20, left: 6, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="month"
              tickFormatter={(v) => `M${v}`}
              tick={{ fill: "#475569", fontSize: 11 }}
            />
            <YAxis
              tickFormatter={(v) => formatInrCompact(Number(v))}
              tick={{ fill: "#475569", fontSize: 11 }}
            />
            <Tooltip
              labelFormatter={(m) => `Month ${m}`}
              formatter={(value) => formatInr(Number(value))}
              contentStyle={{
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Line
              type="monotone"
              dataKey="OnPremise"
              name="On-Premise (Cumulative)"
              stroke="#0f172a"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="Cloud"
              name={`${breakEven.cheapestCloudOptionLabel} (Cumulative)`}
              stroke="#2563eb"
              strokeWidth={2.5}
              dot={false}
            />
            {breakEven.breakEvenMonth !== null && (
              <ReferenceLine
                x={breakEven.breakEvenMonth}
                stroke="#059669"
                strokeDasharray="4 4"
                label={{
                  value: `Break-even M${breakEven.breakEvenMonth}`,
                  position: "top",
                  fill: "#047857",
                  fontSize: 11,
                }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
