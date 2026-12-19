import json
import math
from typing import Any


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlng / 2) ** 2
    )
    return 2 * r * math.asin(math.sqrt(a))


def estimate_eta_minutes(distance_km: float, speed_kmh: float = 65.0) -> float:
    return round(max(1.5, (distance_km / max(speed_kmh, 25.0)) * 60.0), 1)


def select_best_ambulance(
    lat: float,
    lng: float,
    ambulances: list[dict[str, Any]],
    exclude_ids: set[str] | None = None,
) -> tuple[dict[str, Any] | None, float]:
    exclude_ids = exclude_ids or set()
    available = [
        a for a in ambulances
        if a["status"] == "available" and a["id"] not in exclude_ids
    ]
    if not available:
        # Fallback to any non-excluded ambulance if all are busy
        available = [a for a in ambulances if a["id"] not in exclude_ids]
    if not available:
        return None, 0.0

    best = min(
        available,
        key=lambda a: haversine_km(lat, lng, a["lat"], a["lng"]),
    )
    dist = haversine_km(lat, lng, best["lat"], best["lng"])
    eta = estimate_eta_minutes(dist, best.get("speed_kmh", 65.0))
    return best, eta


def score_hospitals(
    lat: float,
    lng: float,
    severity: str,
    blood_group: str | None,
    hospitals: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    results = []
    required_specialty = "Polytrauma" if severity == "critical" else "Orthopedics"
    blood_key = blood_group or "O+"

    for h in hospitals:
        dist = haversine_km(lat, lng, h["lat"], h["lng"])
        eta = estimate_eta_minutes(dist, 60.0)

        # Trauma level score (Level 1 = 100, Level 2 = 75, Level 3 = 45)
        trauma_map = {1: 100.0, 2: 75.0, 3: 45.0}
        trauma_score = trauma_map.get(h["trauma_level"], 50.0)
        if severity == "critical" and h["trauma_level"] == 1:
            trauma_score = 100.0
        elif severity == "minor" and h["trauma_level"] == 2:
            trauma_score = 90.0

        # ETA score (closer is better, 0 min -> 100, 45+ min -> 10)
        eta_score = max(10.0, 100.0 - (eta * 2.0))

        # Beds score
        beds = h["available_beds"]
        beds_score = min(100.0, beds * 8.0) if beds > 0 else 0.0

        # Blood availability
        blood_bank = (
            json.loads(h["blood_bank"])
            if isinstance(h["blood_bank"], str)
            else h["blood_bank"]
        )
        units = blood_bank.get(blood_key, blood_bank.get("O-", 0))
        blood_match = f"{units} units ({blood_key})" if units > 0 else f"Low ({blood_key})"
        blood_score = min(100.0, units * 12.0) if units > 0 else 15.0

        # Specialty match
        specialties = (
            json.loads(h["specialties"])
            if isinstance(h["specialties"], str)
            else h["specialties"]
        )
        has_spec = required_specialty in specialties or "Polytrauma" in specialties
        specialty_label = required_specialty if has_spec else (specialties[0] if specialties else "General")
        specialty_score = 100.0 if has_spec else 55.0

        total_score = round(
            0.30 * trauma_score
            + 0.30 * eta_score
            + 0.15 * beds_score
            + 0.15 * blood_score
            + 0.10 * specialty_score,
            1,
        )

        results.append({
            "hospital_id": h["id"],
            "name": h["name"],
            "trauma_level": h["trauma_level"],
            "eta_minutes": eta,
            "available_beds": beds,
            "blood_match": blood_match,
            "specialty_match": specialty_label,
            "score": total_score,
        })

    results.sort(key=lambda x: x["score"], reverse=True)
    return results
