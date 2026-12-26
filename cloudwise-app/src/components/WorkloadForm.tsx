"use client";

import { useState } from "react";
import {
  Users,
  HardDrive,
  ArrowUpFromLine,
  Sliders,
  ShieldCheck,
  GraduationCap,
  UtensilsCrossed,
  Play,
  RotateCcw,
} from "lucide-react";
import {
  WORKLOAD_TEMPLATES,
  type TemplateId,
} from "@/config/cloudwise.config";
import type { WorkloadInput } from "@/lib/types";

interface WorkloadFormProps {
  value: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  onSubmit: (workload: WorkloadInput) => void;
  loading?: boolean;
  errorMessages?: string[];
}

export default function WorkloadForm({
  value,
  onChange,
  onSubmit,
  loading = false,
  errorMessages = [],
}: WorkloadFormProps) {
  const [showCurveGrid, setShowCurveGrid] = useState(true);

  const peakRps = Math.max(...value.trafficCurve, 0);
  const avgRps =
    value.trafficCurve.reduce((sum, v) => sum + v, 0) / value.trafficCurve.length;

  const applyTemplate = (id: TemplateId) => {
    const t = WORKLOAD_TEMPLATES[id];
    const next: WorkloadInput = {
      users: t.users,
      storageGb: t.storageGb,
      dataOutGb: t.dataOutGb,
      osControlRequired: t.osControlRequired,
      dataOnCampus: t.dataOnCampus,
      trafficCurve: [...t.trafficCurve],
      template: id,
    };
    onChange(next);
    onSubmit(next);
  };

  const updateHour = (hour: number, raw: string) => {
    const num = raw === "" ? 0 : Math.max(0, Math.min(100_000, Number(raw)));
    const nextCurve = [...value.trafficCurve];
    nextCurve[hour] = Number.isFinite(num) ? num : 0;
    onChange({
      ...value,
      trafficCurve: nextCurve,
      template: value.template,
    });
  };

  const scaleCurve = (factor: number) => {
    const nextCurve = value.trafficCurve.map((v) =>
      Math.max(0, Math.min(100_000, Math.round(v * factor)))
    );
    onChange({ ...value, trafficCurve: nextCurve });
  };

  const flattenCurve = (flatRps: number) => {
    onChange({
      ...value,
      trafficCurve: Array(24).fill(flatRps),
      template: null,
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(value);
  };

  return (
    <form onSubmit={handleFormSubmit} className="cloud-card p-5 sm:p-6 space-y-6">
      {/* Header + templates */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Workload Configuration
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Load a preset template or customise users, storage, egress, and 24-hour traffic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Templates:
          </span>
          <button
            type="button"
            onClick={() => applyTemplate("college-erp")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              value.template === "college-erp"
                ? "bg-blue-700 text-white border-blue-700"
                : "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            College ERP
          </button>
          <button
            type="button"
            onClick={() => applyTemplate("food-delivery")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              value.template === "food-delivery"
                ? "bg-blue-700 text-white border-blue-700"
                : "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100"
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            Food Delivery
          </button>
        </div>
      </div>

      {/* Numeric inputs + Yes/No toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Users */}
        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
            <Users className="h-3.5 w-3.5 text-blue-600" />
            Number of Users
          </span>
          <input
            type="number"
            min={0}
            max={1000000}
            step={1}
            value={value.users}
            onChange={(e) =>
              onChange({
                ...value,
                users: e.target.value === "" ? 0 : Math.floor(Number(e.target.value)),
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </label>

        {/* Storage */}
        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
            <HardDrive className="h-3.5 w-3.5 text-blue-600" />
            Storage (GB)
          </span>
          <input
            type="number"
            min={0}
            max={1000000}
            step="any"
            value={value.storageGb}
            onChange={(e) =>
              onChange({
                ...value,
                storageGb: e.target.value === "" ? 0 : Number(e.target.value),
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </label>

        {/* Data transfer out */}
        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
            <ArrowUpFromLine className="h-3.5 w-3.5 text-blue-600" />
            Data Transfer Out (GB)
          </span>
          <input
            type="number"
            min={0}
            max={1000000}
            step="any"
            value={value.dataOutGb}
            onChange={(e) =>
              onChange({
                ...value,
                dataOutGb: e.target.value === "" ? 0 : Number(e.target.value),
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </label>

        {/* OS-level control */}
        <div>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
            <Sliders className="h-3.5 w-3.5 text-blue-600" />
            OS-Level Control?
          </span>
          <div className="grid grid-cols-2 rounded-lg border border-slate-300 overflow-hidden bg-slate-50">
            <button
              type="button"
              onClick={() => onChange({ ...value, osControlRequired: true })}
              className={`py-2 text-xs font-semibold transition-colors ${
                value.osControlRequired
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...value, osControlRequired: false })}
              className={`py-2 text-xs font-semibold transition-colors border-l border-slate-300 ${
                !value.osControlRequired
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              No
            </button>
          </div>
        </div>

        {/* Data on campus */}
        <div>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
            Data Stays On Campus?
          </span>
          <div className="grid grid-cols-2 rounded-lg border border-slate-300 overflow-hidden bg-slate-50">
            <button
              type="button"
              onClick={() => onChange({ ...value, dataOnCampus: true })}
              className={`py-2 text-xs font-semibold transition-colors ${
                value.dataOnCampus
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...value, dataOnCampus: false })}
              className={`py-2 text-xs font-semibold transition-colors border-l border-slate-300 ${
                !value.dataOnCampus
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              No
            </button>
          </div>
        </div>
      </div>

      {/* 24-hour traffic curve */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-slate-700">
              24-Hour Traffic Curve (requests / second)
            </span>
            <span className="ml-3 text-xs text-slate-500 tabular-nums">
              Peak: <strong className="text-slate-800">{peakRps} req/s</strong> · Avg:{" "}
              <strong className="text-slate-800">{avgRps.toFixed(1)} req/s</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => scaleCurve(0.5)}
              className="px-2.5 py-1 rounded text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              0.5×
            </button>
            <button
              type="button"
              onClick={() => scaleCurve(1.5)}
              className="px-2.5 py-1 rounded text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              1.5×
            </button>
            <button
              type="button"
              onClick={() => scaleCurve(2)}
              className="px-2.5 py-1 rounded text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              2×
            </button>
            <button
              type="button"
              onClick={() => flattenCurve(150)}
              className="px-2.5 py-1 rounded text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              Flat 150
            </button>
            <button
              type="button"
              onClick={() => setShowCurveGrid((p) => !p)}
              className="px-2.5 py-1 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100"
            >
              {showCurveGrid ? "Hide Hourly Inputs" : "Edit Hourly Inputs"}
            </button>
          </div>
        </div>

        {/* Mini visual bar sparkline */}
        <div
          className="h-16 bg-slate-50 border border-slate-200 rounded-lg p-2 flex items-end gap-1"
          aria-label="24-hour traffic preview bars"
        >
          {value.trafficCurve.map((rps, hour) => {
            const pct = peakRps > 0 ? Math.max(4, (rps / peakRps) * 100) : 4;
            return (
              <div
                key={hour}
                title={`${String(hour).padStart(2, "0")}:00 — ${rps} req/s`}
                className="flex-1 bg-blue-600/85 hover:bg-blue-700 rounded-t-sm transition-colors"
                style={{ height: `${pct}%` }}
              />
            );
          })}
        </div>

        {/* 24 hourly inputs */}
        {showCurveGrid && (
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
            {value.trafficCurve.map((rps, hour) => (
              <label key={hour} className="block">
                <span className="block text-[10px] font-medium text-slate-500 text-center mb-0.5 tabular-nums">
                  {String(hour).padStart(2, "0")}:00
                </span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  step="any"
                  value={rps}
                  onChange={(e) => updateHour(hour, e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs text-center text-slate-900 tabular-nums focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Validation / API errors */}
      {errorMessages.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <p className="font-semibold mb-1">Please fix the following inputs:</p>
          <ul className="list-disc list-inside space-y-0.5 text-xs">
            {errorMessages.map((msg, idx) => (
              <li key={idx}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => applyTemplate("college-erp")}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Default
        </button>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Play className="h-4 w-4" />
          {loading ? "Calculating via API..." : "Analyze Workload"}
        </button>
      </div>
    </form>
  );
}
