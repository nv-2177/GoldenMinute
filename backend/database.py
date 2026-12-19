import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "goldenminute.db"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
    CREATE TABLE IF NOT EXISTS ambulances (
        id TEXT PRIMARY KEY,
        call_sign TEXT NOT NULL,
        driver_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        vehicle_type TEXT NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'available',
        base_location TEXT NOT NULL,
        speed_kmh REAL NOT NULL DEFAULT 65.0
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS hospitals (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        trauma_level TEXT NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        available_beds INTEGER NOT NULL,
        total_beds INTEGER NOT NULL,
        blood_bank TEXT NOT NULL,
        specialties TEXT NOT NULL,
        phone TEXT NOT NULL,
        city TEXT NOT NULL
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS incidents (
        id TEXT PRIMARY KEY,
        device_id TEXT NOT NULL DEFAULT 'DEV-000',
        location_name TEXT NOT NULL,
        highway_km TEXT NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        speed_kmh REAL NOT NULL,
        g_force REAL NOT NULL,
        gyro_spike REAL NOT NULL DEFAULT 180.0,
        severity TEXT NOT NULL,
        severity_score REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'Detected',
        channel TEXT NOT NULL DEFAULT 'Data',
        confirmed INTEGER NOT NULL DEFAULT 1,
        victim_name TEXT,
        blood_group TEXT,
        allergies TEXT,
        emergency_contact TEXT,
        assigned_ambulance_id TEXT,
        assigned_hospital_id TEXT,
        hospital_breakdown TEXT,
        selection_reason TEXT,
        escalation_note TEXT,
        event_log TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        dispatched_at TEXT,
        accepted_at TEXT,
        arrived_at TEXT,
        eta_minutes REAL
    )
    """)

    conn.commit()
    conn.close()
