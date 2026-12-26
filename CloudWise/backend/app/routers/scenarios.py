"""Saved scenarios CRUD & side-by-side comparison endpoints."""

from __future__ import annotations

from typing import List
from fastapi import APIRouter, HTTPException, Query

from app.models.schemas import (
    ScenarioCompareResponse,
    ScenarioCreateRequest,
    ScenarioRecord,
    ScenarioSummary,
)
from app.services.db_service import (
    delete_scenario,
    get_scenario,
    list_scenarios,
    save_scenario,
)
from app.services.estimate_service import calculate_estimate

router = APIRouter(prefix="/api/scenarios", tags=["Scenarios"])


@router.get("", response_model=List[ScenarioSummary], summary="List saved scenarios")
def get_all_scenarios(limit: int = Query(50, ge=1, le=200)) -> List[ScenarioSummary]:
    return list_scenarios(limit=limit)


@router.post("", response_model=ScenarioRecord, status_code=201, summary="Save a new shareable scenario")
def create_scenario(payload: ScenarioCreateRequest) -> ScenarioRecord:
    estimate = calculate_estimate(payload.workload)
    return save_scenario(payload.workload, estimate, notes=payload.notes)


@router.get(
    "/compare",
    response_model=ScenarioCompareResponse,
    summary="Compare two saved scenarios side by side",
)
def compare_scenarios(
    left_id: str = Query(..., min_length=1),
    right_id: str = Query(..., min_length=1),
) -> ScenarioCompareResponse:
    left = get_scenario(left_id)
    if left is None:
        raise HTTPException(status_code=404, detail=f"Scenario '{left_id}' not found.")
    right = get_scenario(right_id)
    if right is None:
        raise HTTPException(status_code=404, detail=f"Scenario '{right_id}' not found.")

    return ScenarioCompareResponse(
        left=left,
        right=right,
        deltas={
            "cheapest_cloud_diff": round(right.cheapest_cloud_total - left.cheapest_cloud_total, 2),
            "on_premise_diff": round(right.on_premise_total - left.on_premise_total, 2),
            "peak_rps_diff": round(right.peak_rps - left.peak_rps, 1),
            "users_diff": float(right.workload.users - left.workload.users),
            "storage_gb_diff": round(right.workload.storage_gb - left.workload.storage_gb, 1),
            "data_out_gb_diff": round(right.workload.data_out_gb - left.workload.data_out_gb, 1),
            "sla_breach_diff": float(right.sla_breach_hours - left.sla_breach_hours),
        },
    )


@router.get("/{scenario_id}", response_model=ScenarioRecord, summary="Fetch a saved scenario by ID")
def read_scenario(scenario_id: str) -> ScenarioRecord:
    record = get_scenario(scenario_id)
    if record is None:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found.")
    return record


@router.delete("/{scenario_id}", summary="Delete a saved scenario")
def remove_scenario(scenario_id: str) -> dict:
    ok = delete_scenario(scenario_id)
    if not ok:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found.")
    return {"deleted": True, "id": scenario_id}
