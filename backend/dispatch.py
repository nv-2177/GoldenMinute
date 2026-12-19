import json
import math
from typing import Any

ROAD_FACTOR = 1.25  # Highway winding/detour factor over straight-line Haversine

HOSPITAL_WEIGHTS = {
    "trauma": 0.30,
    "eta": 0.30,
    "beds": 0.15,
    "blood": 0.15,
    "specialty": 0.10,
}

TRAUMA_SCORES = {
    "I": 100.0,
    "II": 80.0,
    "III": 55.0,
    "IV": 35.0,
    "none": 0.0,
}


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


def road_distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    return haversine_km(lat1, lng1, lat2, lng2) * ROAD_FACTOR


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
        available = [a for a in ambulances if a["id"] not in exclude_ids]
    if not available:
        return None, 0.0

    best = min(
        available,
        key=lambda a: road_distance_km(lat, lng, a["lat"], a["lng"]),
    )
    dist = road_distance_km(lat, lng, best["lat"], best["lng"])
    eta = estimate_eta_minutes(dist, best.get("speed_kmh", 65.0))
    return best, eta


def score_hospitals(
    lat: float,
    lng: float,
    severity: str,
    blood_group: str | None,
    hospitals: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], str]:
    results = []
    required_specialty = "Polytrauma" if severity == "critical" else "Orthopedics"
    blood_key = blood_group or "O+"

    for h in hospitals:
        dist = road_distance_km(lat, lng, h["lat"], h["lng"])
        eta = estimate_eta_minutes(dist, 60.0)
        t_level = str(h["trauma_level"])

        # Trauma capability gate
        trauma_capable = t_level != "none"
        trauma_score = TRAUMA_SCORES.get(t_level, 0.0)

        eta_score = max(10.0, 100.0 - (eta * 1.8))
        beds = h["available_beds"]
        beds_score = min(100.0, beds * 8.0) if beds > 0 else 0.0

        blood_bank = (
            json.loads(h["blood_bank"])
            if isinstance(h["blood_bank"], str)
            else h["blood_bank"]
        )
        units = blood_bank.get(blood_key, blood_bank.get("O-", 0))
        blood_match = f"{units} units ({blood_key})" if units > 0 else f"Low ({blood_key})"
        blood_score = min(100.0, units * 12.0) if units > 0 else 15.0

        specialties = (
            json.loads(h["specialties"])
            if isinstance(h["specialties"], str)
            else h["specialties"]
        )
        has_spec = required_specialty in specialties or "Polytrauma" in specialties
        specialty_label = required_specialty if has_spec else (specialties[0] if specialties else "General")
        specialty_score = 100.0 if has_spec else 50.0

        raw_score = (
            HOSPITAL_WEIGHTS["trauma"] * trauma_score
            + HOSPITAL_WEIGHTS["eta"] * eta_score
            + HOSPITAL_WEIGHTS["beds"] * beds_score
            + HOSPITAL_WEIGHTS["blood"] * blood_score
            + HOSPITAL_WEIGHTS["specialty"] * specialty_score
        )
        # Gate: non-trauma hospitals are ranked below trauma-capable facilities
        gated_score = round(raw_score if trauma_capable else raw_score * 0.25, 1)

        results.append({
            "hospital_id": h["id"],
            "name": h["name"],
            "trauma_level": t_level,
            "trauma_capable": trauma_capable,
            "eta_minutes": eta,
            "available_beds": beds,
            "blood_match": blood_match,
            "specialty_match": specialty_label,
            "score": gated_score,
        })

    results.sort(key=lambda x: x["score"], reverse=True)

    reason = "No hospitals available."
    if results:
        winner = results[0]
        nearest = min(results, key=lambda x: x["eta_minutes"])
        if nearest["hospital_id"] != winner["hospital_id"]:
            if not nearest["trauma_capable"]:
                reason = (
                    f"Selected {winner['name']} (Level {winner['trauma_level']}) over nearer "
                    f"{nearest['name']} ({nearest['eta_minutes']}m) because {nearest['name']} has no trauma capability."
                )
            else:
                reason = (
                    f"Selected {winner['name']} (Level {winner['trauma_level']}, score {winner['score']}) "
                    f"over nearer {nearest['name']} (Level {nearest['trauma_level']}, {nearest['eta_minutes']}m) "
                    f"for higher trauma capability and bed/blood readiness."
                )
        else:
            reason = (
                f"Selected {winner['name']} (Level {winner['trauma_level']}, {winner['eta_minutes']}m ETA) "
                f"as the nearest trauma-capable facility."
            )

    return results, reason
