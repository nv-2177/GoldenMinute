import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Ambulance as AmbulanceIcon,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  HeartPulse,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { api, WS_URL } from '../api';
import { LiveMap } from '../components/LiveMap';
import { ChannelBadge, SeverityChip } from '../components/StatusBadge';
import type { Ambulance, Hospital, Incident, IncidentStatus } from '../types';

const STATUS_STEPS: IncidentStatus[] = [
  'Detected',
  'Alerted',
  'Ambulance assigned',
  'Hospital pre-alerted',
  'En route',
  'Arrived',
];

function formatElapsed(iso: string, nowMs: number): string {
  const diff = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  const mins = Math.floor(diff / 60);
  const secs = diff % 60;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export function DashboardPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [demoMode, setDemoMode] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [incData, ambData, hospData] = await Promise.all([
        api.getIncidents(),
        api.getAmbulances(),
        api.getHospitals(),
      ]);
      setIncidents(incData);
      setAmbulances(ambData);
      setHospitals(hospData);
      setSelectedId((prev) => prev ?? incData[0]?.id ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    const poll = setInterval(fetchAll, 5000);

    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(WS_URL);
      ws.onmessage = () => {
        fetchAll();
      };
    } catch {
      // Fallback to polling
    }

    return () => {
      clearInterval(timer);
      clearInterval(poll);
      ws?.close();
    };
  }, [fetchAll]);

  const selected = useMemo(
    () => incidents.find((i) => i.id === selectedId) ?? incidents[0] ?? null,
    [incidents, selectedId]
  );

  const assignedAmb = selected?.assigned_ambulance_id
    ? ambulances.find((a) => a.id === selected.assigned_ambulance_id)
    : null;
  const assignedHosp = selected?.assigned_hospital_id
    ? hospitals.find((h) => h.id === selected.assigned_hospital_id)
    : null;

  const advanceStatus = async () => {
    if (!selected) return;
    const idx = STATUS_STEPS.indexOf(selected.status);
    if (idx < 0 || idx >= STATUS_STEPS.length - 1) return;
    const nextStatus = STATUS_STEPS[idx + 1];
    await api.updateIncidentStatus(selected.id, nextStatus, true);
    fetchAll();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-[#E7E2DA] bg-white p-8 text-center shadow-card">
          <RefreshCw className="mx-auto h-6 w-6 animate-spin text-[#3E7C78]" />
          <p className="mt-3 text-sm text-[#5B6575]">Loading live NH-48 responder feed...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-[#ECC8C3] bg-[#F8E1DE] p-6 text-[#7D2922]">
          <p className="font-semibold">Unable to connect to GoldenMinute backend</p>
          <p className="mt-1 text-sm">{error}</p>
          <button
            type="button"
            onClick={fetchAll}
            className="mt-4 rounded-lg bg-[#3E7C78] px-4 py-2 text-xs font-medium text-white"
          >
            Retry connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2B3340]">
            Responder Dashboard
          </h1>
          <p className="text-sm text-[#5B6575]">
            Live NH-48 Tamil Nadu incident queue, ambulance telemetry, and trauma routing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDemoMode(!demoMode)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              demoMode
                ? 'border-[#3E7C78] bg-[#3E7C78] text-white'
                : 'border-[#E7E2DA] bg-white text-[#2B3340] hover:bg-[#FAF8F5]'
            }`}
          >
            {demoMode ? 'Demo Mode: ON' : 'Demo Mode'}
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-[#DCEBE0] px-3 py-1 text-xs font-medium text-[#244E3D]">
            <span className="h-2 w-2 rounded-full bg-[#3E7C78]" />
            {incidents.length} Active Incidents
          </span>
        </div>
      </div>

      {demoMode && selected && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C6DEC9] bg-[#DCEBE0] p-4 text-[#2B3340]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#244E3D]">
              Demo Recording Guide
            </p>
            <p className="mt-0.5 text-sm">
              1. Trigger crash in Phone Demo → 2. Show Data/SMS badge &amp; trauma gate reason → 3. Click Accept Dispatch.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-[#244E3D]">Elapsed Since Impact</span>
            <p className="font-display text-3xl font-bold text-[#2B3340]">
              {formatElapsed(selected.created_at, nowMs)}
            </p>
          </div>
        </div>
      )}

      {incidents.length === 0 ? (
        <div className="rounded-xl border border-[#E7E2DA] bg-white p-10 text-center shadow-card">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#3E7C78]" />
          <p className="mt-3 font-medium text-[#2B3340]">No active incidents</p>
          <p className="mt-1 text-sm text-[#5B6575]">
            Use the Phone Demo to trigger a test crash alert.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Incident List */}
          <aside className="space-y-3 lg:col-span-3">
            {incidents.map((inc) => {
              const isSelected = selected?.id === inc.id;
              return (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => setSelectedId(inc.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors shadow-card ${
                    isSelected
                      ? 'border-[#3E7C78] bg-white ring-1 ring-[#3E7C78]'
                      : 'border-[#E7E2DA] bg-white hover:bg-[#FAF8F5]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#2B3340]">
                      {inc.id}
                    </span>
                    <SeverityChip severity={inc.severity} />
                  </div>
                  <p className="mt-2 text-sm font-medium text-[#2B3340]">
                    {inc.location_name}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-xs text-[#5B6575]">
                    <ChannelBadge channel={inc.channel} />
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatElapsed(inc.created_at, nowMs)}
                    </span>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Center: Live Map */}
          <div className="lg:col-span-5">
            <LiveMap
              incidents={incidents}
              ambulances={ambulances}
              hospitals={hospitals}
              selectedIncident={selected}
              onSelectIncident={(inc) => setSelectedId(inc.id)}
            />
          </div>

          {/* Right: Incident Detail Panel */}
          <section className="space-y-4 lg:col-span-4">
            {selected && (
              <>
                <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-[#2B3340]">
                          {selected.id}
                        </h2>
                        <SeverityChip severity={selected.severity} />
                        <ChannelBadge channel={selected.channel} />
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#5B6575]">
                        <MapPin className="h-3.5 w-3.5" />
                        {selected.location_name} ({selected.highway_km})
                      </p>
                    </div>
                    <Link
                      to={`/bystander/${selected.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-medium text-[#2B3340] hover:bg-[#F2EFE9]"
                    >
                      Bystander
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  {selected.escalation_note && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#EFE0A8] bg-[#FBF0CC] p-3 text-xs text-[#664D03]">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{selected.escalation_note}</span>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg bg-[#FAF8F5] p-2.5">
                      <span className="text-[#5B6575]">Coordinates</span>
                      <p className="mt-0.5 font-medium text-[#2B3340]">
                        {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAF8F5] p-2.5">
                      <span className="text-[#5B6575]">Speed / Impact</span>
                      <p className="mt-0.5 font-medium text-[#2B3340]">
                        {selected.speed_kmh} km/h • {selected.g_force.toFixed(1)}g
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAF8F5] p-2.5">
                      <span className="text-[#5B6575]">Severity Score</span>
                      <p className="mt-0.5 font-medium text-[#2B3340]">
                        {selected.severity_score} / 100
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAF8F5] p-2.5">
                      <span className="text-[#5B6575]">Elapsed / ETA</span>
                      <p className="mt-0.5 font-medium text-[#2B3340]">
                        {formatElapsed(selected.created_at, nowMs)} •{' '}
                        {selected.eta_minutes ? `${selected.eta_minutes}m` : 'Arrived'}
                      </p>
                    </div>
                  </div>

                  {/* Status Stepper */}
                  <div className="mt-4 border-t border-[#E7E2DA] pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#2B3340]">
                        Response Status
                      </span>
                      {selected.status !== 'Arrived' && (
                        <button
                          type="button"
                          onClick={advanceStatus}
                          className="rounded-lg bg-[#3E7C78] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#336864]"
                        >
                          Advance step
                        </button>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      {STATUS_STEPS.map((step, i) => {
                        const currentIdx = STATUS_STEPS.indexOf(selected.status);
                        const done = i <= currentIdx;
                        return (
                          <div
                            key={step}
                            className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                              done
                                ? 'border-[#C6DEC9] bg-[#DCEBE0] text-[#244E3D]'
                                : 'border-[#E7E2DA] bg-[#FAF8F5] text-[#5B6575]'
                            }`}
                          >
                            {step}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Victim Medical ID (only when confirmed) */}
                {selected.confirmed && (
                  <div className="rounded-xl border border-[#E7E2DA] bg-white p-4 shadow-card">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#2B3340]">
                      <HeartPulse className="h-4 w-4 text-[#3E7C78]" />
                      Victim Medical ID (Confirmed Crash)
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[#5B6575]">Name:</span>{' '}
                        <span className="font-medium text-[#2B3340]">
                          {selected.victim_name || 'Unknown'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5B6575]">Blood Group:</span>{' '}
                        <span className="font-semibold text-[#7D2922]">
                          {selected.blood_group || 'Unknown'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5B6575]">Allergies:</span>{' '}
                        <span className="font-medium text-[#2B3340]">
                          {selected.allergies || 'None'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5B6575]">ICE:</span>{' '}
                        <span className="font-medium text-[#2B3340]">
                          {selected.emergency_contact || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Assigned Ambulance (Driver View) & Hospital (Pre-Alert Panel) */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#E7E2DA] bg-white p-3.5 shadow-card">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2B3340]">
                      <AmbulanceIcon className="h-4 w-4 text-[#2B5B84]" />
                      Driver View
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-[#2B3340]">
                      {assignedAmb ? assignedAmb.call_sign : 'Assigning...'}
                    </p>
                    <p className="text-[11px] text-[#5B6575]">
                      {assignedAmb ? `${assignedAmb.driver_name} (${assignedAmb.vehicle_type})` : ''}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {selected.status === 'Ambulance assigned' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.acceptIncident(selected.id);
                            fetchAll();
                          }}
                          className="rounded-md bg-[#3E7C78] px-2 py-1 text-[11px] font-medium text-white"
                        >
                          Accept Dispatch
                        </button>
                      )}
                      <a
                        href={`https://www.openstreetmap.org/directions?from=${assignedAmb?.lat ?? 12.91},${assignedAmb?.lng ?? 79.13}&to=${selected.lat},${selected.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md border border-[#E7E2DA] bg-[#FAF8F5] px-2 py-1 text-[11px] font-medium text-[#2B3340]"
                      >
                        Navigate
                      </a>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E7E2DA] bg-white p-3.5 shadow-card">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2B3340]">
                      <Building2 className="h-4 w-4 text-[#3E7C78]" />
                      Hospital Pre-Alert
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-[#2B3340] line-clamp-1">
                      {assignedHosp ? assignedHosp.name : 'Scoring...'}
                    </p>
                    <p className="text-[11px] text-[#5B6575]">
                      {assignedHosp ? `Level ${assignedHosp.trauma_level} • ${assignedHosp.available_beds} beds` : ''}
                    </p>
                    <span className="mt-2 inline-block rounded bg-[#DCEBE0] px-2 py-0.5 text-[10px] font-medium text-[#244E3D]">
                      Trauma Team Notified
                    </span>
                  </div>
                </div>

                {/* Why this hospital? Breakdown Table */}
                <div className="rounded-xl border border-[#E7E2DA] bg-white p-4 shadow-card">
                  <h3 className="text-xs font-semibold text-[#2B3340]">
                    Why this hospital?
                  </h3>
                  {selected.selection_reason && (
                    <p className="mt-1.5 rounded-lg bg-[#FAF8F5] p-2 text-[11px] text-[#2B3340]">
                      {selected.selection_reason}
                    </p>
                  )}
                  <div className="mt-2.5 overflow-x-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-[#E7E2DA] text-[#5B6575]">
                          <th className="pb-1.5 font-medium">Hospital</th>
                          <th className="pb-1.5 font-medium">Lvl</th>
                          <th className="pb-1.5 font-medium">ETA</th>
                          <th className="pb-1.5 font-medium">Beds</th>
                          <th className="pb-1.5 font-medium">Blood</th>
                          <th className="pb-1.5 font-medium">Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7E2DA]">
                        {selected.hospital_breakdown.slice(0, 4).map((row, idx) => (
                          <tr
                            key={row.hospital_id}
                            className={idx === 0 ? 'bg-[#DCEBE0]/40 font-medium text-[#2B3340]' : ''}
                          >
                            <td className="py-1.5 pr-2 max-w-[110px] truncate">
                              {row.name}
                            </td>
                            <td className="py-1.5 pr-2">L{row.trauma_level}</td>
                            <td className="py-1.5 pr-2">{row.eta_minutes}m</td>
                            <td className="py-1.5 pr-2">{row.available_beds}</td>
                            <td className="py-1.5 pr-2">{row.blood_match}</td>
                            <td className="py-1.5 font-semibold">{row.score}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
