import Link from "next/link";
import { ArrowLeft, BookOpen, Cpu, IndianRupee, Layers, CloudCog } from "lucide-react";
import { ABES_RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudwise.config";
import { RECOMMENDATION_RULES } from "@/lib/rules";

export const metadata = {
  title: "How We Decide — CloudWise",
  description: "Exact rules, system parameters, and ABES Cloud rate card used by CloudWise.",
};

export default function HowWeDecidePage() {
  const serviceRules = RECOMMENDATION_RULES.filter((r) => r.category === "service");
  const deploymentRules = RECOMMENDATION_RULES.filter((r) => r.category === "deployment");

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <BookOpen className="h-7 w-7 text-blue-700" />
            How We Decide
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Every recommendation in CloudWise is deterministic and transparent — no black-box
            AI. Both this page and the recommendation engine read directly from{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">
              src/lib/rules.ts
            </code>{" "}
            and{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">
              src/config/cloudwise.config.ts
            </code>
            .
          </p>
        </div>
      </div>

      {/* Service Model Rules */}
      <section className="cloud-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-blue-700" />
          <h2 className="text-lg font-semibold text-slate-900">
            Service Model Rules (IaaS / PaaS / SaaS)
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Evaluated strictly top-to-bottom. The first matching rule selects the recommended
          service model.
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold w-16">Rule</th>
                <th className="py-3 px-4 font-semibold">Condition</th>
                <th className="py-3 px-4 font-semibold w-28">Outcome</th>
                <th className="py-3 px-4 font-semibold">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {serviceRules.map((rule) => (
                <tr key={rule.id} className="align-top">
                  <td className="py-3 px-4 font-bold text-blue-800">{rule.id}</td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">{rule.title}</p>
                    <code className="text-xs text-slate-600 block mt-1">
                      {rule.condition}
                    </code>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                      {rule.outcome}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 leading-relaxed">
                    {rule.explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="cloud-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CloudCog className="h-5 w-5 text-blue-700" />
          <h2 className="text-lg font-semibold text-slate-900">
            Deployment Model Rules (Public / Private / Hybrid / Community)
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Evaluated strictly top-to-bottom. The first matching rule selects the recommended
          deployment model.
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold w-16">Rule</th>
                <th className="py-3 px-4 font-semibold">Condition</th>
                <th className="py-3 px-4 font-semibold w-32">Outcome</th>
                <th className="py-3 px-4 font-semibold">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deploymentRules.map((rule) => (
                <tr key={rule.id} className="align-top">
                  <td className="py-3 px-4 font-bold text-blue-800">{rule.id}</td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">{rule.title}</p>
                    <code className="text-xs text-slate-600 block mt-1">
                      {rule.condition}
                    </code>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-900">
                      {rule.outcome}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 leading-relaxed">
                    {rule.explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* System Parameters + Rate Card side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="cloud-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-blue-700" />
            <h2 className="text-lg font-semibold text-slate-900">
              System Parameters
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Defined in{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">
              src/config/cloudwise.config.ts
            </code>
            .
          </p>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 text-slate-600">Target utilisation</td>
                <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                  {Math.round(SYSTEM_PARAMETERS.TARGET_UTILISATION * 100)}% per instance
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600">Minimum instances</td>
                <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                  {SYSTEM_PARAMETERS.MIN_INSTANCES} (at every hour)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600">Scale-up delay</td>
                <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                  {SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS} hour
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600">Billing month</td>
                <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                  {SYSTEM_PARAMETERS.DAYS_PER_MONTH} days ({SYSTEM_PARAMETERS.HOURS_PER_MONTH} hrs)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600">Reserved IaaS discount</td>
                <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                  {Math.round(SYSTEM_PARAMETERS.RESERVED_DISCOUNT * 100)}% off (all 720 hrs)
                </td>
              </tr>
            </tbody>
          </table>
          <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900">
            <strong>Sizing formula:</strong>{" "}
            <code>
              instances = max(1, ceil(req/s ÷ (capacity × 0.70)))
            </code>
          </div>
        </section>

        <section className="cloud-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-blue-700" />
            <h2 className="text-lg font-semibold text-slate-900">
              ABES Cloud Rate Card (Fictional)
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Simulated prices for Cloud Hackathon 2026 — nothing is ever billed.
          </p>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2 px-2 text-left font-semibold">Option</th>
                <th className="py-2 px-2 text-right font-semibold">Price</th>
                <th className="py-2 px-2 text-right font-semibold">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.values(ABES_RATE_CARD.iaasVms).map((vm) => (
                <tr key={vm.id}>
                  <td className="py-2 px-2 font-medium text-slate-900">
                    {vm.label} ({vm.vcpu} vCPU, {vm.ramGb} GB)
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    ₹{vm.hourlyRateInr}/hr
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    {vm.capacityRps} req/s
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2 px-2 font-medium text-slate-900">
                  Reserved IaaS (any size)
                </td>
                <td className="py-2 px-2 text-right">40% off × 720h</td>
                <td className="py-2 px-2 text-right">Same as VM</td>
              </tr>
              <tr>
                <td className="py-2 px-2 font-medium text-slate-900">
                  {ABES_RATE_CARD.paas.label}
                </td>
                <td className="py-2 px-2 text-right tabular-nums">
                  ₹{ABES_RATE_CARD.paas.hourlyRateInr}/hr
                </td>
                <td className="py-2 px-2 text-right tabular-nums">
                  {ABES_RATE_CARD.paas.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2 px-2 font-medium text-slate-900">
                  {ABES_RATE_CARD.saas.label}
                </td>
                <td className="py-2 px-2 text-right tabular-nums">
                  ₹{ABES_RATE_CARD.saas.monthlyPerUserInr}/user/mo
                </td>
                <td className="py-2 px-2 text-right">Unlimited</td>
              </tr>
              <tr>
                <td className="py-2 px-2 font-medium text-slate-900">
                  On-Premise Server
                </td>
                <td className="py-2 px-2 text-right tabular-nums">
                  ₹2,40,000/36 + ₹3,000/mo
                </td>
                <td className="py-2 px-2 text-right tabular-nums">400 req/s</td>
              </tr>
              <tr>
                <td className="py-2 px-2 font-medium text-slate-900">Storage</td>
                <td className="py-2 px-2 text-right tabular-nums">
                  ₹{ABES_RATE_CARD.storagePerGbMonthInr}/GB/mo
                </td>
                <td className="py-2 px-2 text-right">—</td>
              </tr>
              <tr>
                <td className="py-2 px-2 font-medium text-slate-900">
                  Data transfer out
                </td>
                <td className="py-2 px-2 text-right tabular-nums">
                  ₹{ABES_RATE_CARD.dataTransferOutPerGbInr}/GB
                </td>
                <td className="py-2 px-2 text-right">—</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      {/* System Architecture Diagram preview */}
      <section className="cloud-card p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          System Architecture Diagram
        </h2>
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/architecture-diagram.svg"
            alt="CloudWise system architecture diagram"
            className="w-full h-auto"
          />
        </div>
      </section>
    </div>
  );
}
