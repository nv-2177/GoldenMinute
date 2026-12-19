# GoldenMinute Architecture

```
[Phone PWA (React + TS)]
   |-- On-device ML (modelWeights.json) + 10s cancel alarm
   |-- Data channel (POST /alert, 3s timeout)
   '-- SMS fallback (sms: link / POST /sms-webhook)
          |
          v
[FastAPI Backend + SQLite]
   |-- 60s device_id deduplication
   |-- Road-factor ambulance dispatch + 20s auto-escalation
   |-- Trauma-gated hospital scoring (Level I-IV vs none)
   '-- WebSocket /live
          |
          v
[Responder Dashboard (React + Leaflet + Recharts)]
   |-- Live map, incident queue, "Why this hospital?" breakdown
   '-- Driver view, Hospital pre-alert, Bystander first-aid (EN/TA/HI)
```
