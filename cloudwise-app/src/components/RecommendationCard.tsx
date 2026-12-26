import Link from "next/link";
import { ArrowRight, CheckCircle2, CloudCog, Layers } from "lucide-react";
import type { RecommendationResult } from "@/lib/types";

interface RecommendationCardProps {
  recommendation: RecommendationResult;
}

export default function RecommendationCard({
  recommendation,
}: RecommendationCardProps) {
  const {
    serviceModel,
    deploymentModel,
    recommendedVmSize,
    reasons,
    triggeredServiceRuleId,
    triggeredDeploymentRuleId,
    metrics,
  } = recommendation;

  return (
    <section className="cloud-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Recommended Cloud Architecture
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Deterministic recommendation based on your exact workload inputs.
          </p>
        </div>
        <Link
          href="/how-we-decide"
          className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-lg transition-colors self-start"
        >
          How We Decide
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Headline badges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <div className="rounded-xl bg-blue-700 text-white p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-blue-100 uppercase tracking-wide">
              Service Model
            </span>
            <Layers className="h-4 w-4 text-blue-200" />
          </div>
          <p className="text-2xl font-bold tracking-tight">{serviceModel}</p>
          <p className="text-xs text-blue-100 mt-1">
            Matched Rule <span className="font-semibold">{triggeredServiceRuleId}</span>
          </p>
        </div>

        <div className="rounded-xl bg-sky-50 border border-sky-200 text-slate-900 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-blue-700 uppercase tracking-wide">
              Deployment Model
            </span>
            <CloudCog className="h-4 w-4 text-blue-700" />
          </div>
          <p className="text-2xl font-bold tracking-tight text-blue-950">
            {deploymentModel} Cloud
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Matched Rule{" "}
            <span className="font-semibold text-blue-800">
              {triggeredDeploymentRuleId}
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
            Workload Profile
          </span>
          <div className="grid grid-cols-2 gap-y-2 gap-x-3 mt-2 text-xs">
            <div>
              <span className="text-slate-500 block">Users</span>
              <strong className="text-slate-900 tabular-nums">
                {metrics.users.toLocaleString("en-IN")}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">Best IaaS Size</span>
              <strong className="text-slate-900 uppercase">
                {recommendedVmSize} VM
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">Peak / Avg</span>
              <strong className="text-slate-900 tabular-nums">
                {metrics.peakRps} / {metrics.avgRps.toFixed(0)} req/s
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">Burst Ratio</span>
              <strong className="text-slate-900 tabular-nums">
                {metrics.peakToAvgRatio.toFixed(2)}×
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Understandable reasons */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2.5">
          Why CloudWise recommends this
        </p>
        <ul className="space-y-2">
          {reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
              <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
