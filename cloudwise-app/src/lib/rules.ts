import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  type TemplateId,
} from "@/config/cloudwise.config";
import type {
  DeploymentModel,
  RecommendationResult,
  RecommendationRule,
  ServiceModel,
  VmComparisonRow,
  WorkloadInput,
} from "@/lib/types";

/**
 * Single source of truth for ALL recommendation rules.
 * Both the recommendation engine and the "How We Decide" page read from this array,
 * guaranteeing that documentation never drifts out of sync with code.
 */
export const RECOMMENDATION_RULES: RecommendationRule[] = [
  // ---- Service Model Rules (evaluated top to bottom; first match wins) ----
  {
    id: "S1",
    category: "service",
    title: "OS-Level Control Required",
    condition: "OS-level control = Yes",
    outcome: "IaaS",
    explanation:
      "Only IaaS exposes the guest operating system, kernel parameters, custom networking, and low-level runtime packages. PaaS and SaaS hide the OS layer.",
  },
  {
    id: "S2",
    category: "service",
    title: "Campus Residency Without OS Control",
    condition: "OS-level control = No AND Data must stay on campus = Yes",
    outcome: "PaaS",
    explanation:
      "When data must remain on campus, a managed internal/hybrid PaaS avoids handing sensitive records to an external SaaS vendor while still freeing developers from OS patching.",
  },
  {
    id: "S3",
    category: "service",
    title: "Low-Traffic Standardised SaaS Economics",
    condition:
      "OS-level control = No AND Data on campus = No AND SaaS total ≤ PaaS & IaaS totals AND Peak ≤ 200 req/s",
    outcome: "SaaS",
    explanation:
      "For small teams with modest traffic and no special OS or residency needs, a per-user SaaS subscription eliminates server operations at the lowest monthly cost.",
  },
  {
    id: "S4",
    category: "service",
    title: "Elastic or Cost-Competitive Managed Platform",
    condition:
      "OS-level control = No AND Data on campus = No AND (Peak/Avg ratio ≥ 1.8 OR PaaS total ≤ IaaS total)",
    outcome: "PaaS",
    explanation:
      "Spiky workloads benefit from PaaS single-instance autoscaling and zero VM maintenance, reducing operational effort compared to managing raw IaaS servers.",
  },
  {
    id: "S5",
    category: "service",
    title: "Steady High-Scale Infrastructure Fallback",
    condition: "All other workloads (steady high traffic where IaaS is cheapest)",
    outcome: "IaaS",
    explanation:
      "When traffic is steady and large enough that reserved or right-sized IaaS VMs beat PaaS and SaaS on price, IaaS delivers the best cloud economics.",
  },

  // ---- Deployment Model Rules (evaluated top to bottom; first match wins) ----
  {
    id: "D1",
    category: "deployment",
    title: "On-Campus Data With Burst Traffic",
    condition: "Data must stay on campus = Yes AND Peak/Avg traffic ratio ≥ 2.0",
    outcome: "Hybrid",
    explanation:
      "Sensitive data stays strictly inside the campus private infrastructure while elastic peak traffic (2× or higher than average) bursts out to public cloud instances.",
  },
  {
    id: "D2",
    category: "deployment",
    title: "Strict On-Campus Steady Workload",
    condition: "Data must stay on campus = Yes AND Peak/Avg traffic ratio < 2.0",
    outcome: "Private",
    explanation:
      "Because traffic is relatively predictable and data cannot leave campus, running entirely inside a dedicated private cloud satisfies compliance without hybrid complexity.",
  },
  {
    id: "D3",
    category: "deployment",
    title: "Shared Academic Consortium Workload",
    condition:
      "Template = College ERP AND Data on campus = No AND Users ≤ 1,500",
    outcome: "Community",
    explanation:
      "Partner colleges running the same ERP platform can share a governed community cloud to split infrastructure cost while keeping education-specific compliance.",
  },
  {
    id: "D4",
    category: "deployment",
    title: "Open Startup / General Workload",
    condition: "All other workloads with no campus residency restriction",
    outcome: "Public",
    explanation:
      "With no on-campus restriction, Public Cloud provides instant on-demand provisioning, measured pay-as-you-go billing, and maximum elasticity with zero upfront hardware capex.",
  },
];

function computePeakToAvg(trafficCurve: number[]): {
  peakRps: number;
  avgRps: number;
  peakToAvgRatio: number;
} {
  const peakRps = Math.max(...trafficCurve, 0);
  const avgRps =
    trafficCurve.length > 0
      ? trafficCurve.reduce((sum, v) => sum + v, 0) / trafficCurve.length
      : 0;
  const peakToAvgRatio = avgRps > 0 ? Math.round((peakRps / avgRps) * 100) / 100 : 1;
  return {
    peakRps,
    avgRps: Math.round(avgRps * 100) / 100,
    peakToAvgRatio,
  };
}

/**
 * Deterministically recommends ONE service model (IaaS / PaaS / SaaS)
 * and ONE deployment model (Public / Private / Hybrid / Community) using the
 * exact rule set listed on /how-we-decide.
 */
export function recommendArchitecture(params: {
  workload: WorkloadInput;
  vmComparisons: VmComparisonRow[];
  bestIaasTotalInr: number;
  paasTotalInr: number;
  saasTotalInr: number;
}): RecommendationResult {
  const { workload, vmComparisons, bestIaasTotalInr, paasTotalInr, saasTotalInr } = params;
  const { peakRps, avgRps, peakToAvgRatio } = computePeakToAvg(workload.trafficCurve);
  const reasons: string[] = [];

  // Choose the best VM size based on lowest dynamic on-demand monthly total
  const bestVm = vmComparisons.reduce((best, current) =>
    current.onDemandDynamicTotalInr < best.onDemandDynamicTotalInr ? current : best
  );

  // --- Service model decision ---
  let serviceModel: ServiceModel;
  let triggeredServiceRuleId: string;

  if (workload.osControlRequired) {
    serviceModel = "IaaS";
    triggeredServiceRuleId = "S1";
    reasons.push(
      `Rule S1: You requested OS-level control, so IaaS (${bestVm.label}) is required to manage the operating system, kernel, and custom runtimes.`
    );
  } else if (workload.dataOnCampus) {
    serviceModel = "PaaS";
    triggeredServiceRuleId = "S2";
    reasons.push(
      `Rule S2: Data must stay on campus and OS-level control is not required, so a campus/hybrid PaaS platform avoids moving data to an external SaaS provider while minimizing ops overhead.`
    );
  } else if (
    saasTotalInr <= paasTotalInr &&
    saasTotalInr <= bestIaasTotalInr &&
    peakRps <= 200
  ) {
    serviceModel = "SaaS";
    triggeredServiceRuleId = "S3";
    reasons.push(
      `Rule S3: With ${workload.users.toLocaleString("en-IN")} users, peak traffic of ${peakRps} req/s (≤ 200), and no OS or campus restrictions, SaaS (₹${ABES_RATE_CARD.saas.monthlyPerUserInr}/user/month) is the cheapest and simplest option.`
    );
  } else if (peakToAvgRatio >= 1.8 || paasTotalInr <= bestIaasTotalInr) {
    serviceModel = "PaaS";
    triggeredServiceRuleId = "S4";
    reasons.push(
      `Rule S4: Without OS-level control, your peak-to-average ratio (${peakToAvgRatio.toFixed(2)}×) and PaaS pricing (${ABES_RATE_CARD.paas.capacityRps} req/s per ₹${ABES_RATE_CARD.paas.hourlyRateInr}/hr instance) favour managed PaaS elasticity over maintaining raw VMs.`
    );
  } else {
    serviceModel = "IaaS";
    triggeredServiceRuleId = "S5";
    reasons.push(
      `Rule S5: Traffic is steady (${peakToAvgRatio.toFixed(2)}× peak/avg) and large enough that right-sized IaaS (${bestVm.label}) beats PaaS and SaaS on monthly cost.`
    );
  }

  // --- Deployment model decision ---
  let deploymentModel: DeploymentModel;
  let triggeredDeploymentRuleId: string;

  const isCollegeErpTemplate: boolean = (workload.template as TemplateId | null) === "college-erp";

  if (workload.dataOnCampus && peakToAvgRatio >= 2.0) {
    deploymentModel = "Hybrid";
    triggeredDeploymentRuleId = "D1";
    reasons.push(
      `Rule D1: Data must stay on campus and traffic spikes ${peakToAvgRatio.toFixed(2)}× above average (≥ 2.0×), so Hybrid Cloud keeps sensitive storage on-campus while bursting peak compute to public cloud.`
    );
  } else if (workload.dataOnCampus) {
    deploymentModel = "Private";
    triggeredDeploymentRuleId = "D2";
    reasons.push(
      `Rule D2: Data must stay on campus with steady demand (${peakToAvgRatio.toFixed(2)}× peak/avg < 2.0×), making a dedicated Private Cloud the cleanest compliance fit.`
    );
  } else if (isCollegeErpTemplate && workload.users <= 1500) {
    deploymentModel = "Community";
    triggeredDeploymentRuleId = "D3";
    reasons.push(
      `Rule D3: The College ERP workload serves ${workload.users.toLocaleString("en-IN")} users (≤ 1,500) with no strict campus lock — a Community Cloud lets partner colleges share governance and cost.`
    );
  } else {
    deploymentModel = "Public";
    triggeredDeploymentRuleId = "D4";
    reasons.push(
      `Rule D4: No on-campus data restriction applies, so Public Cloud delivers full on-demand elasticity with pay-as-you-go pricing (₹${ABES_RATE_CARD.storagePerGbMonthInr}/GB storage, ₹${ABES_RATE_CARD.dataTransferOutPerGbInr}/GB egress).`
    );
  }

  // Add a helpful quantitative cost context reason
  reasons.push(
    `Traffic summary: ${avgRps.toFixed(1)} req/s average, ${peakRps} req/s peak (${peakToAvgRatio.toFixed(2)}× burst), billed over a ${SYSTEM_PARAMETERS.DAYS_PER_MONTH}-day (${SYSTEM_PARAMETERS.HOURS_PER_MONTH}-hour) month.`
  );

  return {
    serviceModel,
    deploymentModel,
    recommendedVmSize: bestVm.vmSize,
    reasons,
    triggeredServiceRuleId,
    triggeredDeploymentRuleId,
    metrics: {
      peakRps,
      avgRps,
      peakToAvgRatio,
      users: workload.users,
    },
  };
}
