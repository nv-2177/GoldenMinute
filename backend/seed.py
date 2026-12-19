import json
from datetime import datetime, timedelta, timezone
from database import get_connection, init_db
from dispatch import score_hospitals


def seed_data() -> None:
    init_db()
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("DELETE FROM incidents")
    cur.execute("DELETE FROM ambulances")
    cur.execute("DELETE FROM hospitals")

    ambulances = [
        ("AMB-TN01", "108-KPM-04", "Karthik Sundaram", "+91 98401 11204", "ALS", 12.8342, 79.7036, "available", "Kanchipuram Toll Plaza, NH-48", 68.0),
        ("AMB-TN02", "108-VLR-11", "Muthuvel Rajan", "+91 98402 22311", "ALS", 12.9165, 79.1325, "en_route", "Vellore Bypass, NH-48", 72.0),
        ("AMB-TN03", "108-WLJ-07", "Senthil Kumar", "+91 98403 33407", "BLS", 12.9279, 79.3665, "available", "Walajapet Junction, NH-48", 64.0),
        ("AMB-TN04", "108-SPR-02", "Aravindhan P", "+91 98404 44502", "ALS", 12.9675, 79.9419, "available", "Sriperumbudur SIPCOT, NH-48", 70.0),
        ("AMB-TN05", "108-AMB-09", "Prakash N", "+91 98405 55609", "BLS", 12.7904, 78.7167, "available", "Ambur Bypass, NH-48", 65.0),
        ("AMB-TN06", "108-RNP-03", "Dinesh Babu", "+91 98406 66703", "ALS", 12.9488, 79.3190, "dispatched", "Ranipet Industrial Estate, NH-48", 66.0),
    ]

    cur.executemany(
        """
        INSERT INTO ambulances (id, call_sign, driver_name, phone, vehicle_type, lat, lng, status, base_location, speed_kmh)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        ambulances,
    )

    hospitals = [
        (
            "HOSP-CMC",
            "Christian Medical College (CMC), Vellore",
            1,
            12.9246,
            79.1350,
            14,
            120,
            json.dumps({"O+": 18, "O-": 6, "A+": 12, "B+": 15, "AB+": 5}),
            json.dumps(["Polytrauma", "Neurosurgery", "Orthopedics", "Cardiology"]),
            "+91 416 228 1000",
            "Vellore",
        ),
        (
            "HOSP-GVMC",
            "Government Vellore Medical College Hospital",
            1,
            12.8855,
            79.1202,
            9,
            85,
            json.dumps({"O+": 12, "O-": 3, "A+": 8, "B+": 11, "AB+": 2}),
            json.dumps(["Polytrauma", "Orthopedics", "General Surgery"]),
            "+91 416 226 0900",
            "Adukkamparai, Vellore",
        ),
        (
            "HOSP-NARAYANI",
            "Sri Narayani Hospital & Research Centre",
            2,
            12.8741,
            79.0928,
            11,
            60,
            json.dumps({"O+": 9, "O-": 2, "A+": 6, "B+": 8, "AB+": 3}),
            json.dumps(["Orthopedics", "Cardiology", "General Surgery"]),
            "+91 416 220 6300",
            "Sripuram, Vellore",
        ),
        (
            "HOSP-KPMGH",
            "Kanchipuram District Headquarters Hospital",
            2,
            12.8385,
            79.7010,
            7,
            45,
            json.dumps({"O+": 7, "O-": 1, "A+": 5, "B+": 6, "AB+": 1}),
            json.dumps(["Orthopedics", "Emergency Medicine"]),
            "+91 44 2722 2345",
            "Kanchipuram",
        ),
        (
            "HOSP-SAVEETHA",
            "Saveetha Medical College Hospital",
            1,
            13.0260,
            80.0165,
            16,
            110,
            json.dumps({"O+": 20, "O-": 7, "A+": 14, "B+": 16, "AB+": 6}),
            json.dumps(["Polytrauma", "Neurosurgery", "Orthopedics", "Burn Care"]),
            "+91 44 6672 6611",
            "Thandalam, Chennai",
        ),
    ]

    cur.executemany(
        """
        INSERT INTO hospitals (id, name, trauma_level, lat, lng, available_beds, total_beds, blood_bank, specialties, phone, city)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        hospitals,
    )

    cur.execute("SELECT * FROM hospitals")
    hosp_rows = [dict(r) for r in cur.fetchall()]

    now = datetime.now(timezone.utc)

    seed_incidents = [
        {
            "id": "INC-2041",
            "location_name": "NH-48 near Pallikonda Toll",
            "highway_km": "KM 142.4",
            "lat": 12.9095,
            "lng": 78.9510,
            "speed_kmh": 94.0,
            "g_force": 8.4,
            "gyro_spike": 340.0,
            "severity": "critical",
            "severity_score": 88.5,
            "status": "En route",
            "channel": "Data",
            "confirmed": 1,
            "victim_name": "Raghavan Krishnan",
            "blood_group": "O-",
            "allergies": "Penicillin",
            "emergency_contact": "Meenakshi K (+91 98410 77821)",
            "assigned_ambulance_id": "AMB-TN02",
            "created_at": (now - timedelta(minutes=4, seconds=20)).isoformat(),
            "dispatched_at": (now - timedelta(minutes=3, seconds=52)).isoformat(),
            "eta_minutes": 6.5,
        },
        {
            "id": "INC-2042",
            "location_name": "NH-48 Walajapet Flyover",
            "highway_km": "KM 106.8",
            "lat": 12.9310,
            "lng": 79.3540,
            "speed_kmh": 72.0,
            "g_force": 5.3,
            "gyro_spike": 215.0,
            "severity": "moderate",
            "severity_score": 61.2,
            "status": "Hospital pre-alerted",
            "channel": "SMS",
            "confirmed": 1,
            "victim_name": "Divya Bharathi",
            "blood_group": "B+",
            "allergies": "None",
            "emergency_contact": "Suresh M (+91 94431 55210)",
            "assigned_ambulance_id": "AMB-TN06",
            "created_at": (now - timedelta(minutes=2, seconds=10)).isoformat(),
            "dispatched_at": (now - timedelta(minutes=1, seconds=48)).isoformat(),
            "eta_minutes": 4.2,
        },
        {
            "id": "INC-2043",
            "location_name": "NH-48 Sunguvarchatram",
            "highway_km": "KM 51.2",
            "lat": 12.9225,
            "lng": 79.8820,
            "speed_kmh": 48.0,
            "g_force": 3.9,
            "gyro_spike": 145.0,
            "severity": "minor",
            "severity_score": 38.0,
            "status": "Arrived",
            "channel": "Data",
            "confirmed": 1,
            "victim_name": "Vigneshwaran S",
            "blood_group": "A+",
            "allergies": "Sulfa drugs",
            "emergency_contact": "Lakshmi S (+91 97908 11234)",
            "assigned_ambulance_id": "AMB-TN04",
            "created_at": (now - timedelta(minutes=14)).isoformat(),
            "dispatched_at": (now - timedelta(minutes=13, seconds=30)).isoformat(),
            "arrived_at": (now - timedelta(minutes=5)).isoformat(),
            "eta_minutes": 0.0,
        },
    ]

    for inc in seed_incidents:
        breakdown = score_hospitals(
            inc["lat"], inc["lng"], inc["severity"], inc["blood_group"], hosp_rows
        )
        best_hosp = breakdown[0]["hospital_id"] if breakdown else None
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
                inc["id"],
                inc["location_name"],
                inc["highway_km"],
                inc["lat"],
                inc["lng"],
                inc["speed_kmh"],
                inc["g_force"],
                inc["gyro_spike"],
                inc["severity"],
                inc["severity_score"],
                inc["status"],
                inc["channel"],
                inc["confirmed"],
                inc["victim_name"],
                inc["blood_group"],
                inc["allergies"],
                inc["emergency_contact"],
                inc["assigned_ambulance_id"],
                best_hosp,
                json.dumps(breakdown),
                None,
                inc["created_at"],
                inc.get("dispatched_at"),
                inc.get("arrived_at"),
                inc["eta_minutes"],
            ),
        )

    conn.commit()
    conn.close()
    print("Seeded GoldenMinute database with Tamil Nadu NH-48 data.")


if __name__ == "__main__":
    seed_data()
