"""Pydantic v2 schemas matching the Cloud Hackathon 2026 Problem 2 (CloudWise) spec."""

from __future__ import annotations

from enum import Enum
from typing import Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


class ServiceModelEnum(str, Enum):
    IAAS = "IaaS"
    PAAS = "PaaS"
    SAAS = "SaaS"


class DeploymentModelEnum(str, Enum):
    PUBLIC = "Public"
    PRIVATE = "Private"
    HYBRID = "Hybrid"
    COMMUNITY = "Community"


# ---------------------------------------------------------------------------
# /health (MANDATORY hackathon format!)
# ---------------------------------------------------------------------------
class HealthResponse(BaseModel):
    roll_no: str
    problem: int
    commit: str
    status: str = "ok"
    service: str
    version: str
    timestamp: str
    uptime_seconds: float
    database_backend: str
    config_loaded: bool


# ---------------------------------------------------------------------------
# Workload Input (shared by POST /api/estimate & saved scenarios)
# ---------------------------------------------------------------------------
class WorkloadInput(BaseModel):
    name: str = Field("My Startup Workload", min_length=1, max_length=100)
    template_id: Optional[str] = Field(None, description="Optional preset template name")
    users: int = Field(250, ge=1, le=5_000_000, description="Total monthly active users")
    traffic_curve: List[float] = Field(
        ...,
        min_length=24,
        max_length=24,
        description="24 hourly traffic values in requests per second (00:00 to 23:00)",
    )
    storage_gb: float = Field(150.0, ge=0.0, le=1_000_000.0)
    data_out_gb: float = Field(300.0, ge=0.0, le=10_000_000.0)
    os_control_needed: bool = False
    data_on_campus: bool = False
    shared_consortium: bool = False

    @field_validator("traffic_curve")
    @classmethod
    def validate_curve(cls, v: List[float]) -> List[float]:
        if len(v) != 24:
            raise ValueError("traffic_curve must contain exactly 24 hourly values.")
        cleaned = []
        for idx, val in enumerate(v):
            if val < 0:
                raise ValueError(f"Hour {idx:02d}:00 traffic cannot be negative.")
            if val > 100_000:
                raise ValueError(f"Hour {idx:02d}:00 traffic exceeds 100,000 req/s limit.")
            cleaned.append(round(float(val), 2))
        return cleaned


# ---------------------------------------------------------------------------
# Rules ("How we decide" page)
# ---------------------------------------------------------------------------
class DecisionRule(BaseModel):
    id: str
    category: str  # "service_model" | "deployment_model"
    priority: int
    condition: str
    outcome: str
    explanation: str


class RulesResponse(BaseModel):
    system_parameters: Dict[str, float]
    rules: List[DecisionRule]


# ---------------------------------------------------------------------------
# Cost Comparison Breakdown (compute, storage, transfer SEPARATELY)
# ---------------------------------------------------------------------------
class OptionCostBreakdown(BaseModel):
    id: str
    label: str
    category: str  # iaas_on_demand | iaas_reserved | iaas_mixed | paas | saas | on_premise
    service_model: str
    capacity_rps: Optional[int] = None
    peak_instances: int = 0
    reserved_instances: int = 0
    peak_ondemand_instances: int = 0
    compute_cost: float
    storage_cost: float
    transfer_cost: float
    monthly_total: float
    fixed_peak_monthly_compute: float = 0.0
    notes: str = ""
    is_best_cloud: bool = False


class MixedPlanDetail(BaseModel):
    vm_id: str
    vm_name: str
    reserved_instances: int
    max_ondemand_burst_instances: int
    reserved_monthly_cost: float
    ondemand_monthly_cost: float
    storage_cost: float
    transfer_cost: float
    monthly_total: float
    savings_vs_pure_ondemand: float
    savings_vs_pure_reserved: float
    mix_sweep: List[Dict[str, float]]


# ---------------------------------------------------------------------------
# Elasticity Simulator (24-hour curve + 1-hour scale-up delay + SLA breaches)
# ---------------------------------------------------------------------------
class ElasticityHourPoint(BaseModel):
    hour: int
    label: str
    rps: float
    instances_needed: int
    active_instances: int  # accounts for 1-hour scale-up delay
    fixed_peak_instances: int
    over_provisioned_instances: int
    utilisation_pct: float
    sla_breach: bool
    shortfall_instances: int
    elastic_hourly_cost: float
    fixed_hourly_cost: float


class ElasticitySimulation(BaseModel):
    option_id: str
    option_label: str
    instance_capacity_rps: int
    hourly_rate: float
    target_utilisation_pct: float
    min_instances: int
    scale_up_delay_hours: int
    peak_rps: float
    min_rps: float
    avg_rps: float
    peak_instances: int
    total_needed_instance_hours: int
    total_fixed_instance_hours: int
    over_provisioning_waste_pct: float
    daily_elastic_cost: float
    daily_fixed_cost: float
    daily_savings: float
    monthly_savings: float
    sla_breach_hours: int
    sla_breach_hour_labels: List[str]
    hourly: List[ElasticityHourPoint]


# ---------------------------------------------------------------------------
# Break-Even Analysis (Bonus #1)
# ---------------------------------------------------------------------------
class BreakEvenPoint(BaseModel):
    month: int
    on_premise: float
    iaas_on_demand: float
    iaas_reserved: float
    iaas_mixed: float
    paas: float
    saas: float


class BreakEvenSummary(BaseModel):
    horizon_months: int
    on_premise_one_time_capex: float
    on_premise_servers: int
    on_premise_monthly_opex: float
    break_even_month_vs_ondemand: Optional[int]
    break_even_month_vs_reserved: Optional[int]
    break_even_month_vs_mixed: Optional[int]
    break_even_month_vs_paas: Optional[int]
    break_even_month_vs_saas: Optional[int]
    series: List[BreakEvenPoint]


# ---------------------------------------------------------------------------
# Recommendation Result
# ---------------------------------------------------------------------------
class RecommendationResult(BaseModel):
    service_model: ServiceModelEnum
    deployment_model: DeploymentModelEnum
    triggered_service_rule: DecisionRule
    triggered_deployment_rule: DecisionRule
    service_reason: str
    deployment_reason: str
    combined_summary: str
    all_rules_evaluated: List[Dict[str, object]]


# ---------------------------------------------------------------------------
# Full Estimate Response (POST /api/estimate)
# ---------------------------------------------------------------------------
class EstimateResponse(BaseModel):
    provider_name: str
    currency: str
    currency_symbol: str
    system_parameters: Dict[str, float]
    workload: WorkloadInput
    traffic_stats: Dict[str, float]
    recommendation: RecommendationResult
    cost_comparison: List[OptionCostBreakdown]
    best_iaas_vm_id: str
    cheapest_cloud_option_id: str
    mixed_plan: MixedPlanDetail
    elasticity: Dict[str, ElasticitySimulation]  # keyed by "best_iaas" and "paas" (and each VM size)
    break_even: BreakEvenSummary


# ---------------------------------------------------------------------------
# Saved Scenarios & Side-by-Side Comparison
# ---------------------------------------------------------------------------
class ScenarioCreateRequest(BaseModel):
    workload: WorkloadInput
    notes: str = Field("", max_length=500)


class ScenarioRecord(BaseModel):
    id: str
    name: str
    notes: str
    created_at: str
    recommended_service_model: str
    recommended_deployment_model: str
    cheapest_cloud_total: float
    on_premise_total: float
    peak_rps: float
    sla_breach_hours: int
    workload: WorkloadInput
    estimate: EstimateResponse


class ScenarioSummary(BaseModel):
    id: str
    name: str
    notes: str
    created_at: str
    recommended_service_model: str
    recommended_deployment_model: str
    cheapest_cloud_total: float
    on_premise_total: float
    peak_rps: float
    users: int
    storage_gb: float
    data_out_gb: float
    sla_breach_hours: int


class ScenarioCompareResponse(BaseModel):
    left: ScenarioRecord
    right: ScenarioRecord
    deltas: Dict[str, float]


# ---------------------------------------------------------------------------
# Deployment Models Info (Public, Private, Hybrid, Community)
# ---------------------------------------------------------------------------
class DeploymentModelInfo(BaseModel):
    model: DeploymentModelEnum
    title: str
    tagline: str
    description: str
    ownership: str
    security_score: int
    scalability_score: int
    cost_efficiency_score: int
    control_score: int
    pros: List[str]
    cons: List[str]
    best_use_cases: List[str]


# ---------------------------------------------------------------------------
# Optional AI Natural-Language Form Filler (Card-free bonus!)
# ---------------------------------------------------------------------------
class ParsePromptRequest(BaseModel):
    description: str = Field(..., min_length=5, max_length=1500)


class ParsePromptResponse(BaseModel):
    source: str  # "huggingface" | "rule_nlp"
    confidence_note: str
    workload: WorkloadInput
