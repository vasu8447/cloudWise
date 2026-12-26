import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  VM_SIZE_ORDER,
  type VmSizeId,
} from "@/config/cloudwise.config";
import { computeInstancesNeeded, simulateElasticity } from "@/lib/elasticity";
import { recommendArchitecture } from "@/lib/rules";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostBreakdownItem,
  EstimateResult,
  MixedPlanResult,
  VmComparisonRow,
  WorkloadInput,
} from "@/lib/types";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Bonus feature: automatically tests every integer number of reserved instances
 * (0 .. peakInstances) across Small, Medium, and Large VMs and returns the
 * cheapest Reserved base + On-demand peak combination.
 */
function findCheapestMixedPlan(
  vmComparisons: VmComparisonRow[],
  storageInr: number,
  transferInr: number,
  cheapestPureOnDemandInr: number,
  cheapestPureReservedInr: number
): MixedPlanResult {
  const { DAYS_PER_MONTH, HOURS_PER_MONTH, RESERVED_DISCOUNT } = SYSTEM_PARAMETERS;
  const reservedMultiplier = 1 - RESERVED_DISCOUNT; // 0.60

  const candidates: Array<{
    vmSize: VmSizeId;
    vmLabel: string;
    reservedInstances: number;
    maxOnDemandInstances: number;
    peakInstances: number;
    reservedMonthlyComputeInr: number;
    onDemandMonthlyComputeInr: number;
    computeInr: number;
    totalInr: number;
  }> = [];

  for (const row of vmComparisons) {
    const spec = ABES_RATE_CARD.iaasVms[row.vmSize];
    for (let r = 0; r <= row.peakInstances; r++) {
      // Reserved instances are billed for all 720 hours at 40% discount
      const reservedMonthlyComputeInr = round2(
        r * HOURS_PER_MONTH * spec.hourlyRateInr * reservedMultiplier
      );

      // Any hour where active demand exceeds reserved base uses on-demand instances
      let onDemandInstanceHoursPerDay = 0;
      let maxOnDemandInstances = 0;
      for (const h of row.elasticity.hours) {
        const extra = Math.max(0, h.activeInstances - r);
        onDemandInstanceHoursPerDay += extra;
        if (extra > maxOnDemandInstances) {
          maxOnDemandInstances = extra;
        }
      }
      const onDemandMonthlyComputeInr = round2(
        onDemandInstanceHoursPerDay * DAYS_PER_MONTH * spec.hourlyRateInr
      );

      const computeInr = round2(reservedMonthlyComputeInr + onDemandMonthlyComputeInr);
      const totalInr = round2(computeInr + storageInr + transferInr);

      candidates.push({
        vmSize: row.vmSize,
        vmLabel: spec.label,
        reservedInstances: r,
        maxOnDemandInstances,
        peakInstances: row.peakInstances,
        reservedMonthlyComputeInr,
        onDemandMonthlyComputeInr,
        computeInr,
        totalInr,
      });
    }
  }

  candidates.sort((a, b) => a.totalInr - b.totalInr);
  const winner = candidates[0];

  return {
    vmSize: winner.vmSize,
    vmLabel: winner.vmLabel,
    reservedInstances: winner.reservedInstances,
    maxOnDemandInstances: winner.maxOnDemandInstances,
    peakInstances: winner.peakInstances,
    reservedMonthlyComputeInr: winner.reservedMonthlyComputeInr,
    onDemandMonthlyComputeInr: winner.onDemandMonthlyComputeInr,
    computeInr: winner.computeInr,
    storageInr,
    transferInr,
    totalInr: winner.totalInr,
    savingsVsOnDemandInr: round2(cheapestPureOnDemandInr - winner.totalInr),
    savingsVsReservedInr: round2(cheapestPureReservedInr - winner.totalInr),
    topCandidates: candidates.slice(0, 6).map((c) => ({
      vmSize: c.vmSize,
      reservedInstances: c.reservedInstances,
      computeInr: c.computeInr,
      totalInr: c.totalInr,
    })),
  };
}

/**
 * Bonus feature: compares cumulative cash outflow of On-premise (upfront CapEx +
 * monthly power/upkeep + storage + transfer) against the cheapest cloud option
 * across 48 months to find the exact break-even month.
 */
function calculateBreakEven(params: {
  onPremiseServers: number;
  storageInr: number;
  transferInr: number;
  cheapestCloudOptionLabel: string;
  cheapestCloudMonthlyInr: number;
}): BreakEvenAnalysis {
  const {
    onPremiseServers,
    storageInr,
    transferInr,
    cheapestCloudOptionLabel,
    cheapestCloudMonthlyInr,
  } = params;

  const horizonMonths = SYSTEM_PARAMETERS.BREAK_EVEN_HORIZON_MONTHS;
  const onPremiseUpfrontInr = round2(
    onPremiseServers * ABES_RATE_CARD.onPremise.oneTimeHardwareInr
  );
  const onPremiseMonthlyRecurringInr = round2(
    onPremiseServers * ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr +
      storageInr +
      transferInr
  );

  let breakEvenMonth: number | null = null;
  const points: BreakEvenPoint[] = [];

  for (let month = 0; month <= horizonMonths; month++) {
    const onPremiseCumulativeInr = round2(
      onPremiseUpfrontInr + month * onPremiseMonthlyRecurringInr
    );
    const cloudCumulativeInr = round2(month * cheapestCloudMonthlyInr);

    if (
      breakEvenMonth === null &&
      month > 0 &&
      onPremiseCumulativeInr <= cloudCumulativeInr
    ) {
      breakEvenMonth = month;
    }

    points.push({
      month,
      onPremiseCumulativeInr,
      cloudCumulativeInr,
    });
  }

  return {
    onPremiseServers,
    onPremiseUpfrontInr,
    onPremiseMonthlyRecurringInr,
    cheapestCloudOptionLabel,
    cheapestCloudMonthlyInr,
    breakEvenMonth,
    horizonMonths,
    points,
  };
}

/**
 * Main estimator called by both the UI (preview) and POST /api/estimate.
 * Computes all monthly cost options using the exact ABES Cloud rate card and
 * a 30-day (720-hour) billing month.
 */
export function estimateWorkload(workload: WorkloadInput): EstimateResult {
  const {
    TARGET_UTILISATION,
    MIN_INSTANCES,
    SCALE_UP_DELAY_HOURS,
    HOURS_PER_MONTH,
    DAYS_PER_MONTH,
    RESERVED_DISCOUNT,
  } = SYSTEM_PARAMETERS;

  // Shared monthly storage and data transfer out charges
  const storageInr = round2(
    workload.storageGb * ABES_RATE_CARD.storagePerGbMonthInr
  );
  const transferInr = round2(
    workload.dataOutGb * ABES_RATE_CARD.dataTransferOutPerGbInr
  );

  // Evaluate all 3 IaaS VM sizes (Small, Medium, Large)
  const vmComparisons: VmComparisonRow[] = VM_SIZE_ORDER.map((vmSize) => {
    const spec = ABES_RATE_CARD.iaasVms[vmSize];
    const elasticity = simulateElasticity({
      trafficCurve: workload.trafficCurve,
      resourceLabel: spec.label,
      capacityRps: spec.capacityRps,
      hourlyRateInr: spec.hourlyRateInr,
    });

    const reservedComputeInr = round2(
      elasticity.peakInstances *
        HOURS_PER_MONTH *
        spec.hourlyRateInr *
        (1 - RESERVED_DISCOUNT)
    );

    return {
      vmSize,
      label: spec.label,
      capacityRps: spec.capacityRps,
      hourlyRateInr: spec.hourlyRateInr,
      peakInstances: elasticity.peakInstances,
      onDemandDynamicComputeInr: elasticity.dynamicMonthlyComputeInr,
      onDemandFixedPeakComputeInr: elasticity.fixedPeakMonthlyComputeInr,
      reservedComputeInr,
      onDemandDynamicTotalInr: round2(
        elasticity.dynamicMonthlyComputeInr + storageInr + transferInr
      ),
      reservedTotalInr: round2(reservedComputeInr + storageInr + transferInr),
      elasticity,
    };
  });

  // Pick the cheapest IaaS VM size for On-demand and Reserved headline rows
  const bestOnDemandVm = vmComparisons.reduce((best, curr) =>
    curr.onDemandDynamicTotalInr < best.onDemandDynamicTotalInr ? curr : best
  );
  const bestReservedVm = vmComparisons.reduce((best, curr) =>
    curr.reservedTotalInr < best.reservedTotalInr ? curr : best
  );

  // PaaS simulation (scales one instance at a time, 150 req/s, ₹6/hr)
  const paasElasticity = simulateElasticity({
    trafficCurve: workload.trafficCurve,
    resourceLabel: ABES_RATE_CARD.paas.label,
    capacityRps: ABES_RATE_CARD.paas.capacityRps,
    hourlyRateInr: ABES_RATE_CARD.paas.hourlyRateInr,
  });
  const paasComputeInr = paasElasticity.dynamicMonthlyComputeInr;
  const paasTotalInr = round2(paasComputeInr + storageInr + transferInr);

  // SaaS monthly subscription (₹150/user/month)
  const saasComputeInr = round2(
    workload.users * ABES_RATE_CARD.saas.monthlyPerUserInr
  );
  const saasTotalInr = round2(saasComputeInr + storageInr + transferInr);

  // On-premise server (= VM Large: 400 req/s, ₹2,40,000/36 + ₹3,000/month)
  const peakRps = Math.max(...workload.trafficCurve, 0);
  const onPremiseServers = computeInstancesNeeded(
    peakRps,
    ABES_RATE_CARD.onPremise.capacityRps,
    TARGET_UTILISATION,
    MIN_INSTANCES
  );
  const monthlyPerServer =
    ABES_RATE_CARD.onPremise.oneTimeHardwareInr /
      ABES_RATE_CARD.onPremise.amortisationMonths +
    ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr;
  const onPremiseComputeInr = round2(onPremiseServers * monthlyPerServer);
  const onPremiseTotalInr = round2(onPremiseComputeInr + storageInr + transferInr);

  // Bonus: Mixed Plan Optimizer (Reserved base + On-demand peaks)
  const mixedPlan = findCheapestMixedPlan(
    vmComparisons,
    storageInr,
    transferInr,
    bestOnDemandVm.onDemandDynamicTotalInr,
    bestReservedVm.reservedTotalInr
  );

  // Build unified comparison list (every row has compute + storage + transfer = total)
  const costs: CostBreakdownItem[] = [
    {
      id: "iaas-ondemand",
      label: "On-Demand IaaS",
      detail: `${bestOnDemandVm.label} (elastic scaling)`,
      vmSize: bestOnDemandVm.vmSize,
      instancesSummary: `1–${bestOnDemandVm.peakInstances} VMs`,
      computeInr: bestOnDemandVm.onDemandDynamicComputeInr,
      storageInr,
      transferInr,
      totalInr: bestOnDemandVm.onDemandDynamicTotalInr,
    },
    {
      id: "iaas-reserved",
      label: "Reserved IaaS",
      detail: `${bestReservedVm.label} (40% off × 720h)`,
      vmSize: bestReservedVm.vmSize,
      instancesSummary: `${bestReservedVm.peakInstances} reserved`,
      computeInr: bestReservedVm.reservedComputeInr,
      storageInr,
      transferInr,
      totalInr: bestReservedVm.reservedTotalInr,
    },
    {
      id: "iaas-mixed",
      label: "Mixed Plan (Bonus)",
      detail: `${mixedPlan.vmLabel} (best R+OD split)`,
      vmSize: mixedPlan.vmSize,
      instancesSummary: `${mixedPlan.reservedInstances}R + up to ${mixedPlan.maxOnDemandInstances}OD`,
      computeInr: mixedPlan.computeInr,
      storageInr,
      transferInr,
      totalInr: mixedPlan.totalInr,
    },
    {
      id: "paas",
      label: "PaaS",
      detail: "Managed app instances (150 req/s)",
      instancesSummary: `1–${paasElasticity.peakInstances} instances`,
      computeInr: paasComputeInr,
      storageInr,
      transferInr,
      totalInr: paasTotalInr,
    },
    {
      id: "saas",
      label: "SaaS",
      detail: `₹${ABES_RATE_CARD.saas.monthlyPerUserInr}/user/month (${workload.users.toLocaleString("en-IN")} users)`,
      instancesSummary: "Unlimited capacity",
      computeInr: saasComputeInr,
      storageInr,
      transferInr,
      totalInr: saasTotalInr,
    },
    {
      id: "on-premise",
      label: "On-Premise",
      detail: "₹2,40,000/36 + ₹3,000/mo per server",
      instancesSummary: `${onPremiseServers} server${onPremiseServers === 1 ? "" : "s"}`,
      computeInr: onPremiseComputeInr,
      storageInr,
      transferInr,
      totalInr: onPremiseTotalInr,
    },
  ];

  // Identify cheapest overall and cheapest cloud option
  const cheapestOverall = costs.reduce((best, curr) =>
    curr.totalInr < best.totalInr ? curr : best
  );
  const cloudOnly = costs.filter((c) => c.id !== "on-premise");
  const cheapestCloud = cloudOnly.reduce((best, curr) =>
    curr.totalInr < best.totalInr ? curr : best
  );

  for (const item of costs) {
    item.isCheapest = item.id === cheapestOverall.id;
  }

  // Bonus: 48-month break-even analysis (On-premise vs cheapest cloud option)
  const breakEven = calculateBreakEven({
    onPremiseServers,
    storageInr,
    transferInr,
    cheapestCloudOptionLabel: cheapestCloud.label,
    cheapestCloudMonthlyInr: cheapestCloud.totalInr,
  });

  // Deterministic service + deployment recommendation
  const recommendation = recommendArchitecture({
    workload,
    vmComparisons,
    bestIaasTotalInr: bestOnDemandVm.onDemandDynamicTotalInr,
    paasTotalInr,
    saasTotalInr,
  });

  return {
    workload,
    parameters: {
      targetUtilisation: TARGET_UTILISATION,
      minInstances: MIN_INSTANCES,
      scaleUpDelayHours: SCALE_UP_DELAY_HOURS,
      hoursPerMonth: HOURS_PER_MONTH,
      daysPerMonth: DAYS_PER_MONTH,
      reservedDiscount: RESERVED_DISCOUNT,
    },
    sharedCosts: {
      storageInr,
      transferInr,
    },
    bestIaasVmSize: bestOnDemandVm.vmSize,
    vmComparisons,
    costs,
    cheapestOptionId: cheapestOverall.id,
    cheapestCloudOptionId: cheapestCloud.id,
    iaasElasticity: bestOnDemandVm.elasticity,
    paasElasticity,
    mixedPlan,
    breakEven,
    recommendation,
    calculatedAt: new Date().toISOString(),
  };
}
