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

    # 30 ambulances along NH-48 / NH-44 Tamil Nadu corridor (Chennai -> Vellore -> Krishnagiri)
    base_points = [
        ("Kanchipuram Toll Plaza, NH-48", 12.8342, 79.7036),
        ("Vellore Bypass, NH-48", 12.9165, 79.1325),
        ("Walajapet Junction, NH-48", 12.9279, 79.3665),
        ("Sriperumbudur SIPCOT, NH-48", 12.9675, 79.9419),
        ("Ambur Bypass, NH-48", 12.7904, 78.7167),
        ("Ranipet Industrial Estate, NH-48", 12.9488, 79.3190),
        ("Pallikonda Toll, NH-48", 12.9090, 78.9515),
        ("Vaniyambadi Junction, NH-48", 12.6819, 78.6209),
        ("Krishnagiri Toll, NH-44", 12.5186, 78.2137),
        ("Arcot Town, NH-48", 12.9060, 79.3195),
        ("Sunguvarchatram, NH-48", 12.9220, 79.8820),
        ("Poonamallee Bypass, NH-48", 13.0473, 80.0945),
        ("Gudiyatham Road, NH-48", 12.9450, 78.8720),
        ("Natrampalli, NH-48", 12.5870, 78.5100),
        ("Bargur, NH-48", 12.5420, 78.3620),
    ]
    drivers = [
        "Karthik Sundaram", "Muthuvel Rajan", "Senthil Kumar", "Aravindhan P",
        "Prakash N", "Dinesh Babu", "Saravanan M", "Vignesh K",
        "Rajeshwaran T", "Manikandan S", "Balamurugan R", "Harishankar V",
        "Muruganandam P", "Sathish Kumar", "Naveen Raj",
    ]
    ambulances = []
    for i in range(30):
        loc_name, lat, lng = base_points[i % len(base_points)]
        offset = (i // len(base_points)) * 0.008
        status = "busy" if i in (4, 11, 19, 25) else ("en_route" if i == 1 else "available")
        vtype = "ALS" if i % 3 != 2 else "BLS"
        ambulances.append((
            f"AMB-TN{i+1:02d}",
            f"108-NH48-{i+1:02d}",
            drivers[i % len(drivers)],
            f"+91 9840{(i % 9)+1} {10000 + i * 317}",
            vtype,
            round(lat + offset, 5),
            round(lng - offset, 5),
            status,
            loc_name,
            64.0 + (i % 5) * 2.0,
        ))

    cur.executemany(
        """
        INSERT INTO ambulances (id, call_sign, driver_name, phone, vehicle_type, lat, lng, status, base_location, speed_kmh)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        ambulances,
    )

    # 15 hospitals with Trauma Levels I-IV and none
    hospitals = [
        ("HOSP-CMC", "Christian Medical College (CMC), Vellore", "I", 12.9246, 79.1350, 14, 120,
         json.dumps({"O+": 18, "O-": 6, "A+": 12, "B+": 15, "AB+": 5}),
         json.dumps(["Polytrauma", "Neurosurgery", "Orthopedics", "Cardiology"]), "+91 416 228 1000", "Vellore"),
        ("HOSP-GVMC", "Government Vellore Medical College Hospital", "I", 12.8855, 79.1202, 9, 85,
         json.dumps({"O+": 12, "O-": 3, "A+": 8, "B+": 11, "AB+": 2}),
         json.dumps(["Polytrauma", "Orthopedics", "General Surgery"]), "+91 416 226 0900", "Adukkamparai"),
        ("HOSP-NARAYANI", "Sri Narayani Hospital & Research Centre", "II", 12.8741, 79.0928, 11, 60,
         json.dumps({"O+": 9, "O-": 2, "A+": 6, "B+": 8, "AB+": 3}),
         json.dumps(["Orthopedics", "Cardiology", "General Surgery"]), "+91 416 220 6300", "Sripuram"),
        ("HOSP-KPMGH", "Kanchipuram District Headquarters Hospital", "II", 12.8385, 79.7010, 7, 45,
         json.dumps({"O+": 7, "O-": 1, "A+": 5, "B+": 6, "AB+": 1}),
         json.dumps(["Orthopedics", "Emergency Medicine"]), "+91 44 2722 2345", "Kanchipuram"),
        ("HOSP-SAVEETHA", "Saveetha Medical College Hospital", "I", 13.0260, 80.0165, 16, 110,
         json.dumps({"O+": 20, "O-": 7, "A+": 14, "B+": 16, "AB+": 6}),
         json.dumps(["Polytrauma", "Neurosurgery", "Orthopedics", "Burn Care"]), "+91 44 6672 6611", "Thandalam"),
        ("HOSP-SRM", "SRM Medical College Hospital", "I", 12.8231, 80.0442, 12, 95,
         json.dumps({"O+": 15, "O-": 4, "A+": 10, "B+": 12, "AB+": 4}),
         json.dumps(["Polytrauma", "Neurosurgery", "Orthopedics"]), "+91 44 4743 2300", "Kattankulathur"),
        ("HOSP-WALAJAGH", "Walajapet Government Hospital", "III", 12.9265, 79.3680, 5, 30,
         json.dumps({"O+": 4, "O-": 1, "A+": 3, "B+": 4, "AB+": 0}),
         json.dumps(["Emergency Medicine", "General Surgery"]), "+91 4172 232 210", "Walajapet"),
        ("HOSP-AMBURGH", "Ambur Government Hospital", "III", 12.7915, 78.7190, 4, 28,
         json.dumps({"O+": 3, "O-": 0, "A+": 2, "B+": 3, "AB+": 1}),
         json.dumps(["Emergency Medicine"]), "+91 4174 242 108", "Ambur"),
        ("HOSP-KRISHGH", "Krishnagiri Government Medical College", "II", 12.5260, 78.2150, 10, 70,
         json.dumps({"O+": 10, "O-": 2, "A+": 7, "B+": 9, "AB+": 2}),
         json.dumps(["Polytrauma", "Orthopedics"]), "+91 4343 236 100", "Krishnagiri"),
        ("HOSP-VANIYGH", "Vaniyambadi Taluk Hospital", "IV", 12.6830, 78.6180, 3, 20,
         json.dumps({"O+": 2, "O-": 0, "A+": 1, "B+": 2, "AB+": 0}),
         json.dumps(["First Aid"]), "+91 4174 222 108", "Vaniyambadi"),
        ("HOSP-PALLIKONDA", "Pallikonda Primary Health Centre", "none", 12.9088, 78.9522, 2, 10,
         json.dumps({"O+": 0, "O-": 0, "A+": 0, "B+": 0, "AB+": 0}),
         json.dumps(["Primary Care"]), "+91 4171 244 100", "Pallikonda"),
        ("HOSP-ARCOTPHC", "Arcot Urban Health Clinic", "none", 12.9055, 79.3180, 2, 8,
         json.dumps({"O+": 0, "O-": 0, "A+": 0, "B+": 0, "AB+": 0}),
         json.dumps(["Primary Care"]), "+91 4172 233 100", "Arcot"),
        ("HOSP-MEENAKSHI", "Meenakshi Medical College, Kanchipuram", "II", 12.8520, 79.6850, 11, 65,
         json.dumps({"O+": 8, "O-": 2, "A+": 6, "B+": 7, "AB+": 2}),
         json.dumps(["Orthopedics", "General Surgery"]), "+91 44 2726 4337", "Kanchipuram"),
        ("HOSP-ACS", "ACS Medical College Hospital", "II", 13.0490, 80.0880, 10, 75,
         json.dumps({"O+": 11, "O-": 3, "A+": 8, "B+": 9, "AB+": 3}),
         json.dumps(["Polytrauma", "Orthopedics"]), "+91 44 2680 1580", "Velappanchavadi"),
        ("HOSP-RANIPET", "Scudder Memorial Hospital, Ranipet", "II", 12.9312, 79.3320, 8, 55,
         json.dumps({"O+": 7, "O-": 2, "A+": 5, "B+": 6, "AB+": 2}),
         json.dumps(["Orthopedics", "General Surgery"]), "+91 4172 272 741", "Ranipet"),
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
            "device_id": "DEV-TN01",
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
            "accepted_at": (now - timedelta(minutes=3, seconds=45)).isoformat(),
            "eta_minutes": 6.5,
        },
        {
            "id": "INC-2042",
            "device_id": "DEV-TN02",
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
            "assigned_ambulance_id": "AMB-TN03",
            "created_at": (now - timedelta(minutes=2, seconds=10)).isoformat(),
            "dispatched_at": (now - timedelta(minutes=1, seconds=48)).isoformat(),
            "accepted_at": (now - timedelta(minutes=1, seconds=40)).isoformat(),
            "eta_minutes": 4.2,
        },
    ]

    for inc in seed_incidents:
        breakdown, reason = score_hospitals(
            inc["lat"], inc["lng"], inc["severity"], inc["blood_group"], hosp_rows
        )
        best_hosp = breakdown[0]["hospital_id"] if breakdown else None
        event_log = [
            {"stage": "detected", "timestamp": inc["created_at"], "detail": f"Impact {inc['g_force']}g"},
            {"stage": "alert_received", "timestamp": inc["created_at"], "detail": f"Channel: {inc['channel']}"},
            {"stage": "ambulance_assigned", "timestamp": inc["dispatched_at"], "detail": f"Unit {inc['assigned_ambulance_id']}"},
            {"stage": "hospital_pre_alerted", "timestamp": inc["dispatched_at"], "detail": reason},
        ]
        cur.execute(
            """
            INSERT INTO incidents (
                id, device_id, location_name, highway_km, lat, lng, speed_kmh, g_force, gyro_spike,
                severity, severity_score, status, channel, confirmed,
                victim_name, blood_group, allergies, emergency_contact,
                assigned_ambulance_id, assigned_hospital_id, hospital_breakdown,
                selection_reason, escalation_note, event_log,
                created_at, dispatched_at, accepted_at, arrived_at, eta_minutes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                inc["id"], inc["device_id"], inc["location_name"], inc["highway_km"],
                inc["lat"], inc["lng"], inc["speed_kmh"], inc["g_force"], inc["gyro_spike"],
                inc["severity"], inc["severity_score"], inc["status"], inc["channel"], inc["confirmed"],
                inc["victim_name"], inc["blood_group"], inc["allergies"], inc["emergency_contact"],
                inc["assigned_ambulance_id"], best_hosp, json.dumps(breakdown),
                reason, None, json.dumps(event_log),
                inc["created_at"], inc["dispatched_at"], inc["accepted_at"], None, inc["eta_minutes"],
            ),
        )

    conn.commit()
    conn.close()
    print("Seeded 30 ambulances and 15 hospitals along NH-48 Tamil Nadu.")


if __name__ == "__main__":
    seed_data()
