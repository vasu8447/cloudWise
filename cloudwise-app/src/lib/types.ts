import type { TemplateId, VmSizeId } from "@/config/cloudwise.config";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

/** Raw workload input submitted by the user or POST /api/estimate */
export interface WorkloadInput {
  users: number;
  /** Exactly 24 hourly request-per-second values (index 0 = 00:00, index 23 = 23:00) */
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  osControlRequired: boolean;
  dataOnCampus: boolean;
  template?: TemplateId | null;
}

/** One hour of the 24-hour elasticity simulation */
export interface ElasticityHourResult {
  hour: number;
  label: string;
  rps: number;
  /** ceil(rps / (capacity × 0.70)), clamped to MIN_INSTANCES */
  neededInstances: number;
  /** Instances actually running during this hour after applying 1-hour scale-up delay */
  activeInstances: number;
  /** Instances provisioned under fixed peak provisioning */
  fixedPeakInstances: number;
  /** Effective capacity of active instances at 70% target utilisation */
  effectiveCapacityRps: number;
  /** Raw 100% capacity of active instances */
  rawCapacityRps: number;
  /** Utilisation % of active instances relative to raw capacity */
  utilisationPercent: number;
  /** True whenever activeInstances < neededInstances (SLA breach due to scale-up delay) */
  isSlaBreach: boolean;
  /** Extra instances missing during this breach hour (0 if no breach) */
  shortfallInstances: number;
  /** True when rps exceeds even 100% raw capacity of active instances */
  isHardOverload: boolean;
  /** Hourly compute cost under dynamic scaling (₹) */
  dynamicCostInr: number;
  /** Hourly compute cost under fixed peak provisioning (₹) */
  fixedPeakCostInr: number;
}

/** Full summary of a 24-hour elasticity simulation for one instance type */
export interface ElasticitySummary {
  resourceLabel: string;
  capacityRps: number;
  hourlyRateInr: number;
  targetUtilisation: number;
  minInstances: number;
  scaleUpDelayHours: number;
  peakRps: number;
  avgRps: number;
  peakInstances: number;
  totalNeededInstanceHoursPerDay: number;
  totalActiveInstanceHoursPerDay: number;
  totalFixedPeakInstanceHoursPerDay: number;
  /** (fixedPeakHours - neededHours) / fixedPeakHours × 100 */
  overProvisioningWastePercent: number;
  /** Monthly fixed peak compute cost (₹) */
  fixedPeakMonthlyComputeInr: number;
  /** Monthly dynamic elastic compute cost (₹) */
  dynamicMonthlyComputeInr: number;
  /** Money saved each month by scaling vs fixed peak (₹) */
  monthlySavingsInr: number;
  /** Number of hours in the 24-hour cycle with an SLA breach */
  slaBreachCount: number;
  /** Exact hour indices (0..23) where an SLA breach happened */
  slaBreachHours: number[];
  hours: ElasticityHourResult[];
}

export interface CostBreakdownItem {
  id:
    | "iaas-ondemand"
    | "iaas-reserved"
    | "iaas-mixed"
    | "paas"
    | "saas"
    | "on-premise";
  label: string;
  detail: string;
  vmSize?: VmSizeId;
  instancesSummary: string;
  computeInr: number;
  storageInr: number;
  transferInr: number;
  totalInr: number;
  /** Highlighted when this is the lowest monthly total among all options */
  isCheapest?: boolean;
}

export interface VmComparisonRow {
  vmSize: VmSizeId;
  label: string;
  capacityRps: number;
  hourlyRateInr: number;
  peakInstances: number;
  onDemandDynamicComputeInr: number;
  onDemandFixedPeakComputeInr: number;
  reservedComputeInr: number;
  onDemandDynamicTotalInr: number;
  reservedTotalInr: number;
  elasticity: ElasticitySummary;
}

export interface MixedPlanResult {
  vmSize: VmSizeId;
  vmLabel: string;
  reservedInstances: number;
  maxOnDemandInstances: number;
  peakInstances: number;
  reservedMonthlyComputeInr: number;
  onDemandMonthlyComputeInr: number;
  computeInr: number;
  storageInr: number;
  transferInr: number;
  totalInr: number;
  savingsVsOnDemandInr: number;
  savingsVsReservedInr: number;
  /** Full table of tested (vmSize, reservedCount) plans for transparency */
  topCandidates: Array<{
    vmSize: VmSizeId;
    reservedInstances: number;
    computeInr: number;
    totalInr: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeInr: number;
  cloudCumulativeInr: number;
}

export interface BreakEvenAnalysis {
  onPremiseServers: number;
  onPremiseUpfrontInr: number;
  onPremiseMonthlyRecurringInr: number;
  cheapestCloudOptionLabel: string;
  cheapestCloudMonthlyInr: number;
  /** First month where cumulative on-premise cost <= cumulative cloud cost (null if never within horizon) */
  breakEvenMonth: number | null;
  horizonMonths: number;
  points: BreakEvenPoint[];
}

export interface RecommendationRule {
  id: string;
  category: "service" | "deployment";
  title: string;
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  explanation: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  recommendedVmSize: VmSizeId;
  reasons: string[];
  triggeredServiceRuleId: string;
  triggeredDeploymentRuleId: string;
  metrics: {
    peakRps: number;
    avgRps: number;
    peakToAvgRatio: number;
    users: number;
  };
}

/** Complete output returned by POST /api/estimate and rendered on Dashboard */
export interface EstimateResult {
  workload: WorkloadInput;
  parameters: {
    targetUtilisation: number;
    minInstances: number;
    scaleUpDelayHours: number;
    hoursPerMonth: number;
    daysPerMonth: number;
    reservedDiscount: number;
  };
  sharedCosts: {
    storageInr: number;
    transferInr: number;
  };
  bestIaasVmSize: VmSizeId;
  vmComparisons: VmComparisonRow[];
  costs: CostBreakdownItem[];
  cheapestOptionId: CostBreakdownItem["id"];
  cheapestCloudOptionId: CostBreakdownItem["id"];
  /** Elasticity simulation for the recommended/best IaaS VM size */
  iaasElasticity: ElasticitySummary;
  /** Elasticity simulation for PaaS app instances (150 req/s, ₹6/hr) */
  paasElasticity: ElasticitySummary;
  /** Bonus: cheapest Reserved + On-demand mixed plan */
  mixedPlan: MixedPlanResult;
  /** Bonus: 48-month break-even comparison of On-premise vs cheapest cloud option */
  breakEven: BreakEvenAnalysis;
  recommendation: RecommendationResult;
  calculatedAt: string;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  template: string | null;
  workload: WorkloadInput;
  estimate: EstimateResult;
  createdAt: string;
}
