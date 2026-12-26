"""ABES Cloud single-file config & rate card router."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.system_params import get_config, reset_config, update_config

router = APIRouter(prefix="/api/pricing", tags=["ABES Cloud Config & Rate Card"])


@router.get("", summary="Get active system parameters, rate card & traffic templates")
def read_pricing() -> dict:
    return get_config()


@router.put("", summary="Update ABES Cloud rate card or system parameters")
def modify_pricing(payload: dict) -> dict:
    for key in ("system_parameters", "rate_card"):
        if key not in payload:
            raise HTTPException(status_code=422, detail=f"Missing required section '{key}'.")
    params = payload["system_parameters"]
    if not (0.1 <= float(params.get("target_utilisation", 0.7)) <= 1.0):
        raise HTTPException(status_code=422, detail="target_utilisation must be between 0.1 and 1.0.")
    if int(params.get("min_instances", 1)) < 1:
        raise HTTPException(status_code=422, detail="min_instances must be at least 1.")
    if int(params.get("scale_up_delay_hours", 1)) < 0:
        raise HTTPException(status_code=422, detail="scale_up_delay_hours cannot be negative.")
    return update_config(payload)


@router.post("/reset", summary="Reset system parameters and rate card to official PDF defaults")
def restore_default_pricing() -> dict:
    return reset_config()
