"use client";

import { Printer } from "lucide-react";
import RecommendationCard from "@/components/RecommendationCard";
import CostComparisonSection from "@/components/CostComparisonSection";
import ElasticitySection from "@/components/ElasticitySection";
import BreakEvenChart from "@/components/BreakEvenChart";
import { formatDate, formatInr } from "@/lib/format";
import type { EstimateResult } from "@/lib/types";

interface EstimateReportProps {
  estimate: EstimateResult;
  title?: string;
  subtitle?: string;
  /** Optional extra action buttons rendered next to Export PDF */
  headerActions?: React.ReactNode;
}

export default function EstimateReport({
  estimate,
  title,
  subtitle,
  headerActions,
}: EstimateReportProps) {
  const cheapest = estimate.costs.find((c) => c.id === estimate.cheapestOptionId);

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Print-only report title header */}
      <div className="print-only border-b-2 border-blue-700 pb-3 mb-4">
        <h1 className="text-2xl font-bold text-blue-900">
          CloudWise — Cloud Service Model &amp; Cost Report
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          {title ? `${title} · ` : ""}Generated {formatDate(estimate.calculatedAt)} ·
          ABES Cloud fictional rate card (30-day / 720-hour billing month)
        </p>
      </div>

      {/* Summary KPI strip + Export PDF button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          {title && (
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          )}
          <p className="text-xs text-slate-500 mt-0.5">
            {subtitle || `Estimated at ${formatDate(estimate.calculatedAt)}`}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {headerActions}
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-blue-700" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* Top quick-read KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cloud-card p-4">
          <span className="text-xs font-medium text-slate-500">Recommended</span>
          <p className="text-xl font-bold text-blue-800 mt-1">
            {estimate.recommendation.serviceModel}
          </p>
          <span className="text-xs text-slate-500">
            {estimate.recommendation.deploymentModel} Cloud
          </span>
        </div>

        <div className="cloud-card p-4">
          <span className="text-xs font-medium text-slate-500">Lowest Monthly Cost</span>
          <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
            {cheapest ? formatInr(cheapest.totalInr) : "—"}
          </p>
          <span className="text-xs text-slate-500">
            {cheapest ? cheapest.label : "—"}
          </span>
        </div>

        <div className="cloud-card p-4">
          <span className="text-xs font-medium text-slate-500">
            Scaling Waste Avoided
          </span>
          <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {estimate.iaasElasticity.overProvisioningWastePercent.toFixed(1)}%
          </p>
          <span className="text-xs text-slate-500 tabular-nums">
            {formatInr(estimate.iaasElasticity.monthlySavingsInr)} saved/mo
          </span>
        </div>

        <div className="cloud-card p-4">
          <span className="text-xs font-medium text-slate-500">SLA Breach Hours</span>
          <p
            className={`text-xl font-bold mt-1 tabular-nums ${
              estimate.iaasElasticity.slaBreachCount > 0
                ? "text-red-700"
                : "text-emerald-700"
            }`}
          >
            {estimate.iaasElasticity.slaBreachCount} / 24
          </p>
          <span className="text-xs text-slate-500">
            On {estimate.iaasElasticity.resourceLabel}
          </span>
        </div>
      </div>

      <RecommendationCard recommendation={estimate.recommendation} />
      <CostComparisonSection estimate={estimate} />
      <ElasticitySection
        iaasElasticity={estimate.iaasElasticity}
        paasElasticity={estimate.paasElasticity}
      />
      <BreakEvenChart breakEven={estimate.breakEven} />
    </div>
  );
}
