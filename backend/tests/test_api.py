from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient

from main import app, check_and_escalate_overdue
from seed import seed_data

client = TestClient(app)


def setup_function():
    seed_data()


def test_seed_counts():
    ambs = client.get("/ambulances").json()
    hosps = client.get("/hospitals").json()
    assert len(ambs) == 30
    assert len(hosps) == 15


def test_alert_dispatch_and_trauma_gate():
    # Pallikonda PHC (12.9088, 78.9522) has trauma_level="none"
    res = client.post(
        "/alert",
        json={
            "device_id": "DEV-GATE-1",
            "lat": 12.9089,
            "lng": 78.9520,
            "speed_kmh": 88.0,
            "g_force": 8.2,
            "gyro_spike": 310.0,
            "location_name": "NH-48 Pallikonda",
            "highway_km": "KM 142.0",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["assigned_ambulance_id"] is not None
    assert data["assigned_hospital_id"] != "HOSP-PALLIKONDA"
    assert "no trauma capability" in data["selection_reason"]
    assert len(data["event_log"]) >= 4


def test_sms_webhook_valid_and_malformed():
    bad = client.post("/sms-webhook", json={"payload": "BAD|12.9|79.1"})
    assert bad.status_code == 400

    good = client.post(
        "/sms-webhook",
        json={"payload": "GM|12.9185|79.2450|80|7.5|critical|1734600000|DEV-SMS-99"},
    )
    assert good.status_code == 200
    data = good.json()
    assert data["channel"] == "SMS"
    assert data["device_id"] == "DEV-SMS-99"


def test_deduplication_within_60_seconds():
    r1 = client.post(
        "/alert",
        json={
            "device_id": "DEV-DUP-1",
            "lat": 12.92,
            "lng": 79.35,
            "speed_kmh": 75.0,
            "g_force": 6.5,
        },
    )
    assert r1.status_code == 200
    inc_id = r1.json()["id"]

    # SMS copy from same device within 60s should merge
    r2 = client.post(
        "/sms-webhook",
        json={"payload": "GM|12.92|79.35|75|6.5|critical|1734600010|DEV-DUP-1"},
    )
    assert r2.status_code == 200
    assert r2.json()["id"] == inc_id
    stages = [e["stage"] for e in r2.json()["event_log"]]
    assert "duplicate_merged" in stages


def test_auto_escalation_after_20_seconds():
    r1 = client.post(
        "/alert",
        json={
            "device_id": "DEV-ESC-1",
            "lat": 12.92,
            "lng": 79.35,
            "speed_kmh": 82.0,
            "g_force": 7.1,
        },
    )
    inc = r1.json()
    first_amb = inc["assigned_ambulance_id"]

    # Simulate 25 seconds passing without accept
    future = datetime.now(timezone.utc) + timedelta(seconds=25)
    escalations = check_and_escalate_overdue(now=future)
    assert any(e["incident_id"] == inc["id"] for e in escalations)

    updated = client.get(f"/incidents/{inc['id']}").json()
    assert updated["assigned_ambulance_id"] != first_amb
    assert "Auto-escalated" in (updated["escalation_note"] or "")


def test_accept_and_reset():
    r1 = client.post(
        "/alert",
        json={"device_id": "DEV-ACC-1", "lat": 12.92, "lng": 79.35},
    )
    inc_id = r1.json()["id"]
    acc = client.post(f"/incidents/{inc_id}/accept")
    assert acc.status_code == 200
    assert acc.json()["status"] == "En route"
    assert acc.json()["accepted_at"] is not None

    rst = client.post("/reset")
    assert rst.status_code == 200
    assert rst.json()["status"] == "reset"
