"""Comprehensive tests for CloudWise (Cloud Hackathon 2026 · Problem 2)."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

COLLEGE_ERP_CURVE = [
    15, 10, 8, 8, 12, 25,
    65, 140, 290, 420, 480, 450,
    280, 360, 440, 410, 260, 150,
    110, 130, 120, 85, 50, 25,
]


def test_health_mandatory_fields():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert "roll_no" in body
    assert body["problem"] == 2
    assert "commit" in body
    assert body["status"] == "ok"


def test_rules_and_templates():
    r = client.get("/api/rules")
    assert r.status_code == 200
    assert r.json()["system_parameters"]["target_utilisation"] == 0.7
    assert r.json()["system_parameters"]["min_instances"] == 1
    assert r.json()["system_parameters"]["scale_up_delay_hours"] == 1
    assert len(r.json()["rules"]) == 8

    t = client.get("/api/templates")
    assert t.status_code == 200
    assert len(t.json()["templates"]) >= 4


def test_estimate_exact_formula_and_separation():
    res = client.post(
        "/api/estimate",
        json={
            "name": "Test Campus ERP",
            "users": 800,
            "traffic_curve": COLLEGE_ERP_CURVE,
            "storage_gb": 100,
            "data_out_gb": 200,
            "os_control_needed": False,
            "data_on_campus": True,
            "shared_consortium": False,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["currency"] == "INR"
    assert body["recommendation"]["deployment_model"] == "Hybrid"

    # Storage = 100 * 2 = 200, Transfer = 200 * 5 = 1000
    for row in body["cost_comparison"]:
        assert row["storage_cost"] == 200.0
        assert row["transfer_cost"] == 1000.0
        assert abs(row["monthly_total"] - (row["compute_cost"] + 1200.0)) < 0.02

    # Peak = 480 req/s -> PaaS (150 * 0.7 = 105) -> ceil(480/105) = 5 instances
    assert body["elasticity"]["paas"]["peak_instances"] == 5
    # Verify 1-hour scale-up delay creates SLA breaches on steep morning ramp
    assert body["elasticity"]["paas"]["sla_breach_hours"] > 0
    # Verify mixed plan <= pure on-demand and <= pure reserved
    assert body["mixed_plan"]["savings_vs_pure_ondemand"] >= 0
    assert body["mixed_plan"]["savings_vs_pure_reserved"] >= 0
    # Break-even series spans 48 months
    assert len(body["break_even"]["series"]) == 48


def test_scenarios_save_fetch_compare_delete():
    p1 = {
        "workload": {
            "name": "Scenario Alpha",
            "users": 100,
            "traffic_curve": [40] * 24,
            "storage_gb": 50,
            "data_out_gb": 100,
            "os_control_needed": False,
            "data_on_campus": False,
        }
    }
    p2 = {
        "workload": {
            "name": "Scenario Beta",
            "users": 1000,
            "traffic_curve": COLLEGE_ERP_CURVE,
            "storage_gb": 250,
            "data_out_gb": 400,
            "os_control_needed": True,
            "data_on_campus": True,
        }
    }
    c1 = client.post("/api/scenarios", json=p1)
    c2 = client.post("/api/scenarios", json=p2)
    assert c1.status_code == 201 and c2.status_code == 201
    id1, id2 = c1.json()["id"], c2.json()["id"]

    fetched = client.get(f"/api/scenarios/{id1}")
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Scenario Alpha"

    cmp_res = client.get(f"/api/scenarios/compare?left_id={id1}&right_id={id2}")
    assert cmp_res.status_code == 200
    assert cmp_res.json()["deltas"]["peak_rps_diff"] > 0

    client.delete(f"/api/scenarios/{id1}")
    client.delete(f"/api/scenarios/{id2}")
