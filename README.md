# GoldenMinute

**From impact to the right ambulance in under 60 seconds.**

GoldenMinute is an emergency crash response platform built for Indian national highways. It turns a commuter's smartphone into an automatic crash sensor, delivers alerts over cellular data or SMS (for dead zones), dispatches the nearest available 108 ambulance with a 20-second acceptance SLA, and routes victims to a **trauma-capable** hospital instead of the nearest clinic.

---

## 1. The Problem

National highway crashes in India suffer from two critical delays: late reporting and wrong-hospital routing.

| Indicator | Value | Source |
|---|---|---|
| Deaths per 100 accidents | **21.6 to 36.3** | MoRTH, *Road Accidents in India* |
| Fatalities on rural roads | **70.8%** | MoRTH |
| Deaths on national highways | **36.6%** | MoRTH |
| Victims aged 18–45 years | **66.1%** | MoRTH |

Seed corridor: **NH-48 Tamil Nadu (Chennai – Vellore – Krishnagiri)** with **30 ambulances** and **15 hospitals** (Trauma Levels I–IV and non-trauma PHCs).

---

## 2. Architecture

```text
+----------------------------------+
|     Phone PWA (React + TS)       |
|  - On-device ML crash detector   |
|  - 10s cancel countdown + alarm  |
|  - Local Medical ID & GPS cache  |
|  - Offline retry queue           |
+----------------+-----------------+
                 |
   Data (3s timeout)        SMS Fallback (sms: link / webhook)
   POST /alert              GM|lat|lng|speed|g|sev|ts|deviceId
                 |                 |
                 +--------+--------+
                          |
                          v
+----------------------------------+
|   FastAPI Backend + SQLite       |
|  - 60s device_id deduplication   |
|  - Road-factor (1.25x) ETA       |
|  - Trauma-gated hospital scoring |
|  - 20s auto-escalation           |
|  - Full event log per stage      |
|  - WebSocket /live               |
+----------------+-----------------+
                 |
                 v
+----------------------------------+
|  Responder Dashboard (React)     |
|  - 3-column fixed view (1440x900)|
|  - OpenStreetMap (no API key)    |
|  - Driver view & Hospital alert  |
|  - Bystander page (EN / TA / HI) |
|  - Impact & Pilot/Cost pages     |
+----------------------------------+
```

---

## 3. Quick Start

### Option A: Local Development (No Docker Required)

**Requirements:** Python 3.11+ and Node.js 18+

**Terminal 1 — Backend (FastAPI + SQLite)**
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend (React + Vite)**
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Option B: Docker Compose (Optional)

```bash
docker compose up --build
```

### Makefile Shortcuts

```bash
make dev       # Run with Docker Compose
make seed      # Reset & seed 30 ambulances + 15 hospitals
make test      # Run backend pytest suite + frontend production build
make simulate  # Run 1,000-crash Monte Carlo simulation
```

### Real Phone Testing (HTTPS Tunnel)

Mobile browsers require HTTPS for sensor and GPS APIs:
```bash
npx cloudflared tunnel --url http://localhost:5173
```
Open the generated `https://...` URL on your phone and go to `/phone`.

---

## 4. Key Features & Pages

| Route | Purpose |
|---|---|
| `/` | Landing page: problem stats, 4-step flow, links to dashboard & phone PWA. |
| `/dashboard` | Responder console: incident queue, live OpenStreetMap, tabs (`Overview`, `Hospital scoring`, `Medical ID`, `Timeline`), driver view with **Accept Dispatch**, hospital pre-alert, and **Demo mode** toggle. |
| `/phone` | Mobile-first PWA: sensor onboarding, live readout, scenario/trace replay, 10s audio/vibration cancel countdown, Data → SMS fallback, offline queue, Medical ID, EN/TA/HI switch. |
| `/bystander/:id` | Shareable bystander link with location, ambulance ETA, and first-aid steps in English, Tamil, and Hindi. |
| `/simulation` | Interactive 200-crash corridor simulation comparing dispatch time and wrong-hospital transfer rate. |
| `/impact` | 1,000-crash Monte Carlo results (`simulation/results.json`), sensitivity analysis, and conservative 12%–18% mortality-reduction estimate. |
| `/readiness` | NH-48 pilot plan (108/112 ERSS integration), editable cost model, scalability notes, and privacy controls. |
| `/admin` | Editable tables for ambulance status and hospital bed capacity. |

---

## 5. Backend API & Dispatch Logic

| Endpoint | Method | Description |
|---|---|---|
| `/alert` | `POST` | Submit a crash alert over the Data channel (60s dedup by `device_id`). |
| `/sms-webhook` | `POST` | Parse compact SMS payload `GM\|lat\|lng\|speed\|g\|severity\|ts\|deviceId`. |
| `/incidents` | `GET` | List all incidents with full `event_log` and `hospital_breakdown`. |
| `/incidents/{id}/accept` | `POST` | Accept dispatch (stops 20s auto-escalation timer). |
| `/incidents/{id}/status` | `PATCH` | Advance incident stage (`Detected` → `Arrived`). |
| `/ambulances` | `GET` / `PUT` | List or update ambulance units. |
| `/hospitals` | `GET` / `PUT` | List or update hospital capacity. |
| `/simulate` | `POST` | Run synthetic dispatch simulation. |
| `/reset` | `POST` | Reset database to initial NH-48 seed state. |
| `/live` | `WS` | Live WebSocket updates (ambulance movement, escalations, new alerts). |

**Hospital Scoring Formula:**
- **Trauma capability gate first:** Facilities with `trauma_level = "none"` are gated to 25% of their raw score so they never beat a trauma-capable hospital, even if closer.
- **Weighted score:** Trauma level (30%) + ETA with 1.25x road factor (30%) + available beds (15%) + blood bank match (15%) + specialty match (10%).
- Every incident includes a plain-language `selection_reason`, e.g., *"Selected CMC Vellore (Level I) over nearer Pallikonda PHC because Pallikonda PHC has no trauma capability."*

---

## 6. Testing & Demo Script

### Run Automated Tests
```bash
cd backend
python -m pytest -v
```
Covers: seed counts (30 ambulances, 15 hospitals), trauma capability gate, valid & malformed SMS parsing, 60-second deduplication, 20-second auto-escalation, accept, and reset.

### Run the Live Demo Script
With the backend running on port `8000`:
```bash
bash scripts/demo.sh
```
This resets the database, fires a Data-channel crash alert near Pallikonda Toll, and fires an SMS-webhook alert in a low-signal zone.

### Run the Load Test
```bash
locust -f scripts/locustfile.py --host=http://localhost:8000
```

---

## 7. What Is Real vs. Simulated

| Component | Status | Notes |
|---|---|---|
| FastAPI backend, SQLite, WebSockets (`/live`) | **Real** | Working API with 60s dedup and 20s escalation |
| Trauma-gated hospital & ambulance dispatch | **Real** | Configurable weights + 1.25x road factor ETA |
| Phone PWA, offline queue, `sms:` fallback | **Real** | Works in browser; `sms:` opens native SMS app |
| OpenStreetMap live map | **Real** | Free OSM tiles, no API key required |
| Crash detection ML model (`ml/`) | **Synthetic** | Trained on physical-range synthetic traces; needs field validation |
| 1,000-crash Monte Carlo (`simulation/`) | **Simulated** | Modeled baseline vs. GoldenMinute comparison |

---

## 8. Replacing Seed Data with Real Data

To move from the NH-48 seed dataset (`backend/seed.py`) to live production data:
- **Ambulances:** Connect live GPS and availability feeds from **108 GVK EMRI / Tamil Nadu Health Systems Project**.
- **Hospitals:** Pull facility profiles, trauma levels, and capacity from the **National Health Authority (ABDM) Health Facility Registry** and state trauma registries.

---

## 9. Privacy, Safety & Limitations

- **On-device processing:** Continuous sensor readings never leave the phone.
- **Data minimization:** Victim Medical ID is stored locally and transmitted only after the 10-second cancel window expires on a confirmed crash.
- **Retention:** Incident telemetry auto-purges after 30 days under the pilot policy.
- **Limitations:** The crash classifier is trained on synthetic data and must be recalibrated with 500+ hours of naturalistic Indian highway driving and controlled drop tests before field deployment. The **12%–18%** mortality-reduction figure is a conservative modeled range, not a guaranteed outcome.

---

## 10. Project Structure

```text
GoldenMinute/
├── backend/        # FastAPI app, SQLite DB, dispatch engine, seed, pytest suite, Dockerfile
├── frontend/       # React + Vite + TypeScript + Tailwind + Leaflet PWA, Dockerfile
├── ml/             # Synthetic data generator, trainer, evaluator, exported JSON weights
├── simulation/     # 1,000-crash Monte Carlo script and results.json
├── traces/         # Sample crash & hard-negative sensor traces for replay
├── scripts/        # demo.sh and Locust load test (locustfile.py)
├── docs/           # PITCH.md, ARCHITECTURE.md, IMPACT_METHODOLOGY.md, DEMO_SCRIPT.md
├── .github/        # CI workflow (pytest + frontend build)
├── docker-compose.yml
└── Makefile
```

---

## 11. References

- Ministry of Road Transport and Highways (MoRTH), *Road Accidents in India* (annual report).
- Blackwell, T. H., & Kaufman, J. S., *Response time effectiveness: comparison of response time and survival in an urban emergency medical services system*, Academic Emergency Medicine.
- World Health Organization (WHO), *Prehospital Trauma Care Systems*.
