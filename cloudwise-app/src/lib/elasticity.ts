import { SYSTEM_PARAMETERS } from "@/config/cloudwise.config";
import type { ElasticityHourResult, ElasticitySummary } from "@/lib/types";

/**
 * Core hackathon formula:
 *   instances needed in an hour = ceil(requests per second / (instance capacity × target utilisation))
 * Never drops below MIN_INSTANCES (1).
 */
export function computeInstancesNeeded(
  rps: number,
  capacityRps: number,
  targetUtilisation = SYSTEM_PARAMETERS.TARGET_UTILISATION,
  minInstances = SYSTEM_PARAMETERS.MIN_INSTANCES
): number {
  const effectivePerInstance = capacityRps * targetUtilisation;
  if (rps <= 0 || effectivePerInstance <= 0) {
    return minInstances;
  }
  return Math.max(minInstances, Math.ceil(rps / effectivePerInstance));
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Simulates 24 hours of elastic scaling against fixed peak provisioning.
 *
 * Scale-up delay rule:
 * - A newly requested instance takes SCALE_UP_DELAY_HOURS (1 hour) to boot and join traffic.
 * - Hour 0 starts warmed to hour 0's baseline demand (at least MIN_INSTANCES).
 * - Whenever needed[h] > active[h], the gap is reported explicitly as an SLA breach hour.
 *   We never hide or ignore a breach.
 * - Scale-down takes effect immediately when demand drops below pending capacity so idle
 *   servers are not left running unnecessarily.
 */
export function simulateElasticity(params: {
  trafficCurve: number[];
  resourceLabel: string;
  capacityRps: number;
  hourlyRateInr: number;
}): ElasticitySummary {
  const { trafficCurve, resourceLabel, capacityRps, hourlyRateInr } = params;
  const {
    TARGET_UTILISATION,
    MIN_INSTANCES,
    SCALE_UP_DELAY_HOURS,
    DAYS_PER_MONTH,
  } = SYSTEM_PARAMETERS;

  const neededByHour = trafficCurve.map((rps) =>
    computeInstancesNeeded(rps, capacityRps, TARGET_UTILISATION, MIN_INSTANCES)
  );

  const peakRps = Math.max(...trafficCurve, 0);
  const avgRps =
    trafficCurve.length > 0
      ? trafficCurve.reduce((sum, v) => sum + v, 0) / trafficCurve.length
      : 0;
  const peakInstances = Math.max(...neededByHour, MIN_INSTANCES);

  // Queue of pending instance counts to model configurable scale-up delay (default 1 hour)
  let running = neededByHour[0] ?? MIN_INSTANCES;
  const pendingTargets: number[] = Array(SCALE_UP_DELAY_HOURS).fill(running);

  const hours: ElasticityHourResult[] = [];
  const slaBreachHours: number[] = [];

  for (let h = 0; h < trafficCurve.length; h++) {
    const rps = trafficCurve[h];
    const needed = neededByHour[h];

    if (h > 0) {
      // Shift out the target that was requested SCALE_UP_DELAY_HOURS ago
      const readyFromDelay = pendingTargets.shift() ?? running;
      // Scale-up obeys the delay; scale-down drops excess immediately
      running = Math.min(readyFromDelay, needed) < readyFromDelay ? needed : readyFromDelay;
      // Safety check: if a delayed scale-up arrived when demand dropped even lower, cap at needed
      if (running > needed) {
        running = needed;
      }
      // Never drop below minimum instances
      running = Math.max(MIN_INSTANCES, running);
    }

    const active = running;
    const effectiveCapacityRps = active * capacityRps * TARGET_UTILISATION;
    const rawCapacityRps = active * capacityRps;
    const utilisationPercent =
      rawCapacityRps > 0 ? Math.min(999, Math.round((rps / rawCapacityRps) * 1000) / 10) : 0;

    // SLA breach occurs whenever active instances are fewer than needed to stay under 70% target
    const isSlaBreach = active < needed;
    const shortfallInstances = Math.max(0, needed - active);
    const isHardOverload = rps > rawCapacityRps;

    if (isSlaBreach) {
      slaBreachHours.push(h);
    }

    hours.push({
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      rps,
      neededInstances: needed,
      activeInstances: active,
      fixedPeakInstances: peakInstances,
      effectiveCapacityRps: roundMoney(effectiveCapacityRps),
      rawCapacityRps: roundMoney(rawCapacityRps),
      utilisationPercent,
      isSlaBreach,
      shortfallInstances,
      isHardOverload,
      dynamicCostInr: roundMoney(active * hourlyRateInr),
      fixedPeakCostInr: roundMoney(peakInstances * hourlyRateInr),
    });

    // Request scaling for the future hour after the configured delay
    pendingTargets.push(needed);
  }

  const totalNeededInstanceHoursPerDay = hours.reduce((s, h) => s + h.neededInstances, 0);
  const totalActiveInstanceHoursPerDay = hours.reduce((s, h) => s + h.activeInstances, 0);
  const totalFixedPeakInstanceHoursPerDay = peakInstances * trafficCurve.length;

  // Over-provisioning waste % = share of fixed peak instance-hours that weren't actually needed
  const overProvisioningWastePercent =
    totalFixedPeakInstanceHoursPerDay > 0
      ? roundMoney(
          ((totalFixedPeakInstanceHoursPerDay - totalNeededInstanceHoursPerDay) /
            totalFixedPeakInstanceHoursPerDay) *
            100
        )
      : 0;

  const fixedPeakMonthlyComputeInr = roundMoney(
    totalFixedPeakInstanceHoursPerDay * DAYS_PER_MONTH * hourlyRateInr
  );
  const dynamicMonthlyComputeInr = roundMoney(
    totalActiveInstanceHoursPerDay * DAYS_PER_MONTH * hourlyRateInr
  );
  const monthlySavingsInr = roundMoney(
    fixedPeakMonthlyComputeInr - dynamicMonthlyComputeInr
  );

  return {
    resourceLabel,
    capacityRps,
    hourlyRateInr,
    targetUtilisation: TARGET_UTILISATION,
    minInstances: MIN_INSTANCES,
    scaleUpDelayHours: SCALE_UP_DELAY_HOURS,
    peakRps,
    avgRps: roundMoney(avgRps),
    peakInstances,
    totalNeededInstanceHoursPerDay,
    totalActiveInstanceHoursPerDay,
    totalFixedPeakInstanceHoursPerDay,
    overProvisioningWastePercent,
    fixedPeakMonthlyComputeInr,
    dynamicMonthlyComputeInr,
    monthlySavingsInr,
    slaBreachCount: slaBreachHours.length,
    slaBreachHours,
    hours,
  };
}
