import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export function ReadinessPage() {
  const [smsCostInr, setSmsCostInr] = useState(0.25);
  const [hostingInr, setHostingInr] = useState(4500);
  const [usersCount, setUsersCount] = useState(1000);
  const [alertsPer1k, setAlertsPer1k] = useState(12);

  const monthlySms = Math.round(usersCount / 1000 * alertsPer1k * smsCostInr);
  const totalMonthly = hostingInr + monthlySms;
  const pilotTotal12m = totalMonthly * 12 + 35000;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2B3340]">
          Pilot Readiness, Cost &amp; Scalability
        </h1>
        <p className="mt-1 text-sm text-[#5B6575]">
          Deployment plan for 108/112 ERSS integration on NH-48, unit economics, and privacy controls.
        </p>
      </div>

      {/* Pilot Plan */}
      <section className="rounded-xl border border-[#E7E2DA] bg-white p-6 shadow-card">
        <h2 className="font-display text-lg font-bold text-[#2B3340]">
          1. NH-48 Pilot Plan (Chennai – Vellore – Krishnagiri)
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs text-[#5B6575]">
          <div className="rounded-xl bg-[#FAF8F5] p-4">
            <p className="font-semibold text-[#2B3340]">Months 1–3: Shadow Integration</p>
            <p className="mt-1">Connect 108/112 ERSS control room in Vellore; onboard 15 hospitals for bed/blood updates.</p>
          </div>
          <div className="rounded-xl bg-[#FAF8F5] p-4">
            <p className="font-semibold text-[#2B3340]">Months 4–6: Live Corridor Trial</p>
            <p className="mt-1">1,000+ highway commuters &amp; fleet drivers; measure alert-to-dispatch SLA (&lt;60s).</p>
          </div>
          <div className="rounded-xl bg-[#FAF8F5] p-4">
            <p className="font-semibold text-[#2B3340]">Months 7–12: State Scale-Up</p>
            <p className="mt-1">Expand to NH-44 &amp; NH-38; evaluate wrong-hospital transfer reduction.</p>
          </div>
        </div>
      </section>

      {/* Cost Calculator */}
      <section className="rounded-xl border border-[#E7E2DA] bg-white p-6 shadow-card">
        <h2 className="font-display text-lg font-bold text-[#2B3340]">
          2. Cost Model (Editable Assumptions)
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4 text-xs">
          <label className="block">
            <span className="text-[#5B6575]">Per-alert SMS (INR)</span>
            <input
              type="number"
              step="0.05"
              value={smsCostInr}
              onChange={(e) => setSmsCostInr(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-[#2B3340]"
            />
          </label>
          <label className="block">
            <span className="text-[#5B6575]">Monthly Hosting (INR)</span>
            <input
              type="number"
              value={hostingInr}
              onChange={(e) => setHostingInr(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-[#2B3340]"
            />
          </label>
          <label className="block">
            <span className="text-[#5B6575]">Active Users</span>
            <input
              type="number"
              value={usersCount}
              onChange={(e) => setUsersCount(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-[#2B3340]"
            />
          </label>
          <label className="block">
            <span className="text-[#5B6575]">Alerts / 1,000 users / mo</span>
            <input
              type="number"
              value={alertsPer1k}
              onChange={(e) => setAlertsPer1k(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-[#2B3340]"
            />
          </label>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3 text-sm">
          <div className="rounded-xl bg-[#DCEBE0] p-4">
            <span className="text-xs text-[#244E3D]">Monthly Operating Cost</span>
            <p className="mt-1 font-display text-xl font-bold text-[#2B3340]">₹{totalMonthly.toLocaleString()}</p>
          </div>
          <div className="rounded-xl bg-[#DDEAF6] p-4">
            <span className="text-xs text-[#244666]">Cost per 1,000 Users / Mo</span>
            <p className="mt-1 font-display text-xl font-bold text-[#2B3340]">
              ₹{Math.round((totalMonthly / Math.max(usersCount, 1)) * 1000).toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl bg-[#E8E3F4] p-4">
            <span className="text-xs text-[#3F3363]">12-Month Pilot Budget</span>
            <p className="mt-1 font-display text-xl font-bold text-[#2B3340]">₹{pilotTotal12m.toLocaleString()}</p>
          </div>
        </div>
      </section>

      {/* Scalability & Privacy */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E7E2DA] bg-white p-6 shadow-card">
          <h2 className="font-display text-lg font-bold text-[#2B3340]">
            3. Scalability &amp; Load Testing
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[#5B6575]">
            <li>• Stateless FastAPI workers behind a load balancer; SQLite swaps to PostgreSQL/PostGIS for multi-state scale.</li>
            <li>• On-device ML inference (~400 bytes of JSON weights) runs on low-end Android Chrome with zero server GPU cost.</li>
            <li>• Locust load test (`scripts/locustfile.py`) targets 500 concurrent `/alert` requests with &lt;150ms median latency.</li>
          </ul>
        </section>

        <section className="rounded-xl border border-[#E7E2DA] bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#2B3340]">
            <ShieldCheck className="h-5 w-5 text-[#3E7C78]" />
            4. Privacy &amp; Safety Controls
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[#5B6575]">
            <li>• Continuous sensor data never leaves the phone; only confirmed crash events transmit coordinates.</li>
            <li>• Medical ID is stored locally and shared only after the 10-second cancel window expires.</li>
            <li>• Incident telemetry auto-purges after 30 days per data-minimization policy.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
