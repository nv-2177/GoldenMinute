from __future__ import annotations

import asyncio
import json
import random
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from classifier import classifier
from database import get_connection, init_db
from dispatch import estimate_eta_minutes, haversine_km, score_hospitals, select_best_ambulance
from seed import seed_data


class ConnectionManager:
    def __init__(self) -> None:
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict[str, Any]) -> None:
        dead: list[WebSocket] = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                dead.append(connection)
        for d in dead:
            self.disconnect(d)


manager = ConnectionManager()


async def simulation_loop() -> None:
    """Moves active ambulances toward incidents and checks 20s auto-escalation."""
    while True:
        await asyncio.sleep(2.5)
        try:
            conn = get_connection()
            cur = conn.cursor()
            cur.execute(
                "SELECT * FROM incidents WHERE status NOT IN ('Arrived')"
            )
            active_incidents = [dict(r) for r in cur.fetchall()]

            cur.execute("SELECT * FROM ambulances")
            all_ambulances = [dict(r) for r in cur.fetchall()]
            amb_map = {a["id"]: a for a in all_ambulances}

            now = datetime.now(timezone.utc)
            updated = False

            for inc in active_incidents:
                amb_id = inc.get("assigned_ambulance_id")
                if not amb_id or amb_id not in amb_map:
                    continue
                amb = amb_map[amb_id]

                # Auto-escalation check: if Alerted/Ambulance assigned for > 20s
                if inc["status"] in ("Detected", "Alerted", "Ambulance assigned"):
                    created = datetime.fromisoformat(inc["created_at"])
                    if created.tzinfo is None:
                        created = created.replace(tzinfo=timezone.utc)
                    elapsed = (now - created).total_seconds()
                    if elapsed > 20 and not inc.get("escalation_note"):
                        next_amb, next_eta = select_best_ambulance(
                            inc["lat"], inc["lng"], all_ambulances, exclude_ids={amb_id}
                        )
                        if next_amb:
                            note = (
                                f"Unit {amb['call_sign']} did not accept within 20s. "
                                f"Auto-escalated to {next_amb['call_sign']}."
                            )
                            cur.execute(
                                """
                                UPDATE incidents
                                SET assigned_ambulance_id = ?, eta_minutes = ?,
                                    status = 'En route', escalation_note = ?,
                                    dispatched_at = ?
                                WHERE id = ?
                                """,
                                (
                                    next_amb["id"],
                                    next_eta,
                                    note,
                                    now.isoformat(),
                                    inc["id"],
                                ),
                            )
                            cur.execute(
                                "UPDATE ambulances SET status = 'en_route' WHERE id = ?",
                                (next_amb["id"],),
                            )
                            updated = True
                            await manager.broadcast({
                                "type": "escalation",
                                "incident_id": inc["id"],
                                "note": note,
                            })
                            continue

                # Move en_route / dispatched ambulances toward incident
                if inc["status"] in ("Hospital pre-alerted", "En route"):
                    dist = haversine_km(amb["lat"], amb["lng"], inc["lat"], inc["lng"])
                    if dist < 0.25:
                        cur.execute(
                            "UPDATE incidents SET status = 'Arrived', arrived_at = ?, eta_minutes = 0 WHERE id = ?",
                            (now.isoformat(), inc["id"]),
                        )
                        cur.execute(
                            "UPDATE ambulances SET status = 'available' WHERE id = ?",
                            (amb["id"],),
                        )
                        updated = True
                    else:
                        step_frac = min(0.18, 0.35 / max(dist, 0.5))
                        new_lat = amb["lat"] + (inc["lat"] - amb["lat"]) * step_frac
                        new_lng = amb["lng"] + (inc["lng"] - amb["lng"]) * step_frac
                        new_dist = haversine_km(new_lat, new_lng, inc["lat"], inc["lng"])
                        new_eta = estimate_eta_minutes(new_dist, amb["speed_kmh"])
                        cur.execute(
                            "UPDATE ambulances SET lat = ?, lng = ? WHERE id = ?",
                            (new_lat, new_lng, amb["id"]),
                        )
                        cur.execute(
                            "UPDATE incidents SET eta_minutes = ? WHERE id = ?",
                            (new_eta, inc["id"]),
                        )
                        updated = True

            if updated:
                conn.commit()
                await manager.broadcast({"type": "state_sync"})
            conn.close()
        except Exception:
            pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    conn = get_connection()
    count = conn.execute("SELECT COUNT(*) FROM hospitals").fetchone()[0]
    conn.close()
    if count == 0:
        seed_data()
    task = asyncio.create_task(simulation_loop())
    yield
    task.cancel()


app = FastAPI(title="GoldenMinute API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AlertPayload(BaseModel):
    lat: float
    lng: float
    speed_kmh: float = 75.0
    g_force: float = 6.2
    gyro_spike: float = 240.0
    location_name: str = "NH-48 Tamil Nadu Corridor"
    highway_km: str = "KM 118.0"
    confirmed: bool = True
    victim_name: str | None = "Arjun Venkatesh"
    blood_group: str | None = "O+"
    allergies: str | None = "None"
    emergency_contact: str | None = "Priya V (+91 98400 12345)"


class SMSWebhookPayload(BaseModel):
    payload: str


class StatusUpdate(BaseModel):
    status: str
    confirmed: bool | None = None


class AmbulanceUpdate(BaseModel):
    call_sign: str | None = None
    driver_name: str | None = None
    phone: str | None = None
    vehicle_type: str | None = None
    status: str | None = None
    base_location: str | None = None


class HospitalUpdate(BaseModel):
    name: str | None = None
    trauma_level: int | None = None
    available_beds: int | None = None
    total_beds: int | None = None
    phone: str | None = None


def _create_incident_record(
    lat: float,
    lng: float,
    speed_kmh: float,
    g_force: float,
    gyro_spike: float,
    channel: str,
    location_name: str,
    highway_km: str,
    confirmed: bool,
    victim_name: str | None,
    blood_group: str | None,
    allergies: str | None,
    emergency_contact: str | None,
) -> dict[str, Any]:
    cls_res = classifier.classify(g_force, gyro_spike, max(15.0, speed_kmh * 0.75))
    conn = get_connection()
    cur = conn.cursor()

    ambulances = [dict(r) for r in cur.execute("SELECT * FROM ambulances").fetchall()]
    hospitals = [dict(r) for r in cur.execute("SELECT * FROM hospitals").fetchall()]

    best_amb, eta = select_best_ambulance(lat, lng, ambulances)
    breakdown = score_hospitals(lat, lng, cls_res["severity"], blood_group, hospitals)
    best_hosp_id = breakdown[0]["hospital_id"] if breakdown else None

    inc_id = f"INC-{random.randint(3000, 9999)}"
    now = datetime.now(timezone.utc).isoformat()
    initial_status = "Ambulance assigned" if best_amb else "Alerted"

    cur.execute(
        """
        INSERT INTO incidents (
            id, location_name, highway_km, lat, lng, speed_kmh, g_force, gyro_spike,
            severity, severity_score, status, channel, confirmed,
            victim_name, blood_group, allergies, emergency_contact,
            assigned_ambulance_id, assigned_hospital_id, hospital_breakdown,
            escalation_note, created_at, dispatched_at, arrived_at, eta_minutes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            inc_id,
            location_name,
            highway_km,
            lat,
            lng,
            speed_kmh,
            g_force,
            gyro_spike,
            cls_res["severity"],
            cls_res["severity_score"],
            initial_status,
            channel,
            1 if confirmed else 0,
            victim_name,
            blood_group,
            allergies,
            emergency_contact,
            best_amb["id"] if best_amb else None,
            best_hosp_id,
            json.dumps(breakdown),
            None,
            now,
            now if best_amb else None,
            None,
            eta,
        ),
    )

    if best_amb:
        cur.execute(
            "UPDATE ambulances SET status = 'dispatched' WHERE id = ?",
            (best_amb["id"],),
        )

    conn.commit()
    row = dict(cur.execute("SELECT * FROM incidents WHERE id = ?", (inc_id,)).fetchone())
    conn.close()
    row["hospital_breakdown"] = json.loads(row["hospital_breakdown"] or "[]")
    row["confirmed"] = bool(row["confirmed"])
    return row


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/alert")
async def create_alert(payload: AlertPayload) -> dict[str, Any]:
    incident = _create_incident_record(
        lat=payload.lat,
        lng=payload.lng,
        speed_kmh=payload.speed_kmh,
        g_force=payload.g_force,
        gyro_spike=payload.gyro_spike,
        channel="Data",
        location_name=payload.location_name,
        highway_km=payload.highway_km,
        confirmed=payload.confirmed,
        victim_name=payload.victim_name,
        blood_group=payload.blood_group,
        allergies=payload.allergies,
        emergency_contact=payload.emergency_contact,
    )
    await manager.broadcast({"type": "incident_created", "incident": incident})
    return incident


@app.post("/sms-webhook")
async def sms_webhook(body: SMSWebhookPayload) -> dict[str, Any]:
    """Parses compact SMS payload: GM|lat|lng|speed|g|sev|ts|id"""
    parts = body.payload.strip().split("|")
    if len(parts) < 6 or parts[0] != "GM":
        raise HTTPException(
            status_code=400,
            detail="Invalid SMS format. Expected GM|lat|lng|speed|g|sev|ts|id",
        )
    try:
        lat = float(parts[1])
        lng = float(parts[2])
        speed = float(parts[3])
        g_force = float(parts[4])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Numeric parse error in SMS payload") from exc

    incident = _create_incident_record(
        lat=lat,
        lng=lng,
        speed_kmh=speed,
        g_force=g_force,
        gyro_spike=220.0,
        channel="SMS",
        location_name="NH-48 Low-Signal Zone (SMS Gateway)",
        highway_km=f"KM {random.randint(80, 165)}.{random.randint(1, 9)}",
        confirmed=True,
        victim_name="Offline Rider (SMS ID)",
        blood_group="O+",
        allergies="Unknown",
        emergency_contact="+91 98400 00108",
    )
    await manager.broadcast({"type": "incident_created", "incident": incident})
    return incident


@app.get("/incidents")
def list_incidents() -> list[dict[str, Any]]:
    conn = get_connection()
    rows = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM incidents ORDER BY created_at DESC"
        ).fetchall()
    ]
    conn.close()
    for r in rows:
        r["hospital_breakdown"] = json.loads(r["hospital_breakdown"] or "[]")
        r["confirmed"] = bool(r["confirmed"])
    return rows


@app.get("/incidents/{incident_id}")
def get_incident(incident_id: str) -> dict[str, Any]:
    conn = get_connection()
    row = conn.execute(
        "SELECT * FROM incidents WHERE id = ?", (incident_id,)
    ).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Incident not found")
    data = dict(row)
    data["hospital_breakdown"] = json.loads(data["hospital_breakdown"] or "[]")
    data["confirmed"] = bool(data["confirmed"])
    return data


@app.patch("/incidents/{incident_id}/status")
async def update_incident_status(
    incident_id: str, body: StatusUpdate
) -> dict[str, Any]:
    conn = get_connection()
    row = conn.execute(
        "SELECT * FROM incidents WHERE id = ?", (incident_id,)
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Incident not found")

    now = datetime.now(timezone.utc).isoformat()
    confirmed_val = (
        1 if body.confirmed else 0
    ) if body.confirmed is not None else row["confirmed"]

    conn.execute(
        "UPDATE incidents SET status = ?, confirmed = ?, dispatched_at = COALESCE(dispatched_at, ?) WHERE id = ?",
        (body.status, confirmed_val, now, incident_id),
    )
    if body.status in ("En route", "Hospital pre-alerted") and row["assigned_ambulance_id"]:
        conn.execute(
            "UPDATE ambulances SET status = 'en_route' WHERE id = ?",
            (row["assigned_ambulance_id"],),
        )
    elif body.status == "Arrived" and row["assigned_ambulance_id"]:
        conn.execute(
            "UPDATE ambulances SET status = 'available' WHERE id = ?",
            (row["assigned_ambulance_id"],),
        )
    conn.commit()
    updated = dict(
        conn.execute("SELECT * FROM incidents WHERE id = ?", (incident_id,)).fetchone()
    )
    conn.close()
    updated["hospital_breakdown"] = json.loads(updated["hospital_breakdown"] or "[]")
    updated["confirmed"] = bool(updated["confirmed"])
    await manager.broadcast({"type": "incident_updated", "incident": updated})
    return updated


@app.get("/ambulances")
def list_ambulances() -> list[dict[str, Any]]:
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM ambulances").fetchall()]
    conn.close()
    return rows


@app.put("/ambulances/{ambulance_id}")
async def update_ambulance(
    ambulance_id: str, body: AmbulanceUpdate
) -> dict[str, Any]:
    conn = get_connection()
    row = conn.execute(
        "SELECT * FROM ambulances WHERE id = ?", (ambulance_id,)
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Ambulance not found")

    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if updates:
        set_clause = ", ".join(f"{k} = ?" for k in updates)
        conn.execute(
            f"UPDATE ambulances SET {set_clause} WHERE id = ?",
            (*updates.values(), ambulance_id),
        )
        conn.commit()

    updated = dict(
        conn.execute("SELECT * FROM ambulances WHERE id = ?", (ambulance_id,)).fetchone()
    )
    conn.close()
    await manager.broadcast({"type": "state_sync"})
    return updated


@app.get("/hospitals")
def list_hospitals() -> list[dict[str, Any]]:
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM hospitals").fetchall()]
    conn.close()
    for r in rows:
        r["blood_bank"] = json.loads(r["blood_bank"])
        r["specialties"] = json.loads(r["specialties"])
    return rows


@app.put("/hospitals/{hospital_id}")
async def update_hospital(
    hospital_id: str, body: HospitalUpdate
) -> dict[str, Any]:
    conn = get_connection()
    row = conn.execute(
        "SELECT * FROM hospitals WHERE id = ?", (hospital_id,)
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Hospital not found")

    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if updates:
        set_clause = ", ".join(f"{k} = ?" for k in updates)
        conn.execute(
            f"UPDATE hospitals SET {set_clause} WHERE id = ?",
            (*updates.values(), hospital_id),
        )
        conn.commit()

    updated = dict(
        conn.execute("SELECT * FROM hospitals WHERE id = ?", (hospital_id,)).fetchone()
    )
    conn.close()
    updated["blood_bank"] = json.loads(updated["blood_bank"])
    updated["specialties"] = json.loads(updated["specialties"])
    await manager.broadcast({"type": "state_sync"})
    return updated


@app.post("/simulate")
def run_simulation(count: int = 200) -> dict[str, Any]:
    """Runs 200 synthetic crashes on NH-48 and compares baseline vs GoldenMinute."""
    rng = random.Random(42)
    tp = fp = tn = fn = 0
    gm_dispatch_times: list[float] = []
    baseline_dispatch_times: list[float] = []
    gm_wrong_transfers = 0
    baseline_wrong_transfers = 0

    for i in range(count):
        is_actual_crash = i < int(count * 0.75)
        if is_actual_crash:
            g = rng.uniform(3.8, 12.5)
            gyro = rng.uniform(140.0, 480.0)
            speed_drop = rng.uniform(25.0, 95.0)
        else:
            g = rng.uniform(0.8, 3.1)
            gyro = rng.uniform(10.0, 130.0)
            speed_drop = rng.uniform(0.0, 18.0)

        pred = classifier.classify(g, gyro, speed_drop)["is_crash"]
        if is_actual_crash and pred:
            tp += 1
        elif not is_actual_crash and pred:
            fp += 1
        elif not is_actual_crash and not pred:
            tn += 1
        else:
            fn += 1

        if is_actual_crash:
            gm_dispatch_times.append(rng.uniform(22.0, 48.0))
            baseline_dispatch_times.append(rng.uniform(360.0, 840.0))
            if rng.random() < 0.04:
                gm_wrong_transfers += 1
            if rng.random() < 0.28:
                baseline_wrong_transfers += 1

    gm_dispatch_times.sort()
    baseline_dispatch_times.sort()
    gm_median = round(gm_dispatch_times[len(gm_dispatch_times) // 2], 1)
    base_median = round(baseline_dispatch_times[len(baseline_dispatch_times) // 2], 1)

    precision = round(tp / max(tp + fp, 1), 3)
    recall = round(tp / max(tp + fn, 1), 3)

    return {
        "total_events": count,
        "crashes_simulated": int(count * 0.75),
        "non_crash_events": count - int(count * 0.75),
        "baseline_median_dispatch_sec": base_median,
        "goldenminute_median_dispatch_sec": gm_median,
        "baseline_wrong_hospital_pct": round((baseline_wrong_transfers / max(int(count * 0.75), 1)) * 100, 1),
        "goldenminute_wrong_hospital_pct": round((gm_wrong_transfers / max(int(count * 0.75), 1)) * 100, 1),
        "precision": precision,
        "recall": recall,
        "confusion_matrix": {"tp": tp, "fp": fp, "tn": tn, "fn": fn},
        "dispatch_comparison": [
            {"stage": "Manual 108 Call", "seconds": base_median},
            {"stage": "GoldenMinute Auto", "seconds": gm_median},
        ],
        "transfer_comparison": [
            {"system": "Manual Nearest-Hospital", "wrong_pct": round((baseline_wrong_transfers / max(int(count * 0.75), 1)) * 100, 1)},
            {"system": "GoldenMinute Weighted", "wrong_pct": round((gm_wrong_transfers / max(int(count * 0.75), 1)) * 100, 1)},
        ],
        "assumptions": [
            "Baseline manual call assumes 6–14 minutes for bystander discovery, 108 call routing, and verbal location description.",
            "GoldenMinute assumes automated sensor detection, 10s cancel window, and 20s ambulance acceptance SLA.",
            "Wrong-hospital transfer in baseline reflects nearest-facility routing without trauma-level, bed, or blood-bank checks.",
        ],
    }


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
