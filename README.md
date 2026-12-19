# GoldenMinute

Emergency crash response platform for Indian highways: cuts impact-to-dispatch time to under 60 seconds, even with weak or no mobile data, and routes victims to trauma-capable hospitals.

## Architecture

```
Phone PWA (React + TS + on-device ML)
   ├── Data (POST /alert, 3s timeout)
   └── SMS Fallback (sms: link / POST /sms-webhook)
          │
          ▼
FastAPI + SQLite + WebSocket (/live)
   ├── 60s device_id deduplication
   ├── Nearest available ambulance (road factor 1.25x) + 20s auto-escalation
   └── Trauma-gated hospital scoring (Level I–IV vs none)
          │
          ▼
Responder Dashboard (React-Leaflet + Recharts)
```

## Quick Start

### One-Command (Docker Compose)
```bash
docker compose up --build
```
Or with `make`:
```bash
make dev
make seed
make test
make simulate
```

### Local Development
1. **Backend**:
   ```bash
   cd backend
   .\.venv\Scripts\python.exe seed.py
   .\.venv\Scripts\uvicorn.exe main:app --reload --port 8000
   ```
2. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### HTTPS Tunnel for Real Phone Testing
DeviceMotion and GPS APIs require HTTPS on mobile browsers. Expose the frontend with Cloudflare Tunnel or ngrok:
```bash
npx cloudflared tunnel --url http://localhost:5173
```

## Replacing Seed Data with Real Data
The 30 ambulances and 15 hospitals in `backend/seed.py` are seeded along **NH-48 (Chennai–Vellore–Krishnagiri)**. For production, replace `seed.py` with live feeds from:
- **108 GVK EMRI / Tamil Nadu Health Systems Project** for real-time ambulance GPS & availability.
- **National Health Authority (ABDM) Health Facility Registry** & state trauma registries for hospital bed counts, blood bank stock, and trauma levels.

## What Is Real vs. Simulated
| Component | Status | Notes |
|---|---|---|
| FastAPI backend, SQLite, WebSockets (`/live`) | Real | Full working API, 60s dedup, 20s escalation |
| Trauma-gated hospital & ambulance dispatch | Real | Configurable weights + road-factor ETA |
| Phone PWA, offline queue, SMS fallback | Real | Works in browser; `sms:` URI opens native SMS app |
| Crash detection ML model (`ml/`) | Synthetic | Trained on physical-range synthetic traces; needs field validation |
| 1,000-crash Monte Carlo (`simulation/`) | Simulated | Modeled baseline vs GoldenMinute comparison |

## Limitations & References
- Synthetic crash traces must be validated against naturalistic Indian highway driving data before field deployment.
- Mortality reduction (12%–18% range) is a conservative modeled estimate based on MoRTH *Road Accidents in India* and published EMS response-time literature (Blackwell & Kaufman, *Acad Emerg Med*; WHO *Prehospital Trauma Care Systems*).
