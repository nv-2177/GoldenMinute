import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Play, Radio, Smartphone, Wifi } from 'lucide-react';
import { API_BASE, api } from '../api';
import { detectCrash } from '../ml/crashDetector';
import type { Incident } from '../types';

type Phase = 'permission' | 'monitoring' | 'countdown' | 'confirmed';
type Lang = 'en' | 'ta' | 'hi';

const LABELS: Record<Lang, { grant: string; monitoring: string; cancel: string; crash: string }> = {
  en: { grant: 'Start monitoring', monitoring: 'Monitoring', cancel: 'Cancel alert', crash: 'Crash detected' },
  ta: { grant: 'கண்காணிப்பைத் தொடங்கு', monitoring: 'கண்காணிப்பு', cancel: 'ரத்து செய்', crash: 'விபத்து' },
  hi: { grant: 'निगरानी शुरू करें', monitoring: 'निगरानी', cancel: 'रद्द करें', crash: 'दुर्घटना' },
};

const SCENARIOS = [
  { id: 'high_speed_crash', label: 'High-speed crash (8.4g)' },
  { id: 'low_speed_fall', label: 'Low-speed fall (4.6g)' },
  { id: 'phone_drop', label: 'Phone drop (hard negative)' },
  { id: 'pothole', label: 'Pothole (hard negative)' },
];

function playAlarmBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Blocked before gesture
  }
}

export function PhoneDemoPage() {
  const [phase, setPhase] = useState<Phase>('permission');
  const [lang, setLang] = useState<Lang>('en');
  const [offlineMode, setOfflineMode] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState('high_speed_crash');
  const [accelG, setAccelG] = useState(1.0);
  const [gyro, setGyro] = useState(12.0);
  const [speed, setSpeed] = useState(78);
  const [countdown, setCountdown] = useState(10);
  const [sending, setSending] = useState(false);
  const [createdIncident, setCreatedIncident] = useState<Incident | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [medicalId, setMedicalId] = useState(() => {
    const saved = localStorage.getItem('gm_medical_id');
    return saved
      ? JSON.parse(saved)
      : { name: 'Karthikeyan R', blood_group: 'O+', allergies: 'None', emergency_contact: '+91 98401 99812' };
  });

  useEffect(() => {
    localStorage.setItem('gm_medical_id', JSON.stringify(medicalId));
  }, [medicalId]);

  useEffect(() => {
    localStorage.setItem('gm_last_gps', JSON.stringify({ lat: 12.9185, lng: 79.2450, ts: Date.now() }));
  }, []);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (phase !== 'monitoring') return;
    const jitter = window.setInterval(() => {
      setAccelG(Number((0.95 + Math.random() * 0.25).toFixed(2)));
      setGyro(Number((8 + Math.random() * 14).toFixed(1)));
      setSpeed((s) => Math.max(40, Math.min(105, s + Math.round((Math.random() - 0.5) * 4))));
    }, 900);
    return () => clearInterval(jitter);
  }, [phase]);

  const requestPermissions = async () => {
    try {
      const DM = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> };
      if (typeof DM?.requestPermission === 'function') await DM.requestPermission();
    } catch {
      // Desktop fallback
    }
    setPhase('monitoring');
  };

  const runTraceScenario = async () => {
    setStatusMsg(null);
    const res = await fetch(`/traces/${selectedScenario}.json`);
    const trace = await res.json();
    setAccelG(trace.peakG);
    setGyro(trace.gyroDegS);
    setSpeed(trace.speedBeforeKmh);

    const det = detectCrash({
      peakG: trace.peakG,
      gyroDegS: trace.gyroDegS,
      speedBeforeKmh: trace.speedBeforeKmh,
      speedDropKmh: trace.speedDropKmh,
    });

    if (!det.isCrash) {
      setStatusMsg(`Ignored: ${trace.name} (p=${det.probability})`);
      return;
    }
    setCountdown(10);
    setPhase('countdown');
  };

  useEffect(() => {
    if (phase !== 'countdown') return;
    playAlarmBeep();
    if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
    if (countdown <= 0) {
      dispatchAlert();
      return;
    }
    timerRef.current = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [phase, countdown]);

  const dispatchAlert = async (forceSmsWebhook = false) => {
    setSending(true);
    const cachedGps = JSON.parse(localStorage.getItem('gm_last_gps') || '{"lat":12.9185,"lng":79.2450}');
    const compact = `GM|${cachedGps.lat}|${cachedGps.lng}|${speed}|${accelG}|critical|${Math.floor(Date.now() / 1000)}|PH01`;

    try {
      let inc: Incident;
      if (offlineMode || forceSmsWebhook) {
        inc = await api.sendSmsWebhook(compact);
      } else {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(`${API_BASE}/alert`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            device_id: 'PH01',
            lat: cachedGps.lat,
            lng: cachedGps.lng,
            speed_kmh: speed,
            g_force: accelG,
            gyro_spike: gyro,
            location_name: 'NH-48 Arcot Bypass',
            highway_km: 'KM 118.4',
            confirmed: true,
            victim_name: medicalId.name,
            blood_group: medicalId.blood_group,
            allergies: medicalId.allergies,
            emergency_contact: medicalId.emergency_contact,
          }),
        });
        clearTimeout(timeoutId);
        if (!res.ok) throw new Error('Data failed');
        inc = await res.json();
      }
      setCreatedIncident(inc);
      setPhase('confirmed');
    } catch {
      const queue = JSON.parse(localStorage.getItem('gm_offline_queue') || '[]');
      queue.push({ compact, ts: Date.now() });
      localStorage.setItem('gm_offline_queue', JSON.stringify(queue));
      setStatusMsg('Data timeout · Queued for retry');
      setPhase('monitoring');
    } finally {
      setSending(false);
    }
  };

  const t = LABELS[lang];

  if (phase === 'countdown') {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-md flex-col items-center justify-between px-6 py-10 text-center">
        <div>
          <span className="rounded-full bg-[#FBE4E1] px-3 py-1 text-[12px] font-medium text-[#C8453B]">
            {t.crash}
          </span>
          <p className="mt-2 text-[13px] text-[#566170]">
            {offlineMode ? 'SMS fallback' : 'Data channel (3s)'}
          </p>
        </div>

        <p className="text-[72px] font-semibold leading-none text-[#C8453B]">{countdown}</p>

        <button
          type="button"
          onClick={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            setPhase('monitoring');
          }}
          disabled={sending}
          className="min-h-[56px] w-full rounded-[10px] bg-[#1F2A37] px-6 text-[16px] font-semibold text-white"
        >
          {t.cancel}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-6 py-6">
      <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-[#DFE5EA] pb-3">
          <div className="flex items-center gap-2 text-[#1F2A37]">
            <Smartphone size={18} strokeWidth={1.5} className="text-[#2F6F8F]" />
            <span className="text-[16px] font-semibold">Phone Sensor</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOfflineMode(!offlineMode)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium ${
                offlineMode ? 'bg-[#FCF1D9] text-[#9A6B16]' : 'bg-[#E3EFF6] text-[#2F6F8F]'
              }`}
            >
              {offlineMode ? <Radio size={14} strokeWidth={1.5} /> : <Wifi size={14} strokeWidth={1.5} />}
              {offlineMode ? 'SMS' : 'Data'}
            </button>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label="Language"
              className="rounded-[8px] border border-[#DFE5EA] bg-[#F7F9FA] px-2 py-1 text-[12px] text-[#1F2A37]"
            >
              <option value="en">EN</option>
              <option value="ta">TA</option>
              <option value="hi">HI</option>
            </select>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-3 rounded-[10px] bg-[#FCF1D9] p-3 text-[12px] text-[#9A6B16]">
            {statusMsg}
          </div>
        )}

        {phase === 'permission' && (
          <div className="py-8 text-center">
            <Activity size={18} strokeWidth={1.5} className="mx-auto text-[#2F6F8F]" />
            <h1 className="mt-3 text-[20px] font-semibold text-[#1F2A37]">Sensor access</h1>
            <p className="mt-1 text-[13px] text-[#566170]">On-device crash detection.</p>
            <button
              type="button"
              onClick={requestPermissions}
              className="mt-6 min-h-[48px] w-full rounded-[10px] bg-[#2F6F8F] px-5 text-[14px] font-medium text-white hover:bg-[#25597A]"
            >
              {t.grant}
            </button>
          </div>
        )}

        {phase === 'monitoring' && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between rounded-[10px] bg-[#E1F2E8] px-4 py-3 text-[#3D8A5F]">
              <span className="text-[14px] font-semibold">{t.monitoring}</span>
              <span className="h-2.5 w-2.5 rounded-full bg-[#3D8A5F]" />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-[10px] bg-[#F7F9FA] p-3">
                <span className="text-[12px] text-[#566170]">Accel</span>
                <p className="text-[16px] font-semibold text-[#1F2A37]">{accelG}g</p>
              </div>
              <div className="rounded-[10px] bg-[#F7F9FA] p-3">
                <span className="text-[12px] text-[#566170]">Gyro</span>
                <p className="text-[16px] font-semibold text-[#1F2A37]">{gyro}°/s</p>
              </div>
              <div className="rounded-[10px] bg-[#F7F9FA] p-3">
                <span className="text-[12px] text-[#566170]">Speed</span>
                <p className="text-[16px] font-semibold text-[#1F2A37]">{speed}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <select
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value)}
                aria-label="Scenario"
                className="min-h-[48px] w-full rounded-[10px] border border-[#DFE5EA] bg-[#F7F9FA] px-3 text-[13px] text-[#1F2A37]"
              >
                {SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={runTraceScenario}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#2F6F8F] px-4 text-[14px] font-medium text-white hover:bg-[#25597A]"
              >
                <Play size={18} strokeWidth={1.5} />
                Simulate crash
              </button>
              <button
                type="button"
                onClick={() => dispatchAlert(true)}
                className="min-h-[48px] w-full rounded-[10px] border border-[#DFE5EA] bg-white px-4 text-[13px] font-medium text-[#1F2A37]"
              >
                SMS gateway test
              </button>
            </div>

            <details className="rounded-[10px] border border-[#DFE5EA] p-3 text-[13px]">
              <summary className="cursor-pointer font-medium text-[#1F2A37]">Medical ID</summary>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={medicalId.name}
                  onChange={(e) => setMedicalId({ ...medicalId, name: e.target.value })}
                  placeholder="Name"
                  className="rounded-[8px] border border-[#DFE5EA] bg-[#F7F9FA] px-2.5 py-2 text-[12px]"
                />
                <input
                  type="text"
                  value={medicalId.blood_group}
                  onChange={(e) => setMedicalId({ ...medicalId, blood_group: e.target.value })}
                  placeholder="Blood"
                  className="rounded-[8px] border border-[#DFE5EA] bg-[#F7F9FA] px-2.5 py-2 text-[12px]"
                />
              </div>
            </details>
          </div>
        )}

        {phase === 'confirmed' && createdIncident && (
          <div className="py-6 text-center">
            <CheckCircle2 size={18} strokeWidth={1.5} className="mx-auto text-[#3D8A5F]" />
            <h2 className="mt-3 text-[20px] font-semibold text-[#1F2A37]">
              {createdIncident.id} · {createdIncident.channel}
            </h2>
            <p className="mt-1 text-[13px] text-[#566170]">
              {createdIncident.assigned_ambulance_id} · {createdIncident.eta_minutes} min
            </p>
            <div className="mt-5 flex gap-2">
              <Link
                to="/dashboard"
                className="flex min-h-[48px] flex-1 items-center justify-center rounded-[10px] bg-[#2F6F8F] text-[13px] font-medium text-white"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={() => setPhase('monitoring')}
                className="min-h-[48px] flex-1 rounded-[10px] border border-[#DFE5EA] text-[13px] font-medium text-[#1F2A37]"
              >
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
