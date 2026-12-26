"""FastAPI entrypoint for CloudWise (Cloud Hackathon 2026 · Problem 2)."""

from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import APP_NAME, APP_VERSION, CORS_ORIGINS
from app.routers import ai_helper, estimate, health, pricing, scenarios
from app.services.db_service import init_db
from app.system_params import init_config


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_config()
    init_db()
    yield


app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description=(
        "CloudWise REST API — ABES Engineering College Cloud Hackathon 2026 (Problem 2). "
        "Service & deployment model advisor, 30-day INR cost comparison (ABES Cloud rate card), "
        "24-hour elasticity simulator with 1-hour scale-up delay, saved scenarios, break-even chart, "
        "and optimal mixed reserved + on-demand planner."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(estimate.router)
app.include_router(scenarios.router)
app.include_router(pricing.router)
app.include_router(ai_helper.router)


@app.get("/", tags=["Root"])
def root() -> dict:
    return {
        "name": APP_NAME,
        "problem": "Cloud Hackathon 2026 — Problem 2: CloudWise",
        "version": APP_VERSION,
        "docs": "/docs",
        "health": "/health",
        "endpoints": [
            "GET /health",
            "POST /api/estimate",
            "GET /api/rules",
            "GET /api/templates",
            "GET /api/deployment-models",
            "GET /api/pricing",
            "PUT /api/pricing",
            "POST /api/pricing/reset",
            "GET /api/scenarios",
            "POST /api/scenarios",
            "GET /api/scenarios/compare?left_id=&right_id=",
            "GET /api/scenarios/{id}",
            "DELETE /api/scenarios/{id}",
            "POST /api/ai/parse-workload",
        ],
    }
