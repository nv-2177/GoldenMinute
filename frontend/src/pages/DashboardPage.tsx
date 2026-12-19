import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Ambulance as AmbulanceIcon,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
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

type DetailTab = 'overview' | 'scoring' | 'medical' | 'timeline';
type MobileTab = 'list' | 'map' | 'detail';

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
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [mobileTab, setMobileTab] = useState<MobileTab>('list');
  const [demoMode, setDemoMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());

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
      setError(err instanceof Error ? err.message : 'Connection failed');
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
      ws.onmessage = () => fetchAll();
    } catch {
      // Polling fallback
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
    if (selected.status === 'Ambulance assigned') {
      await api.acceptIncident(selected.id);
      fetchAll();
      return;
    }
    const idx = STATUS_STEPS.indexOf(selected.status);
    if (idx >= 0 && idx < STATUS_STEPS.length - 1) {
      await api.updateIncidentStatus(selected.id, STATUS_STEPS[idx + 1], true);
      fetchAll();
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] p-6">
        <div className="flex flex-col items-center justify-center rounded-[10px] border border-[#DFE5EA] bg-white p-10">
          <RefreshCw size={18} strokeWidth={1.5} className="animate-spin text-[#2F6F8F]" />
          <p className="mt-2 text-[13px] text-[#566170]">Loading incidents</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[1200px] p-6">
        <div className="flex items-center justify-between rounded-[10px] border border-[#FBE4E1] bg-[#FBE4E1] p-4 text-[#C8453B]">
          <span className="flex items-center gap-2 text-[13px] font-medium">
            <AlertCircle size={18} strokeWidth={1.5} />
            {error}
          </span>
          <button
            type="button"
            onClick={fetchAll}
            className="rounded-[10px] bg-[#2F6F8F] px-3 py-1.5 text-[13px] font-medium text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-4">
      {/* Header bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[20px] font-semibold text-[#1F2A37]">Responder Dashboard</h1>
          <span className="rounded-full bg-[#E1F2E8] px-2.5 py-0.5 text-[12px] font-medium text-[#3D8A5F]">
            {incidents.length} active
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDemoMode(!demoMode)}
            className={`rounded-[10px] border px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
              demoMode
                ? 'border-[#2F6F8F] bg-[#E3EFF6] text-[#2F6F8F]'
                : 'border-[#DFE5EA] bg-white text-[#566170]'
            }`}
          >
            Demo mode
          </button>
          {demoMode && selected && (
            <span className="rounded-[10px] bg-[#E3EFF6] px-3 py-1.5 text-[14px] font-semibold text-[#2F6F8F]">
              {formatElapsed(selected.created_at, nowMs)}
            </span>
          )}
        </div>
      </div>

      {/* Mobile/Tablet View Switcher */}
      <div className="mb-3 flex gap-1 rounded-[10px] border border-[#DFE5EA] bg-white p-1 lg:hidden">
        {(['list', 'map', 'detail'] as MobileTab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setMobileTab(t)}
            className={`flex-1 rounded-[8px] py-1.5 text-[13px] font-medium capitalize ${
              mobileTab === t ? 'bg-[#E3EFF6] text-[#2F6F8F]' : 'text-[#566170]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {incidents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[10px] border border-[#DFE5EA] bg-white p-10">
          <CheckCircle2 size={18} strokeWidth={1.5} className="text-[#3D8A5F]" />
          <p className="mt-2 text-[13px] text-[#566170]">No active incidents</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:h-[calc(100vh-140px)] lg:grid-cols-12">
          {/* Left: Incident List */}
          <aside
            className={`space-y-2.5 overflow-y-auto pr-1 lg:col-span-3 ${
              mobileTab === 'list' ? 'block' : 'hidden lg:block'
            }`}
          >
            {incidents.map((inc) => {
              const isSelected = selected?.id === inc.id;
              return (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(inc.id);
                    setMobileTab('detail');
                  }}
                  className={`w-full rounded-[10px] border p-3.5 text-left transition-colors duration-150 ${
                    isSelected
                      ? 'border-[#2F6F8F] bg-white ring-1 ring-[#2F6F8F]'
                      : 'border-[#DFE5EA] bg-white hover:bg-[#F7F9FA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#1F2A37]">{inc.id}</span>
                    <SeverityChip severity={inc.severity} />
                  </div>
                  <p className="mt-1.5 truncate text-[13px] text-[#1F2A37]">{inc.location_name}</p>
                  <div className="mt-2 flex items-center justify-between text-[12px] text-[#566170]">
                    <ChannelBadge channel={inc.channel} />
                    <span className="inline-flex items-center gap-1">
                      <Clock size={14} strokeWidth={1.5} />
                      {formatElapsed(inc.created_at, nowMs)}
                    </span>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Center: Live Map */}
          <div
            className={`lg:col-span-5 lg:h-full ${
              mobileTab === 'map' ? 'block h-[420px]' : 'hidden lg:block'
            }`}
          >
            <LiveMap
              incidents={incidents}
              ambulances={ambulances}
              hospitals={hospitals}
              selectedIncident={selected}
              onSelectIncident={(inc) => setSelectedId(inc.id)}
            />
          </div>

          {/* Right: Incident Detail */}
          <section
            className={`flex flex-col overflow-y-auto rounded-[10px] border border-[#DFE5EA] bg-white p-4 lg:col-span-4 ${
              mobileTab === 'detail' ? 'block' : 'hidden lg:flex'
            }`}
          >
            {selected && (
              <>
                {/* 5 Key Facts Header */}
                <div className="border-b border-[#DFE5EA] pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SeverityChip severity={selected.severity} />
                      <ChannelBadge channel={selected.channel} />
                    </div>
                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1F2A37]">
                      <Clock size={14} strokeWidth={1.5} />
                      {formatElapsed(selected.created_at, nowMs)}
                    </span>
                  </div>

                  <p className="mt-2 flex items-center gap-1.5 text-[14px] font-semibold text-[#1F2A37]">
                    <MapPin size={16} strokeWidth={1.5} className="text-[#2F6F8F]" />
                    {selected.location_name} · {selected.highway_km}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#566170]">
                    <span className="inline-flex items-center gap-1">
                      <AmbulanceIcon size={14} strokeWidth={1.5} className="text-[#2F6F8F]" />
                      {assignedAmb ? `${assignedAmb.call_sign} · ${selected.eta_minutes ?? 0}m` : 'Assigning'}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                      <Building2 size={14} strokeWidth={1.5} className="text-[#3D8A5F]" />
                      {assignedHosp ? assignedHosp.name : 'Scoring'}
                    </span>
                  </div>

                  {selected.escalation_note && (
                    <div className="mt-2.5 flex items-center gap-2 rounded-[10px] bg-[#FCF1D9] px-3 py-2 text-[12px] text-[#9A6B16]">
                      <AlertTriangle size={14} strokeWidth={1.5} className="shrink-0" />
                      <span>{selected.escalation_note}</span>
                    </div>
                  )}
                </div>

                {/* Detail Tabs */}
                <div className="mt-3 flex gap-1 border-b border-[#DFE5EA] pb-2 text-[12px]">
                  {(
                    [
                      ['overview', 'Overview'],
                      ['scoring', 'Hospital scoring'],
                      ['medical', 'Medical ID'],
                      ['timeline', 'Timeline'],
                    ] as [DetailTab, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setDetailTab(key)}
                      className={`rounded-[8px] px-2.5 py-1 font-medium transition-colors duration-150 ${
                        detailTab === key
                          ? 'bg-[#E3EFF6] text-[#2F6F8F]'
                          : 'text-[#566170] hover:text-[#1F2A37]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Tab Content */}
                <div className="mt-3 flex-1 space-y-3 text-[13px]">
                  {detailTab === 'overview' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-[10px] bg-[#F7F9FA] p-2.5">
                          <span className="text-[12px] text-[#566170]">Impact</span>
                          <p className="font-semibold text-[#1F2A37]">
                            {selected.g_force.toFixed(1)}g · {selected.speed_kmh} km/h
                          </p>
                        </div>
                        <div className="rounded-[10px] bg-[#F7F9FA] p-2.5">
                          <span className="text-[12px] text-[#566170]">Severity score</span>
                          <p className="font-semibold text-[#1F2A37]">{selected.severity_score} / 100</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {selected.status !== 'Arrived' && (
                          <button
                            type="button"
                            onClick={advanceStatus}
                            className="rounded-[10px] bg-[#2F6F8F] px-3.5 py-2 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#25597A]"
                          >
                            {selected.status === 'Ambulance assigned' ? 'Accept dispatch' : 'Advance step'}
                          </button>
                        )}
                        <a
                          href={`https://www.openstreetmap.org/directions?from=${assignedAmb?.lat ?? 12.91},${assignedAmb?.lng ?? 79.13}&to=${selected.lat},${selected.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-[10px] border border-[#DFE5EA] px-3 py-2 text-[13px] font-medium text-[#1F2A37] hover:bg-[#F7F9FA]"
                        >
                          Navigate
                          <ExternalLink size={14} strokeWidth={1.5} />
                        </a>
                        <Link
                          to={`/bystander/${selected.id}`}
                          className="rounded-[10px] px-2.5 py-2 text-[13px] font-medium text-[#2F6F8F] hover:bg-[#E3EFF6]"
                        >
                          Bystander
                        </Link>
                      </div>
                    </>
                  )}

                  {detailTab === 'scoring' && (
                    <div className="space-y-2.5">
                      {selected.selection_reason && (
                        <p className="rounded-[10px] bg-[#E1F2E8] p-2.5 text-[12px] text-[#3D8A5F]">
                          {selected.selection_reason}
                        </p>
                      )}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[13px]">
                          <thead className="sticky top-0 bg-white text-[12px] text-[#566170]">
                            <tr className="border-b border-[#DFE5EA]">
                              <th className="py-2 font-medium">Hospital</th>
                              <th className="py-2 font-medium">Lvl</th>
                              <th className="py-2 font-medium">ETA</th>
                              <th className="py-2 font-medium">Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#DFE5EA]">
                            {selected.hospital_breakdown.slice(0, 5).map((row) => (
                              <tr key={row.hospital_id} className="h-[44px]">
                                <td className="pr-2 max-w-[140px] truncate text-[#1F2A37]">{row.name}</td>
                                <td className="pr-2">{row.trauma_level}</td>
                                <td className="pr-2">{row.eta_minutes}m</td>
                                <td className="font-semibold text-[#1F2A37]">{row.score}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {detailTab === 'medical' && (
                    selected.confirmed ? (
                      <div className="space-y-2 rounded-[10px] bg-[#F7F9FA] p-3">
                        <p><span className="text-[#566170]">Name:</span> <span className="font-medium text-[#1F2A37]">{selected.victim_name || 'Unknown'}</span></p>
                        <p><span className="text-[#566170]">Blood:</span> <span className="font-semibold text-[#C8453B]">{selected.blood_group || 'Unknown'}</span></p>
                        <p><span className="text-[#566170]">Allergies:</span> <span className="font-medium text-[#1F2A37]">{selected.allergies || 'None'}</span></p>
                        <p><span className="text-[#566170]">ICE:</span> <span className="font-medium text-[#1F2A37]">{selected.emergency_contact || 'N/A'}</span></p>
                      </div>
                    ) : (
                      <p className="text-[13px] text-[#566170]">Medical ID unlocks on confirmed crash.</p>
                    )
                  )}

                  {detailTab === 'timeline' && (
                    <ol className="space-y-2 border-l border-[#DFE5EA] pl-3">
                      {(selected.event_log ?? []).map((ev, idx) => (
                        <li key={idx} className="text-[12px]">
                          <p className="font-medium capitalize text-[#1F2A37]">
                            {ev.stage.replace(/_/g, ' ')}
                          </p>
                          <p className="text-[#566170]">
                            {new Date(ev.timestamp).toLocaleTimeString()} · {ev.detail}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
