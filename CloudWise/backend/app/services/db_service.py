"""Stateless scenario storage supporting Neon/Supabase Postgres via DATABASE_URL.

In production, set DATABASE_URL to your free Neon or Supabase Postgres connection
string so saved scenarios persist across restarts and redeploys (100% stateless).
Locally (when DATABASE_URL is blank), falls back to a local SQLite file so developers
can run and test immediately with zero setup.
"""

from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from app.config import DATABASE_URL, SQLITE_FALLBACK_PATH
from app.models.schemas import (
    EstimateResponse,
    ScenarioRecord,
    ScenarioSummary,
    WorkloadInput,
)

_use_postgres = DATABASE_URL.startswith(("postgres://", "postgresql://"))


def get_database_backend() -> str:
    return "postgres" if _use_postgres else "sqlite_local_dev"


def _connect_pg():
    import psycopg  # type: ignore

    return psycopg.connect(DATABASE_URL)


def _connect_sqlite():
    SQLITE_FALLBACK_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(SQLITE_FALLBACK_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create the scenarios table if it does not already exist."""
    if _use_postgres:
        with _connect_pg() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS scenarios (
                        id TEXT PRIMARY KEY,
                        name TEXT NOT NULL,
                        notes TEXT NOT NULL DEFAULT '',
                        created_at TEXT NOT NULL,
                        recommended_service_model TEXT NOT NULL,
                        recommended_deployment_model TEXT NOT NULL,
                        cheapest_cloud_total DOUBLE PRECISION NOT NULL,
                        on_premise_total DOUBLE PRECISION NOT NULL,
                        peak_rps DOUBLE PRECISION NOT NULL,
                        users INTEGER NOT NULL,
                        storage_gb DOUBLE PRECISION NOT NULL,
                        data_out_gb DOUBLE PRECISION NOT NULL,
                        sla_breach_hours INTEGER NOT NULL,
                        workload_json TEXT NOT NULL,
                        estimate_json TEXT NOT NULL
                    )
                    """
                )
            conn.commit()
    else:
        with _connect_sqlite() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS scenarios (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    notes TEXT NOT NULL DEFAULT '',
                    created_at TEXT NOT NULL,
                    recommended_service_model TEXT NOT NULL,
                    recommended_deployment_model TEXT NOT NULL,
                    cheapest_cloud_total REAL NOT NULL,
                    on_premise_total REAL NOT NULL,
                    peak_rps REAL NOT NULL,
                    users INTEGER NOT NULL,
                    storage_gb REAL NOT NULL,
                    data_out_gb REAL NOT NULL,
                    sla_breach_hours INTEGER NOT NULL,
                    workload_json TEXT NOT NULL,
                    estimate_json TEXT NOT NULL
                )
                """
            )
            conn.commit()


def save_scenario(workload: WorkloadInput, estimate: EstimateResponse, notes: str = "") -> ScenarioRecord:
    scenario_id = uuid.uuid4().hex[:8]
    created_at = datetime.now(timezone.utc).isoformat()
    cheapest = next(
        (r.monthly_total for r in estimate.cost_comparison if r.id == estimate.cheapest_cloud_option_id),
        0.0,
    )
    on_prem = next(
        (r.monthly_total for r in estimate.cost_comparison if r.category == "on_premise"),
        0.0,
    )
    best_sim = estimate.elasticity["paas"] if estimate.recommendation.service_model.value == "PaaS" else estimate.elasticity["best_iaas"]

    record = ScenarioRecord(
        id=scenario_id,
        name=workload.name,
        notes=notes,
        created_at=created_at,
        recommended_service_model=estimate.recommendation.service_model.value,
        recommended_deployment_model=estimate.recommendation.deployment_model.value,
        cheapest_cloud_total=cheapest,
        on_premise_total=on_prem,
        peak_rps=estimate.traffic_stats["peak_rps"],
        sla_breach_hours=best_sim.sla_breach_hours,
        workload=workload,
        estimate=estimate,
    )

    params = (
        record.id,
        record.name,
        record.notes,
        record.created_at,
        record.recommended_service_model,
        record.recommended_deployment_model,
        record.cheapest_cloud_total,
        record.on_premise_total,
        record.peak_rps,
        workload.users,
        workload.storage_gb,
        workload.data_out_gb,
        record.sla_breach_hours,
        json.dumps(workload.model_dump(mode="json")),
        json.dumps(estimate.model_dump(mode="json")),
    )

    if _use_postgres:
        with _connect_pg() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO scenarios (
                        id, name, notes, created_at,
                        recommended_service_model, recommended_deployment_model,
                        cheapest_cloud_total, on_premise_total, peak_rps,
                        users, storage_gb, data_out_gb, sla_breach_hours,
                        workload_json, estimate_json
                    ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    """,
                    params,
                )
            conn.commit()
    else:
        with _connect_sqlite() as conn:
            conn.execute(
                """
                INSERT INTO scenarios (
                    id, name, notes, created_at,
                    recommended_service_model, recommended_deployment_model,
                    cheapest_cloud_total, on_premise_total, peak_rps,
                    users, storage_gb, data_out_gb, sla_breach_hours,
                    workload_json, estimate_json
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                """,
                params,
            )
            conn.commit()

    return record


def list_scenarios(limit: int = 50) -> List[ScenarioSummary]:
    cols = (
        "id, name, notes, created_at, recommended_service_model, "
        "recommended_deployment_model, cheapest_cloud_total, on_premise_total, "
        "peak_rps, users, storage_gb, data_out_gb, sla_breach_hours"
    )
    if _use_postgres:
        with _connect_pg() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"SELECT {cols} FROM scenarios ORDER BY created_at DESC LIMIT %s",
                    (limit,),
                )
                rows = cur.fetchall()
        return [
            ScenarioSummary(
                id=r[0],
                name=r[1],
                notes=r[2],
                created_at=r[3],
                recommended_service_model=r[4],
                recommended_deployment_model=r[5],
                cheapest_cloud_total=r[6],
                on_premise_total=r[7],
                peak_rps=r[8],
                users=r[9],
                storage_gb=r[10],
                data_out_gb=r[11],
                sla_breach_hours=r[12],
            )
            for r in rows
        ]
    else:
        with _connect_sqlite() as conn:
            rows = conn.execute(
                f"SELECT {cols} FROM scenarios ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [
            ScenarioSummary(**dict(r))
            for r in rows
        ]


def get_scenario(scenario_id: str) -> Optional[ScenarioRecord]:
    cols = (
        "id, name, notes, created_at, recommended_service_model, "
        "recommended_deployment_model, cheapest_cloud_total, on_premise_total, "
        "peak_rps, sla_breach_hours, workload_json, estimate_json"
    )
    if _use_postgres:
        with _connect_pg() as conn:
            with conn.cursor() as cur:
                cur.execute(f"SELECT {cols} FROM scenarios WHERE id = %s", (scenario_id,))
                row = cur.fetchone()
    else:
        with _connect_sqlite() as conn:
            row = conn.execute(f"SELECT {cols} FROM scenarios WHERE id = ?", (scenario_id,)).fetchone()

    if row is None:
        return None

    return ScenarioRecord(
        id=row[0],
        name=row[1],
        notes=row[2],
        created_at=row[3],
        recommended_service_model=row[4],
        recommended_deployment_model=row[5],
        cheapest_cloud_total=row[6],
        on_premise_total=row[7],
        peak_rps=row[8],
        sla_breach_hours=row[9],
        workload=WorkloadInput.model_validate_json(row[10]),
        estimate=EstimateResponse.model_validate_json(row[11]),
    )


def delete_scenario(scenario_id: str) -> bool:
    if _use_postgres:
        with _connect_pg() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM scenarios WHERE id = %s", (scenario_id,))
                deleted = cur.rowcount > 0
            conn.commit()
        return deleted
    else:
        with _connect_sqlite() as conn:
            cur = conn.execute("DELETE FROM scenarios WHERE id = ?", (scenario_id,))
            conn.commit()
            return cur.rowcount > 0
