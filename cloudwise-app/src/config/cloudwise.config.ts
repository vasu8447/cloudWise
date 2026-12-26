/**
 * CloudWise — Single Source of Truth Configuration
 * ------------------------------------------------
 * All hackathon system parameters and the fictional ABES Cloud rate card live
 * in this one file so evaluators (and viva live-changes!) can inspect or update
 * any parameter in seconds.
 */

export const SYSTEM_PARAMETERS = {
  /** Target utilisation per instance (70%) */
  TARGET_UTILISATION: 0.7,
  /** Minimum active instances at every hour of the day */
  MIN_INSTANCES: 1,
  /** Scale-up delay in hours: a newly requested instance serves traffic from the next hour */
  SCALE_UP_DELAY_HOURS: 1,
  /** Number of hours simulated in a day */
  HOURS_PER_DAY: 24,
  /** Billing month length used for all monthly cost calculations */
  DAYS_PER_MONTH: 30,
  /** Total hours in a 30-day billing month (30 × 24 = 720) */
  HOURS_PER_MONTH: 720,
  /** Discount applied to Reserved IaaS instances (40% off, billed for all 720 hours) */
  RESERVED_DISCOUNT: 0.4,
  /** Amortisation period for one-time on-premise hardware cost */
  ON_PREMISE_AMORTISATION_MONTHS: 36,
  /** Number of months plotted in the on-premise vs cloud break-even chart */
  BREAK_EVEN_HORIZON_MONTHS: 48,
} as const;

export const VALIDATION_LIMITS = {
  MIN_USERS: 0,
  MAX_USERS: 1_000_000,
  MIN_RPS: 0,
  MAX_RPS: 100_000,
  MIN_STORAGE_GB: 0,
  MAX_STORAGE_GB: 1_000_000,
  MIN_DATA_OUT_GB: 0,
  MAX_DATA_OUT_GB: 1_000_000,
  MAX_SCENARIO_NAME_LENGTH: 80,
} as const;

export type VmSizeId = "small" | "medium" | "large";

export interface VmSpec {
  id: VmSizeId;
  label: string;
  vcpu: number;
  ramGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

/**
 * ABES Cloud Fictional Rate Card (all prices in INR ₹)
 * Nothing is actually charged; all figures are simulated for Cloud Hackathon 2026.
 */
export const ABES_RATE_CARD = {
  iaasVms: {
    small: {
      id: "small",
      label: "IaaS VM Small",
      vcpu: 2,
      ramGb: 4,
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium",
      vcpu: 4,
      ramGb: 8,
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      id: "large",
      label: "IaaS VM Large",
      vcpu: 8,
      ramGb: 16,
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  } satisfies Record<VmSizeId, VmSpec>,

  paas: {
    label: "PaaS App Instance",
    hourlyRateInr: 6,
    capacityRps: 150,
  },

  saas: {
    label: "SaaS Subscription",
    monthlyPerUserInr: 150,
  },

  onPremise: {
    label: "On-Premise Server (= VM Large)",
    oneTimeHardwareInr: 240_000,
    amortisationMonths: SYSTEM_PARAMETERS.ON_PREMISE_AMORTISATION_MONTHS,
    monthlyPowerAndUpkeepInr: 3_000,
    capacityRps: 400,
  },

  storagePerGbMonthInr: 2,
  dataTransferOutPerGbInr: 5,
} as const;

export const VM_SIZE_ORDER: VmSizeId[] = ["small", "medium", "large"];

export type TemplateId = "college-erp" | "food-delivery";

export interface WorkloadTemplate {
  id: TemplateId;
  name: string;
  tagline: string;
  users: number;
  storageGb: number;
  dataOutGb: number;
  osControlRequired: boolean;
  dataOnCampus: boolean;
  /** 24 hourly values representing requests per second (00:00 to 23:00) */
  trafficCurve: number[];
}

/**
 * Built-in workload templates to let students test realistic campus/startup patterns quickly.
 */
export const WORKLOAD_TEMPLATES: Record<TemplateId, WorkloadTemplate> = {
  "college-erp": {
    id: "college-erp",
    name: "College ERP",
    tagline: "Morning attendance & afternoon exam portal spikes; sensitive student records on campus",
    users: 800,
    storageGb: 500,
    dataOutGb: 250,
    osControlRequired: false,
    dataOnCampus: true,
    // 00:00 .. 23:00 requests per second
    trafficCurve: [
      15, 10, 8, 8, 12, 25,
      60, 120, 260, 340, 320, 280,
      210, 250, 310, 290, 200, 130,
      90, 75, 60, 45, 30, 20,
    ],
  },
  "food-delivery": {
    id: "food-delivery",
    name: "Food Delivery",
    tagline: "Sharp lunch and dinner order peaks with quiet overnight traffic",
    users: 2500,
    storageGb: 300,
    dataOutGb: 1200,
    osControlRequired: false,
    dataOnCampus: false,
    // 00:00 .. 23:00 requests per second
    trafficCurve: [
      45, 25, 15, 10, 10, 15,
      35, 70, 110, 130, 180, 360,
      540, 490, 240, 160, 190, 260,
      480, 680, 620, 390, 180, 85,
    ],
  },
};

export const HACKATHON_INFO = {
  projectName: "CloudWise",
  subtitle: "Cloud Service Model & Cost Advisor",
  problemNumber: 2,
  courseCode: "25VA302",
  defaultRollNo: "2300320100000",
} as const;
