import assert from "node:assert/strict";
import { computeInstancesNeeded, simulateElasticity } from "@/lib/elasticity";
import { estimateWorkload } from "@/lib/calculator";
import { isValidUuid, validateScenarioName, validateWorkloadInput } from "@/lib/validation";
import { WORKLOAD_TEMPLATES } from "@/config/cloudwise.config";
import type { WorkloadInput } from "@/lib/types";

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

// 1. Instance sizing formula: max(1, ceil(rps / (capacity * 0.70)))
test("computeInstancesNeeded handles 0, exact boundary, and +1 req/s", () => {
  assert.equal(computeInstancesNeeded(0, 100), 1); // minimum 1
  assert.equal(computeInstancesNeeded(50, 100), 1); // 50 / 70 = 0.71 -> 1
  assert.equal(computeInstancesNeeded(70, 100), 1); // 70 / 70 = 1.0 -> 1
  assert.equal(computeInstancesNeeded(71, 100), 2); // 71 / 70 = 1.01 -> 2
  assert.equal(computeInstancesNeeded(280, 400), 1); // 280 / 280 = 1.0 -> 1
  assert.equal(computeInstancesNeeded(281, 400), 2); // 281 / 280 = 1.003 -> 2
});

// 2. Exact flat-traffic monthly cost checks against ABES Cloud rate card
test("Exact ABES Cloud rate card math for flat 140 req/s workload", () => {
  // Small VM (100 req/s * 0.7 = 70 effective): 140/70 = 2 VMs every hour
  // On-demand Small compute = 2 * 720 * 4 = ₹5,760
  // Reserved Small compute = 2 * 720 * 4 * 0.6 = ₹3,456
  // Medium VM (200 * 0.7 = 140 effective): 140/140 = 1 VM every hour
  // On-demand Medium compute = 1 * 720 * 8 = ₹5,760
  // PaaS (150 * 0.7 = 105 effective): ceil(140/105) = 2 instances -> 2 * 720 * 6 = ₹8,640
  // SaaS: 100 users * ₹150 = ₹15,000
  // On-prem: 1 server (400 * 0.7 = 280 >= 140) -> 240000/36 + 3000 = ₹9,666.67
  // Storage: 100 GB * ₹2 = ₹200
  // Transfer: 50 GB * ₹5 = ₹250
  const workload: WorkloadInput = {
    users: 100,
    trafficCurve: Array(24).fill(140),
    storageGb: 100,
    dataOutGb: 50,
    osControlRequired: false,
    dataOnCampus: false,
    template: null,
  };

  const res = estimateWorkload(workload);
  assert.equal(res.sharedCosts.storageInr, 200);
  assert.equal(res.sharedCosts.transferInr, 250);

  const smallVm = res.vmComparisons.find((v) => v.vmSize === "small")!;
  assert.equal(smallVm.peakInstances, 2);
  assert.equal(smallVm.onDemandDynamicComputeInr, 5760);
  assert.equal(smallVm.reservedComputeInr, 3456);

  const paas = res.costs.find((c) => c.id === "paas")!;
  assert.equal(paas.computeInr, 8640);
  assert.equal(paas.totalInr, 8640 + 200 + 250);

  const saas = res.costs.find((c) => c.id === "saas")!;
  assert.equal(saas.computeInr, 15000);
  assert.equal(saas.totalInr, 15000 + 200 + 250);

  const onPrem = res.costs.find((c) => c.id === "on-premise")!;
  assert.equal(onPrem.computeInr, 9666.67);
  assert.equal(onPrem.totalInr, 9666.67 + 200 + 250);

  // Zero waste and zero SLA breaches for completely flat traffic
  assert.equal(res.iaasElasticity.overProvisioningWastePercent, 0);
  assert.equal(res.iaasElasticity.slaBreachCount, 0);
  assert.equal(res.iaasElasticity.monthlySavingsInr, 0);
});

// 3. Elasticity 1-hour scale-up delay and SLA breach reporting
test("Elasticity simulator reports every SLA breach caused by 1-hour delay", () => {
  // Small VM effective = 70 req/s.
  // Hours 0..1: 50 rps -> need 1
  // Hours 2..3: 200 rps -> need 3 (hour 2 breaches because active=1; hour 3 active=3 OK)
  // Hours 4..23: 50 rps -> need 1
  const curve = Array(24).fill(50);
  curve[2] = 200;
  curve[3] = 200;

  const sim = simulateElasticity({
    trafficCurve: curve,
    resourceLabel: "IaaS VM Small",
    capacityRps: 100,
    hourlyRateInr: 4,
  });

  assert.equal(sim.peakInstances, 3);
  assert.equal(sim.slaBreachCount, 1);
  assert.deepEqual(sim.slaBreachHours, [2]);
  assert.equal(sim.hours[2].activeInstances, 1);
  assert.equal(sim.hours[2].neededInstances, 3);
  assert.equal(sim.hours[2].shortfallInstances, 2);
  assert.equal(sim.hours[2].isHardOverload, true); // 200 > 100 raw capacity
  assert.equal(sim.hours[3].activeInstances, 3);
  assert.equal(sim.hours[3].isSlaBreach, false);
  assert.ok(sim.overProvisioningWastePercent > 50);
  assert.ok(sim.monthlySavingsInr > 0);
});

// 4. Zero users & zero traffic edge case
test("Handles zero users, zero storage, zero egress, and zero traffic cleanly", () => {
  const res = estimateWorkload({
    users: 0,
    trafficCurve: Array(24).fill(0),
    storageGb: 0,
    dataOutGb: 0,
    osControlRequired: false,
    dataOnCampus: false,
    template: null,
  });

  assert.equal(res.iaasElasticity.peakInstances, 1); // minimum 1 instance
  assert.equal(res.iaasElasticity.slaBreachCount, 0);
  const saas = res.costs.find((c) => c.id === "saas")!;
  assert.equal(saas.totalInr, 0);
  assert.equal(res.recommendation.serviceModel, "SaaS");
});

// 5. Maximum traffic edge case
test("Handles maximum realistic traffic curve without NaN or Infinity", () => {
  const res = estimateWorkload({
    users: 1_000_000,
    trafficCurve: Array(24).fill(100_000),
    storageGb: 500_000,
    dataOutGb: 500_000,
    osControlRequired: true,
    dataOnCampus: false,
    template: null,
  });

  assert.ok(Number.isFinite(res.costs[0].totalInr));
  assert.equal(res.recommendation.serviceModel, "IaaS"); // Rule S1
  assert.equal(res.recommendation.deploymentModel, "Public"); // Rule D4
});

// 6. Mixed plan bonus never costs more than pure on-demand or pure reserved
test("Mixed plan optimizer finds plan <= pure on-demand and <= pure reserved", () => {
  for (const key of ["college-erp", "food-delivery"] as const) {
    const t = WORKLOAD_TEMPLATES[key];
    const res = estimateWorkload({
      users: t.users,
      storageGb: t.storageGb,
      dataOutGb: t.dataOutGb,
      osControlRequired: t.osControlRequired,
      dataOnCampus: t.dataOnCampus,
      trafficCurve: [...t.trafficCurve],
      template: key,
    });

    const od = res.costs.find((c) => c.id === "iaas-ondemand")!.totalInr;
    const rsv = res.costs.find((c) => c.id === "iaas-reserved")!.totalInr;
    assert.ok(res.mixedPlan.totalInr <= od + 0.01);
    assert.ok(res.mixedPlan.totalInr <= rsv + 0.01);
    assert.equal(res.breakEven.points.length, 49); // months 0..48
  }
});

// 7. Recommendation engine rules
test("Recommendation rules match College ERP (Hybrid + PaaS) and Food Delivery (Public)", () => {
  const erp = WORKLOAD_TEMPLATES["college-erp"];
  const erpRes = estimateWorkload({ ...erp, trafficCurve: [...erp.trafficCurve], template: "college-erp" });
  assert.equal(erpRes.recommendation.serviceModel, "PaaS");
  assert.equal(erpRes.recommendation.triggeredServiceRuleId, "S2");
  assert.equal(erpRes.recommendation.deploymentModel, "Hybrid");
  assert.equal(erpRes.recommendation.triggeredDeploymentRuleId, "D1");

  // College ERP without campus residency -> Community Cloud (Rule D3)
  const erpComm = estimateWorkload({
    ...erp,
    dataOnCampus: false,
    trafficCurve: [...erp.trafficCurve],
    template: "college-erp",
  });
  assert.equal(erpComm.recommendation.deploymentModel, "Community");
  assert.equal(erpComm.recommendation.triggeredDeploymentRuleId, "D3");
});

// 8. Validation rejections
test("Validation rejects invalid inputs with readable messages", () => {
  assert.equal(validateWorkloadInput(null).ok, false);
  assert.equal(
    validateWorkloadInput({
      users: -5,
      trafficCurve: [10, 20], // wrong length
      storageGb: -1,
      dataOutGb: "abc",
      osControlRequired: "yes",
      dataOnCampus: false,
    }).ok,
    false
  );
  assert.equal(validateScenarioName("a").ok, false);
  assert.equal(validateScenarioName("Valid Name").ok, true);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid("550e8400-e29b-41d4-a716-446655440000"), true);
});

console.log(`\nTotal passed: ${passed}`);
