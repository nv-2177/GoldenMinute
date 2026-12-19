# GoldenMinute

Emergency crash response platform consisting of a responder dashboard, phone-side crash detection PWA, bystander first-aid view, simulation & analytics, and admin data management.

## Architecture

- **Backend**: FastAPI, SQLite, WebSockets, scikit-learn crash classifier, weighted hospital & ambulance dispatch engine.
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, React-Leaflet (OpenStreetMap), Recharts, Lucide icons.
- **Geography**: Seeded with realistic ambulance bases, trauma hospitals, and highway incidents along the **NH-48 / NH-44 Chennai–Vellore–Krishnagiri** national highway corridor in Tamil Nadu.

## Quick Start

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
