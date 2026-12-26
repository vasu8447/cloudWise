"""Mandatory Cloud Hackathon 2026 GET /health endpoint."""

from __future__ import annotations

import time
from datetime import datetime, timezone
from fastapi import APIRouter

from app.config import APP_NAME, APP_VERSION, GIT_COMMIT, PROBLEM_NUMBER, ROLL_NO
from app.models.schemas import HealthResponse
from app.services.db_service import get_database_backend
from app.system_params import is_config_loaded

router = APIRouter(tags=["Health"])
_START_TIME = time.monotonic()


@router.get("/health", response_model=HealthResponse, summary="Mandatory hackathon health check")
def health_check() -> HealthResponse:
    return HealthResponse(
        roll_no=ROLL_NO,
        problem=PROBLEM_NUMBER,
        commit=GIT_COMMIT,
        status="ok",
        service=APP_NAME,
        version=APP_VERSION,
        timestamp=datetime.now(timezone.utc).isoformat(),
        uptime_seconds=round(time.monotonic() - _START_TIME, 2),
        database_backend=get_database_backend(),
        config_loaded=is_config_loaded(),
    )
