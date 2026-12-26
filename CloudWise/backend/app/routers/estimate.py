"""Core CloudWise estimation, decision rules, templates & deployment model routes."""

from __future__ import annotations

from typing import List
from fastapi import APIRouter

from app.models.schemas import (
    DeploymentModelInfo,
    EstimateResponse,
    RulesResponse,
    WorkloadInput,
)
from app.services.estimate_service import (
    calculate_estimate,
    get_decision_rules,
    get_deployment_models_info,
)
from app.system_params import get_config, get_system_params

router = APIRouter(prefix="/api", tags=["Estimate & Advisor"])


@router.post(
    "/estimate",
    response_model=EstimateResponse,
    summary="Calculate full cost breakdown, recommendation, elasticity & break-even analysis",
)
def estimate_workload(workload: WorkloadInput) -> EstimateResponse:
    return calculate_estimate(workload)


@router.get(
    "/rules",
    response_model=RulesResponse,
    summary="Get all recommendation rules and system parameters ('How we decide')",
)
def read_rules() -> RulesResponse:
    return RulesResponse(
        system_parameters=get_system_params(),
        rules=get_decision_rules(),
    )


@router.get(
    "/templates",
    summary="List built-in 24-hour traffic curve templates",
)
def list_templates() -> dict:
    return {"templates": list(get_config()["traffic_templates"].values())}


@router.get(
    "/deployment-models",
    response_model=List[DeploymentModelInfo],
    summary="Compare Public, Private, Hybrid, and Community deployment models",
)
def list_deployment_models() -> List[DeploymentModelInfo]:
    return get_deployment_models_info()
