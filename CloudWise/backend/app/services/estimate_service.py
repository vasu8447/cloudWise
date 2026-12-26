"""Core CloudWise calculation engine matching Cloud Hackathon 2026 Problem 2.

Every parameter and price comes from the single config file loaded via system_params.py:
  - Target utilisation: 70% (0.70)
  - Minimum instances: 1 at every hour
  - Scale-up delay: 1 hour (new instance serves traffic only from the next hour)
  - Month: 30 days (720 hours)
  - Exact ABES Cloud INR rate card
"""

from __future__ import annotations

import math
from typing import Dict, List, Optional, Tuple

from app.models.schemas import (
    BreakEvenPoint,
    BreakEvenSummary,
    DecisionRule,
    DeploymentModelEnum,
    DeploymentModelInfo,
    ElasticityHourPoint,
    ElasticitySimulation,
    EstimateResponse,
    MixedPlanDetail,
    OptionCostBreakdown,
    RecommendationResult,
    ServiceModelEnum,
    WorkloadInput,
)
from app.system_params import get_config


def get_decision_rules() -> List[DecisionRule]:
    """Return every recommendation rule — shown on the 'How we decide' page."""
    return [
        DecisionRule(
            id="S1",
            category="service_model",
            priority=1,
            condition="OS-level control needed = Yes",
            outcome="IaaS",
            explanation="Custom OS configuration, kernel tuning, or legacy binaries require root VM access provided by Infrastructure as a Service.",
        ),
        DecisionRule(
            id="S2",
            category="service_model",
            priority=2,
            condition="Peak traffic ≤ 100 req/s AND users ≤ 500 AND SaaS total < PaaS total",
            outcome="SaaS",
            explanation="For small teams with modest traffic and lower subscription cost than managed hosting, turnkey SaaS removes all operations overhead.",
        ),
        DecisionRule(
            id="S3",
            category="service_model",
            priority=3,
            condition="Peak traffic ≥ 250 req/s AND best IaaS/Mixed plan < 90% of PaaS cost",
            outcome="IaaS",
            explanation="At high or sustained traffic levels, right-sized IaaS VMs (with 40% reserved discount on base load) beat PaaS by more than 10%.",
        ),
        DecisionRule(
            id="S4",
            category="service_model",
            priority=4,
            condition="All other workloads (default balanced startup profile)",
            outcome="PaaS",
            explanation="PaaS scales one container at a time (150 req/s at ₹6/hr) with zero OS patching — ideal for startups and rapid campus launches.",
        ),
        DecisionRule(
            id="D1",
            category="deployment_model",
            priority=1,
            condition="Data must stay on campus = Yes AND peak-to-average ratio ≥ 2.2×",
            outcome="Hybrid",
            explanation="Keep sensitive campus/user data on private campus servers while bursting sudden peak traffic to ABES Public Cloud.",
        ),
        DecisionRule(
            id="D2",
            category="deployment_model",
            priority=2,
            condition="Data must stay on campus = Yes AND steady traffic (ratio < 2.2×)",
            outcome="Private",
            explanation="Predictable traffic with strict campus data residency fits a dedicated private/on-premise cloud environment.",
        ),
        DecisionRule(
            id="D3",
            category="deployment_model",
            priority=3,
            condition="Shared academic/industry consortium = Yes",
            outcome="Community",
            explanation="Shared governed infrastructure lets partner institutions split compliance and security overhead.",
        ),
        DecisionRule(
            id="D4",
            category="deployment_model",
            priority=4,
            condition="No campus residency or consortium constraint (default)",
            outcome="Public",
            explanation="Pay-as-you-go Public Cloud delivers maximum elasticity and zero upfront hardware CapEx for startups.",
        ),
    ]


def get_deployment_models_info() -> List[DeploymentModelInfo]:
    return [
        DeploymentModelInfo(
            model=DeploymentModelEnum.PUBLIC,
            title="Public Cloud",
            tagline="Pay-as-you-go, zero upfront CapEx, instant elasticity",
            description="Multi-tenant infrastructure operated by ABES Cloud. Best for startups, hackathons, and bursty consumer apps with no campus-only data restriction.",
            ownership="Cloud Provider (ABES Cloud)",
            security_score=76,
            scalability_score=98,
            cost_efficiency_score=94,
            control_score=58,
            pros=[
                "Zero hardware investment; billed purely on usage",
                "Instant elastic scaling for sudden peaks",
                "Fastest launch time for startups & MVPs",
            ],
            cons=[
                "Data leaves campus premises (shared multi-tenant fabric)",
                "Less physical hardware control than private servers",
            ],
            best_use_cases=["Food delivery apps", "Startup MVPs", "Public APIs & web portals"],
        ),
        DeploymentModelInfo(
            model=DeploymentModelEnum.PRIVATE,
            title="Private Cloud",
            tagline="Single-tenant isolation and full campus data residency",
            description="Dedicated servers (on-campus or isolated ABES zone) reserved strictly for one organization. Highest control and residency assurance.",
            ownership="Single Organization / Campus",
            security_score=97,
            scalability_score=62,
            cost_efficiency_score=55,
            control_score=96,
            pros=[
                "Strict campus data residency and zero noisy neighbors",
                "Full OS, network, and physical security control",
                "Predictable fixed cost over 36-month hardware life",
            ],
            cons=[
                "High upfront ₹2,40,000 per server CapEx",
                "Slow scaling when traffic spikes suddenly",
            ],
            best_use_cases=["Steady internal ERP", "Exam records & banking", "Research IP"],
        ),
        DeploymentModelInfo(
            model=DeploymentModelEnum.HYBRID,
            title="Hybrid Cloud",
            tagline="Sensitive data stays private, peak traffic bursts to cloud",
            description="Combines private campus infrastructure for sensitive databases with ABES Public Cloud for elastic front-end and surge capacity.",
            ownership="Shared (On-Campus + ABES Cloud)",
            security_score=91,
            scalability_score=89,
            cost_efficiency_score=79,
            control_score=85,
            pros=[
                "Meets campus residency rules while absorbing sudden peaks",
                "Avoids over-buying on-premise servers for rare surges",
                "Smooth step-by-step cloud migration path",
            ],
            cons=[
                "Requires VPN/link security and cross-environment monitoring",
                "Higher architectural complexity than pure public cloud",
            ],
            best_use_cases=["College ERP during exams", "Hospital portals", "Banks with web spikes"],
        ),
        DeploymentModelInfo(
            model=DeploymentModelEnum.COMMUNITY,
            title="Community Cloud",
            tagline="Shared cloud governed by peer institutions",
            description="Infrastructure shared across universities, hospitals, or government departments with identical compliance and research policies.",
            ownership="Consortium / Shared Partner",
            security_score=87,
            scalability_score=75,
            cost_efficiency_score=84,
            control_score=74,
            pros=[
                "Splits dedicated compliance costs across member organizations",
                "Built for inter-college research grids and shared LMS",
                "Stronger isolation than generic public cloud",
            ],
            cons=[
                "Shared governance slows individual policy changes",
                "Smaller burst ceiling than hyperscale public cloud",
            ],
            best_use_cases=["University consortia", "Shared health networks", "Smart-city portals"],
        ),
    ]


def _instances_needed(rps: float, capacity_rps: int, target_util: float, min_inst: int) -> int:
    effective_cap = max(1e-6, capacity_rps * target_util)
    return max(min_inst, int(math.ceil(rps / effective_cap)))


def _simulate_elasticity(
    option_id: str,
    option_label: str,
    capacity_rps: int,
    hourly_rate: float,
    curve: List[float],
    params: dict,
) -> ElasticitySimulation:
    target_util = float(params["target_utilisation"])
    min_inst = int(params["min_instances"])
    delay_hrs = int(params["scale_up_delay_hours"])
    month_days = int(params["month_days"])

    needed = [_instances_needed(rps, capacity_rps, target_util, min_inst) for rps in curve]
    peak_inst = max(needed)
    peak_rps = max(curve)
    min_rps = min(curve)
    avg_rps = sum(curve) / len(curve)

    # Track instances actually serving traffic with `delay_hrs` scale-up delay.
    # Hour 0 starts warm at needed[0] (pre-existing capacity before hour 0 spike).
    # Any increase requested at hour h becomes live at hour h + delay_hrs.
    active: List[int] = [0] * 24
    ready_queue: List[Tuple[int, int]] = []  # (effective_hour, target_capacity)
    current = needed[0]

    for h in range(24):
        # Apply any scheduled scale-ups whose delay elapsed
        remaining_q = []
        for eff_h, cap in ready_queue:
            if eff_h <= h:
                current = max(current, cap)
            else:
                remaining_q.append((eff_h, cap))
        ready_queue = remaining_q

        req_inst = needed[h]
        if req_inst > current:
            if delay_hrs == 0:
                current = req_inst
            else:
                # Serves with current capacity during this hour -> SLA breach!
                # New capacity arrives at h + delay_hrs.
                ready_queue.append((h + delay_hrs, req_inst))
        elif req_inst < current:
            # Scale down immediately only if no higher capacity is already queued for next step
            current = req_inst
            ready_queue = []

        active[h] = current

    hourly_points: List[ElasticityHourPoint] = []
    sla_breach_labels: List[str] = []

    for h in range(24):
        rps = curve[h]
        n = needed[h]
        a = active[h]
        shortfall = max(0, n - a)
        breach = shortfall > 0
        label = f"{h:02d}:00"
        if breach:
            sla_breach_labels.append(label)
        util_pct = round((rps / max(a * capacity_rps, 1)) * 100.0, 1)
        hourly_points.append(
            ElasticityHourPoint(
                hour=h,
                label=label,
                rps=round(rps, 1),
                instances_needed=n,
                active_instances=a,
                fixed_peak_instances=peak_inst,
                over_provisioned_instances=max(0, peak_inst - n),
                utilisation_pct=util_pct,
                sla_breach=breach,
                shortfall_instances=shortfall,
                elastic_hourly_cost=round(n * hourly_rate, 2),
                fixed_hourly_cost=round(peak_inst * hourly_rate, 2),
            )
        )

    total_needed_ih = sum(needed)
    total_fixed_ih = peak_inst * 24
    waste_pct = (
        round(((total_fixed_ih - total_needed_ih) / total_fixed_ih) * 100.0, 1)
        if total_fixed_ih > 0
        else 0.0
    )
    daily_elastic = round(total_needed_ih * hourly_rate, 2)
    daily_fixed = round(total_fixed_ih * hourly_rate, 2)
    daily_savings = round(daily_fixed - daily_elastic, 2)

    return ElasticitySimulation(
        option_id=option_id,
        option_label=option_label,
        instance_capacity_rps=capacity_rps,
        hourly_rate=hourly_rate,
        target_utilisation_pct=round(target_util * 100, 1),
        min_instances=min_inst,
        scale_up_delay_hours=delay_hrs,
        peak_rps=round(peak_rps, 1),
        min_rps=round(min_rps, 1),
        avg_rps=round(avg_rps, 1),
        peak_instances=peak_inst,
        total_needed_instance_hours=total_needed_ih,
        total_fixed_instance_hours=total_fixed_ih,
        over_provisioning_waste_pct=waste_pct,
        daily_elastic_cost=daily_elastic,
        daily_fixed_cost=daily_fixed,
        daily_savings=daily_savings,
        monthly_savings=round(daily_savings * month_days, 2),
        sla_breach_hours=len(sla_breach_labels),
        sla_breach_hour_labels=sla_breach_labels,
        hourly=hourly_points,
    )


def _compute_mixed_plan(
    vm: dict,
    needed: List[int],
    storage_cost: float,
    transfer_cost: float,
    params: dict,
    reserved_discount: float,
) -> MixedPlanDetail:
    month_days = int(params["month_days"])
    hours_month = int(params["hours_per_month"])
    rate = float(vm["price_per_hour"])
    res_rate = rate * (1.0 - reserved_discount)
    peak_inst = max(needed)

    sweep: List[Dict[str, float]] = []
    best: Optional[Tuple[float, int, float, float]] = None

    for r in range(0, peak_inst + 1):
        res_cost = r * hours_month * res_rate
        od_hours = sum(max(0, n - r) for n in needed) * month_days
        od_cost = od_hours * rate
        compute_total = res_cost + od_cost
        sweep.append(
            {
                "reserved_instances": float(r),
                "reserved_cost": round(res_cost, 2),
                "ondemand_cost": round(od_cost, 2),
                "compute_total": round(compute_total, 2),
                "monthly_total": round(compute_total + storage_cost + transfer_cost, 2),
            }
        )
        if best is None or compute_total < best[0]:
            best = (compute_total, r, res_cost, od_cost)

    assert best is not None
    _, best_r, best_res_cost, best_od_cost = best
    pure_od = sweep[0]["compute_total"]
    pure_res = sweep[-1]["compute_total"]

    return MixedPlanDetail(
        vm_id=vm["id"],
        vm_name=vm["name"],
        reserved_instances=best_r,
        max_ondemand_burst_instances=max(0, peak_inst - best_r),
        reserved_monthly_cost=round(best_res_cost, 2),
        ondemand_monthly_cost=round(best_od_cost, 2),
        storage_cost=round(storage_cost, 2),
        transfer_cost=round(transfer_cost, 2),
        monthly_total=round(best_res_cost + best_od_cost + storage_cost + transfer_cost, 2),
        savings_vs_pure_ondemand=round(pure_od - (best_res_cost + best_od_cost), 2),
        savings_vs_pure_reserved=round(pure_res - (best_res_cost + best_od_cost), 2),
        mix_sweep=sweep,
    )


def _break_even_month(capex: float, onprem_opex: float, cloud_monthly: float) -> Optional[int]:
    diff = cloud_monthly - onprem_opex
    if diff <= 0:
        return None
    return int(math.ceil(capex / diff))


def calculate_estimate(workload: WorkloadInput) -> EstimateResponse:
    """Compute the full CloudWise estimate matching the Cloud Hackathon 2026 PDF spec."""
    cfg = get_config()
    params = cfg["system_parameters"]
    rc = cfg["rate_card"]

    target_util = float(params["target_utilisation"])
    min_inst = int(params["min_instances"])
    month_days = int(params["month_days"])
    hours_month = int(params["hours_per_month"])
    reserved_discount = float(rc["reserved_iaas_discount"])

    curve = workload.traffic_curve
    peak_rps = max(curve)
    min_rps = min(curve)
    avg_rps = sum(curve) / len(curve)
    peak_to_avg = peak_rps / max(avg_rps, 1e-6)

    storage_cost = round(workload.storage_gb * float(rc["storage_per_gb_month"]), 2)
    transfer_cost = round(workload.data_out_gb * float(rc["data_transfer_out_per_gb"]), 2)

    cost_rows: List[OptionCostBreakdown] = []
    elasticity_map: Dict[str, ElasticitySimulation] = {}

    # 1. On-Demand IaaS & Reserved IaaS for all 3 VM sizes (Small, Medium, Large)
    best_od_row: Optional[OptionCostBreakdown] = None
    best_res_row: Optional[OptionCostBreakdown] = None
    best_mixed: Optional[MixedPlanDetail] = None

    for vm in rc["iaas_vms"]:
        sim = _simulate_elasticity(
            option_id=vm["id"],
            option_label=f"{vm['name']} ({vm['specs']})",
            capacity_rps=int(vm["capacity_rps"]),
            hourly_rate=float(vm["price_per_hour"]),
            curve=curve,
            params=params,
        )
        elasticity_map[vm["id"]] = sim

        od_compute = round(sim.daily_elastic_cost * month_days, 2)
        fixed_compute = round(sim.daily_fixed_cost * month_days, 2)
        od_row = OptionCostBreakdown(
            id=f"{vm['id']}_on_demand",
            label=f"On-Demand {vm['name']}",
            category="iaas_on_demand",
            service_model="IaaS",
            capacity_rps=int(vm["capacity_rps"]),
            peak_instances=sim.peak_instances,
            compute_cost=od_compute,
            storage_cost=storage_cost,
            transfer_cost=transfer_cost,
            monthly_total=round(od_compute + storage_cost + transfer_cost, 2),
            fixed_peak_monthly_compute=fixed_compute,
            notes=f"{vm['specs']} · ₹{vm['price_per_hour']:.0f}/hr · elastic {sim.total_needed_instance_hours * month_days} inst-hrs/mo",
        )
        cost_rows.append(od_row)
        if best_od_row is None or od_row.monthly_total < best_od_row.monthly_total:
            best_od_row = od_row

        res_compute = round(
            sim.peak_instances * hours_month * float(vm["price_per_hour"]) * (1.0 - reserved_discount),
            2,
        )
        res_row = OptionCostBreakdown(
            id=f"{vm['id']}_reserved",
            label=f"Reserved {vm['name']}",
            category="iaas_reserved",
            service_model="IaaS",
            capacity_rps=int(vm["capacity_rps"]),
            peak_instances=sim.peak_instances,
            reserved_instances=sim.peak_instances,
            compute_cost=res_compute,
            storage_cost=storage_cost,
            transfer_cost=transfer_cost,
            monthly_total=round(res_compute + storage_cost + transfer_cost, 2),
            notes=f"40% off × {hours_month} hrs/mo × {sim.peak_instances} peak inst",
        )
        cost_rows.append(res_row)
        if best_res_row is None or res_row.monthly_total < best_res_row.monthly_total:
            best_res_row = res_row

        needed_list = [p.instances_needed for p in sim.hourly]
        mixed_candidate = _compute_mixed_plan(
            vm=vm,
            needed=needed_list,
            storage_cost=storage_cost,
            transfer_cost=transfer_cost,
            params=params,
            reserved_discount=reserved_discount,
        )
        if best_mixed is None or mixed_candidate.monthly_total < best_mixed.monthly_total:
            best_mixed = mixed_candidate

    assert best_od_row is not None and best_res_row is not None and best_mixed is not None
    best_vm_id = best_od_row.id.replace("_on_demand", "")
    elasticity_map["best_iaas"] = elasticity_map[best_vm_id]

    # Add Mixed Plan row (Bonus #2!)
    mixed_row = OptionCostBreakdown(
        id="iaas_mixed_optimal",
        label=f"Mixed {best_mixed.vm_name} (Best Mix)",
        category="iaas_mixed",
        service_model="IaaS",
        capacity_rps=next(int(v["capacity_rps"]) for v in rc["iaas_vms"] if v["id"] == best_mixed.vm_id),
        peak_instances=best_mixed.reserved_instances + best_mixed.max_ondemand_burst_instances,
        reserved_instances=best_mixed.reserved_instances,
        peak_ondemand_instances=best_mixed.max_ondemand_burst_instances,
        compute_cost=round(best_mixed.reserved_monthly_cost + best_mixed.ondemand_monthly_cost, 2),
        storage_cost=storage_cost,
        transfer_cost=transfer_cost,
        monthly_total=best_mixed.monthly_total,
        notes=f"{best_mixed.reserved_instances} reserved + up to {best_mixed.max_ondemand_burst_instances} on-demand burst",
    )
    cost_rows.append(mixed_row)

    # 2. PaaS App Instance
    paas_cfg = rc["paas"]
    paas_sim = _simulate_elasticity(
        option_id=paas_cfg["id"],
        option_label=f"{paas_cfg['name']} ({paas_cfg['capacity_rps']} req/s)",
        capacity_rps=int(paas_cfg["capacity_rps"]),
        hourly_rate=float(paas_cfg["price_per_hour"]),
        curve=curve,
        params=params,
    )
    elasticity_map["paas"] = paas_sim
    paas_compute = round(paas_sim.daily_elastic_cost * month_days, 2)
    paas_row = OptionCostBreakdown(
        id="paas_app",
        label="PaaS App Instance",
        category="paas",
        service_model="PaaS",
        capacity_rps=int(paas_cfg["capacity_rps"]),
        peak_instances=paas_sim.peak_instances,
        compute_cost=paas_compute,
        storage_cost=storage_cost,
        transfer_cost=transfer_cost,
        monthly_total=round(paas_compute + storage_cost + transfer_cost, 2),
        fixed_peak_monthly_compute=round(paas_sim.daily_fixed_cost * month_days, 2),
        notes=f"₹{paas_cfg['price_per_hour']:.0f}/hr · {paas_cfg['capacity_rps']} req/s · scales 1 at a time",
    )
    cost_rows.append(paas_row)

    # 3. SaaS Subscription
    saas_cfg = rc["saas"]
    saas_compute = round(workload.users * float(saas_cfg["price_per_user_month"]), 2)
    saas_row = OptionCostBreakdown(
        id="saas_sub",
        label="SaaS Subscription",
        category="saas",
        service_model="SaaS",
        capacity_rps=None,
        compute_cost=saas_compute,
        storage_cost=storage_cost,
        transfer_cost=transfer_cost,
        monthly_total=round(saas_compute + storage_cost + transfer_cost, 2),
        notes=f"{workload.users} users × ₹{saas_cfg['price_per_user_month']:.0f}/user/mo · Unlimited capacity",
    )
    cost_rows.append(saas_row)

    # 4. On-Premise Server (= VM Large, 400 req/s, ₹2,40,000 over 36 mo + ₹3,000/mo upkeep)
    op_cfg = rc["on_premise"]
    op_servers = _instances_needed(peak_rps, int(op_cfg["capacity_rps"]), target_util, min_inst)
    op_capex_total = op_servers * float(op_cfg["one_time_cost"])
    op_amort_months = int(op_cfg["amortisation_months"])
    op_amort_monthly = op_capex_total / op_amort_months
    op_upkeep_monthly = op_servers * float(op_cfg["monthly_power_upkeep"])
    op_compute = round(op_amort_monthly + op_upkeep_monthly, 2)
    op_row = OptionCostBreakdown(
        id="on_premise",
        label="On-Premise Server",
        category="on_premise",
        service_model="On-Premise",
        capacity_rps=int(op_cfg["capacity_rps"]),
        peak_instances=op_servers,
        compute_cost=op_compute,
        storage_cost=storage_cost,
        transfer_cost=transfer_cost,
        monthly_total=round(op_compute + storage_cost + transfer_cost, 2),
        notes=f"{op_servers} server(s) · ₹{int(op_capex_total):,} / {op_amort_months} mo + ₹{int(op_upkeep_monthly):,}/mo power & upkeep",
    )
    cost_rows.append(op_row)

    # Mark cheapest cloud option (excluding on-premise)
    cloud_rows = [r for r in cost_rows if r.category != "on_premise"]
    cheapest_cloud = min(cloud_rows, key=lambda r: r.monthly_total)
    cheapest_cloud.is_best_cloud = True

    # 5. Break-Even Analysis (Bonus #1: 48 months cumulative cost)
    horizon = 48
    op_monthly_opex = op_upkeep_monthly + storage_cost + transfer_cost
    series: List[BreakEvenPoint] = []
    for m in range(1, horizon + 1):
        series.append(
            BreakEvenPoint(
                month=m,
                on_premise=round(op_capex_total + m * op_monthly_opex, 2),
                iaas_on_demand=round(m * best_od_row.monthly_total, 2),
                iaas_reserved=round(m * best_res_row.monthly_total, 2),
                iaas_mixed=round(m * mixed_row.monthly_total, 2),
                paas=round(m * paas_row.monthly_total, 2),
                saas=round(m * saas_row.monthly_total, 2),
            )
        )

    break_even = BreakEvenSummary(
        horizon_months=horizon,
        on_premise_one_time_capex=round(op_capex_total, 2),
        on_premise_servers=op_servers,
        on_premise_monthly_opex=round(op_monthly_opex, 2),
        break_even_month_vs_ondemand=_break_even_month(op_capex_total, op_monthly_opex, best_od_row.monthly_total),
        break_even_month_vs_reserved=_break_even_month(op_capex_total, op_monthly_opex, best_res_row.monthly_total),
        break_even_month_vs_mixed=_break_even_month(op_capex_total, op_monthly_opex, mixed_row.monthly_total),
        break_even_month_vs_paas=_break_even_month(op_capex_total, op_monthly_opex, paas_row.monthly_total),
        break_even_month_vs_saas=_break_even_month(op_capex_total, op_monthly_opex, saas_row.monthly_total),
        series=series,
    )

    # 6. Rule-Based Recommendation Engine (every rule documented on "How we decide")
    rules = {r.id: r for r in get_decision_rules()}
    best_iaas_total = min(best_od_row.monthly_total, best_res_row.monthly_total, mixed_row.monthly_total)

    s1_match = workload.os_control_needed
    s2_match = (not s1_match) and peak_rps <= 100 and workload.users <= 500 and saas_row.monthly_total < paas_row.monthly_total
    s3_match = (not s1_match and not s2_match) and peak_rps >= 250 and best_iaas_total < paas_row.monthly_total * 0.90

    if s1_match:
        svc_rule = rules["S1"]
        svc_model = ServiceModelEnum.IAAS
        svc_reason = (
            f"Rule S1 triggered: OS-level control is required, so IaaS ({best_od_row.label}) "
            f"gives you root access at ₹{best_od_row.monthly_total:,.2f}/mo (on-demand) or "
            f"₹{mixed_row.monthly_total:,.2f}/mo (optimal mixed)."
        )
    elif s2_match:
        svc_rule = rules["S2"]
        svc_model = ServiceModelEnum.SAAS
        svc_reason = (
            f"Rule S2 triggered: Low peak traffic ({peak_rps:.0f} req/s ≤ 100) and {workload.users} users (≤ 500), "
            f"with SaaS (₹{saas_row.monthly_total:,.2f}/mo) cheaper than PaaS (₹{paas_row.monthly_total:,.2f}/mo)."
        )
    elif s3_match:
        svc_rule = rules["S3"]
        svc_model = ServiceModelEnum.IAAS
        svc_reason = (
            f"Rule S3 triggered: High peak traffic ({peak_rps:.0f} req/s ≥ 250) makes right-sized IaaS/Mixed "
            f"(₹{best_iaas_total:,.2f}/mo) more than 10% cheaper than PaaS (₹{paas_row.monthly_total:,.2f}/mo)."
        )
    else:
        svc_rule = rules["S4"]
        svc_model = ServiceModelEnum.PAAS
        svc_reason = (
            f"Rule S4 triggered: No OS-level lock-in and balanced load ({peak_rps:.0f} req/s peak). "
            f"PaaS scales one 150 req/s container at a time for ₹{paas_row.monthly_total:,.2f}/mo with minimal ops effort."
        )

    d1_match = workload.data_on_campus and peak_to_avg >= 2.2
    d2_match = workload.data_on_campus and not d1_match
    d3_match = (not workload.data_on_campus) and workload.shared_consortium

    if d1_match:
        dep_rule = rules["D1"]
        dep_model = DeploymentModelEnum.HYBRID
        dep_reason = (
            f"Rule D1 triggered: Data must stay on campus AND traffic is spiky "
            f"(peak/avg ratio {peak_to_avg:.2f}× ≥ 2.2×). Keep sensitive records private on campus "
            f"and burst peaks to ABES Public Cloud."
        )
    elif d2_match:
        dep_rule = rules["D2"]
        dep_model = DeploymentModelEnum.PRIVATE
        dep_reason = (
            f"Rule D2 triggered: Data must stay on campus with steady demand "
            f"(peak/avg ratio {peak_to_avg:.2f}× < 2.2×), making a dedicated Private Cloud best."
        )
    elif d3_match:
        dep_rule = rules["D3"]
        dep_model = DeploymentModelEnum.COMMUNITY
        dep_reason = (
            "Rule D3 triggered: Shared institutional consortium selected — Community Cloud splits "
            "compliance and hosting costs across peer organizations."
        )
    else:
        dep_rule = rules["D4"]
        dep_model = DeploymentModelEnum.PUBLIC
        dep_reason = (
            "Rule D4 triggered: No campus residency or consortium mandate — Public Cloud gives "
            "maximum pay-as-you-go elasticity with zero upfront CapEx."
        )

    evaluated = [
        {"id": "S1", "matched": s1_match, "selected": svc_rule.id == "S1", "outcome": "IaaS"},
        {"id": "S2", "matched": s2_match, "selected": svc_rule.id == "S2", "outcome": "SaaS"},
        {"id": "S3", "matched": s3_match, "selected": svc_rule.id == "S3", "outcome": "IaaS"},
        {"id": "S4", "matched": not (s1_match or s2_match or s3_match), "selected": svc_rule.id == "S4", "outcome": "PaaS"},
        {"id": "D1", "matched": d1_match, "selected": dep_rule.id == "D1", "outcome": "Hybrid"},
        {"id": "D2", "matched": d2_match, "selected": dep_rule.id == "D2", "outcome": "Private"},
        {"id": "D3", "matched": d3_match, "selected": dep_rule.id == "D3", "outcome": "Community"},
        {"id": "D4", "matched": not (d1_match or d2_match or d3_match), "selected": dep_rule.id == "D4", "outcome": "Public"},
    ]

    recommendation = RecommendationResult(
        service_model=svc_model,
        deployment_model=dep_model,
        triggered_service_rule=svc_rule,
        triggered_deployment_rule=dep_rule,
        service_reason=svc_reason,
        deployment_reason=dep_reason,
        combined_summary=(
            f"Recommended architecture for '{workload.name}': {svc_model.value} on "
            f"{dep_model.value} Cloud. Lowest cloud bill overall: {cheapest_cloud.label} "
            f"(₹{cheapest_cloud.monthly_total:,.2f}/month)."
        ),
        all_rules_evaluated=evaluated,
    )

    return EstimateResponse(
        provider_name=cfg["provider_name"],
        currency=cfg["currency"],
        currency_symbol=cfg["currency_symbol"],
        system_parameters=params,
        workload=workload,
        traffic_stats={
            "peak_rps": round(peak_rps, 1),
            "min_rps": round(min_rps, 1),
            "avg_rps": round(avg_rps, 1),
            "peak_to_avg_ratio": round(peak_to_avg, 2),
        },
        recommendation=recommendation,
        cost_comparison=cost_rows,
        best_iaas_vm_id=best_vm_id,
        cheapest_cloud_option_id=cheapest_cloud.id,
        mixed_plan=best_mixed,
        elasticity=elasticity_map,
        break_even=break_even,
    )
