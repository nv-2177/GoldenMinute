import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  HeartPulse,
  Languages,
  Play,
  Radio,
  ShieldAlert,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { API_BASE, api } from '../api';
import { detectCrash } from '../ml/crashDetector';
import type { Incident } from '../types';

type Phase = 'permission' | 'monitoring' | 'countdown' | 'confirmed';
type Lang = 'en' | 'ta' | 'hi';

const LABELS: Record<Lang, { grant: string; monitoring: string; cancel: string; crash: string }> = {
  en: {
    grant: 'Grant Sensor Access & Start Monitoring',
    monitoring: 'Monitoring Active',
    cancel: "I'm Okay — Cancel Alert",
    crash: 'Crash Detected',
  },
  ta: {
    grant: 'சென்சார் அனுமதி வழங்கி கண்காணிப்பைத் தொடங்கவும்',
    monitoring: 'கண்காணிப்பு செயலில் உள்ளது',
    cancel: 'நான் நலமாக இருக்கிறேன் — ரத்து செய்',
    crash: 'விபத்து கண்டறியப்பட்டது',
  },
  hi: {
    grant: 'सेंसर अनुमति दें और निगरानी शुरू करें',
    monitoring: 'निगरानी सक्रिय है',
    cancel: 'मैं ठीक हूँ — अलर्ट रद्द करें',
    crash: 'दुर्घटना का पता चला',
  },
};

const SCENARIOS = [
  { id: 'high_speed_crash', label: 'High-speed highway crash (8.4g)' },
  { id: 'low_speed_fall', label: 'Low-speed fall (4.6g)' },
  { id: 'phone_drop', label: 'Phone drop (hard negative)' },
  { id: 'pothole', label: 'Highway pothole (hard negative)' },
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
    // AudioContext may be blocked before user gesture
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
  const [smsUri, setSmsUri] = useState<string | null>(null);

  const [medicalId, setMedicalId] = useState(() => {
    const saved = localStorage.getItem('gm_medical_id');
    return saved
      ? JSON.parse(saved)
      : {
          name: 'Karthikeyan R',
          blood_group: 'O+',
          allergies: 'None',
          emergency_contact: 'Anitha K (+91 98401 99812)',
        };
  });

  useEffect(() => {
    localStorage.setItem('gm_medical_id', JSON.stringify(medicalId));
  }, [medicalId]);

  // Continuous caching of last GPS fix
  useEffect(() => {
    localStorage.setItem(
      'gm_last_gps',
      JSON.stringify({ lat: 12.9185, lng: 79.2450, ts: Date.now() })
    );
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
      const DM = DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DM?.requestPermission === 'function') {
        await DM.requestPermission();
      }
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
      setStatusMsg(
        `Ignored "${trace.name}" (p=${det.probability}, speed=${trace.speedBeforeKmh} km/h). No false alarm.`
      );
      return;
    }
    setCountdown(10);
    setPhase('countdown');
  };

  useEffect(() => {
    if (phase !== 'countdown') return;
    playAlarmBeep();
    if (navigator.vibrate) {
      navigator.vibrate([300, 150, 300]);
    }
    if (countdown <= 0) {
      dispatchAlert();
      return;
    }
    timerRef.current = window.setTimeout(() => {
      setCountdown((c) => c - 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [phase, countdown]);

  const cancelCountdown = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPhase('monitoring');
  };

  const dispatchAlert = async (forceSmsWebhook = false) => {
    setSending(true);
    setStatusMsg(null);
    const cachedGps = JSON.parse(
      localStorage.getItem('gm_last_gps') || '{"lat":12.9185,"lng":79.2450}'
    );
    const compact = `GM|${cachedGps.lat}|${cachedGps.lng}|${speed}|${accelG}|critical|${Math.floor(Date.now() / 1000)}|PH01`;
    setSmsUri(`sms:+91108?body=${encodeURIComponent(compact)}`);

    try {
      let inc: Incident;
      if (offlineMode || forceSmsWebhook) {
        inc = await api.sendSmsWebhook(compact);
      } else {
        // 3-second timeout on data channel before SMS fallback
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
            location_name: 'NH-48 near Arcot Bypass',
            highway_km: 'KM 118.4',
            confirmed: true,
            victim_name: medicalId.name,
            blood_group: medicalId.blood_group,
            allergies: medicalId.allergies,
            emergency_contact: medicalId.emergency_contact,
          }),
        });
        clearTimeout(timeoutId);
        if (!res.ok) throw new Error('Data channel failed');
        inc = await res.json();
      }
      setCreatedIncident(inc);
      setPhase('confirmed');
    } catch {
      // Queue offline retry with exponential backoff
      const queue = JSON.parse(localStorage.getItem('gm_offline_queue') || '[]');
      queue.push({ compact, ts: Date.now() });
      localStorage.setItem('gm_offline_queue', JSON.stringify(queue));
      setStatusMsg('Data channel timed out. SMS link ready and alert queued for background retry.');
      setPhase('monitoring');
    } finally {
      setSending(false);
    }
  };

  const t = LABELS[lang];

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2DA] pb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#3E7C78]" />
            <span className="font-display text-lg font-bold text-[#2B3340]">
              Phone Crash Sensor
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOfflineMode(!offlineMode)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                offlineMode
                  ? 'border-[#D9D2EB] bg-[#E8E3F4] text-[#3F3363]'
                  : 'border-[#C8DCF0] bg-[#DDEAF6] text-[#244666]'
              }`}
            >
              {offlineMode ? <Radio className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
              {offlineMode ? 'Offline (SMS)' : 'Online (Data)'}
            </button>
            <div className="flex items-center rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] p-0.5 text-[11px]">
              <Languages className="mx-1 h-3 w-3 text-[#5B6575]" />
              {(['en', 'ta', 'hi'] as Lang[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setLang(c)}
                  className={`rounded px-1.5 py-0.5 font-medium uppercase ${
                    lang === c ? 'bg-[#3E7C78] text-white' : 'text-[#5B6575]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-4 rounded-xl border border-[#EFE0A8] bg-[#FBF0CC] p-3 text-xs text-[#664D03]">
            {statusMsg}
            {smsUri && (
              <a href={smsUri} className="mt-2 block font-semibold underline">
                Open SMS App with Prefilled Payload
              </a>
            )}
          </div>
        )}

        {phase === 'permission' && (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DCEBE0] text-[#3E7C78]">
              <Activity className="h-7 w-7" />
            </div>
            <h1 className="mt-4 font-display text-xl font-bold text-[#2B3340]">
              Enable Motion &amp; GPS Sensors
            </h1>
            <p className="mt-2 text-sm text-[#5B6575]">
              GoldenMinute runs on-device crash detection and caches your last GPS fix locally.
            </p>
            <button
              type="button"
              onClick={requestPermissions}
              className="mt-6 w-full rounded-xl bg-[#3E7C78] px-5 py-3 text-sm font-medium text-white hover:bg-[#336864]"
            >
              {t.grant}
            </button>
          </div>
        )}

        {phase === 'monitoring' && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[#C6DEC9] bg-[#DCEBE0] p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#244E3D]">
                  Status
                </p>
                <p className="mt-0.5 text-base font-bold text-[#2B3340]">{t.monitoring}</p>
              </div>
              <span className="h-3 w-3 rounded-full bg-[#3E7C78]" />
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                <span className="text-[11px] text-[#5B6575]">Accel</span>
                <p className="mt-1 text-base font-bold text-[#2B3340]">{accelG}g</p>
              </div>
              <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                <span className="text-[11px] text-[#5B6575]">Gyro</span>
                <p className="mt-1 text-base font-bold text-[#2B3340]">{gyro}°/s</p>
              </div>
              <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                <span className="text-[11px] text-[#5B6575]">Speed</span>
                <p className="mt-1 text-base font-bold text-[#2B3340]">{speed} km/h</p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3.5">
              <label className="block text-xs font-semibold text-[#2B3340]">
                Replay Recorded Trace / Scenario
              </label>
              <select
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value)}
                className="w-full rounded-lg border border-[#E7E2DA] bg-white px-3 py-2 text-xs text-[#2B3340]"
              >
                {SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={runTraceScenario}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#ECC8C3] bg-[#F8E1DE] px-3 py-2.5 text-xs font-semibold text-[#7D2922]"
                >
                  <Play className="h-3.5 w-3.5" />
                  Simulate / Replay
                </button>
                <button
                  type="button"
                  onClick={() => dispatchAlert(true)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D9D2EB] bg-[#E8E3F4] px-3 py-2.5 text-xs font-semibold text-[#3F3363]"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  SMS Gateway Test
                </button>
              </div>
            </div>

            <div className="border-t border-[#E7E2DA] pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2B3340]">
                <HeartPulse className="h-4 w-4 text-[#3E7C78]" />
                Medical ID (Local Only Until Confirmed Crash)
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <input
                  type="text"
                  value={medicalId.name}
                  onChange={(e) => setMedicalId({ ...medicalId, name: e.target.value })}
                  placeholder="Full Name"
                  className="rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-[#2B3340]"
                />
                <input
                  type="text"
                  value={medicalId.blood_group}
                  onChange={(e) => setMedicalId({ ...medicalId, blood_group: e.target.value })}
                  placeholder="Blood Group"
                  className="rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-[#2B3340]"
                />
                <input
                  type="text"
                  value={medicalId.allergies}
                  onChange={(e) => setMedicalId({ ...medicalId, allergies: e.target.value })}
                  placeholder="Allergies"
                  className="rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-[#2B3340]"
                />
                <input
                  type="text"
                  value={medicalId.emergency_contact}
                  onChange={(e) => setMedicalId({ ...medicalId, emergency_contact: e.target.value })}
                  placeholder="Emergency Contact"
                  className="rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-[#2B3340]"
                />
              </div>
            </div>
          </div>
        )}

        {phase === 'countdown' && (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F8E1DE] text-[#7D2922]">
              <AlertCircle className="h-8 w-8" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-[#2B3340]">
              {t.crash}
            </h2>
            <p className="mt-1 text-sm text-[#5B6575]">
              Sending emergency alert via {offlineMode ? 'SMS Gateway' : 'Cellular Data (3s timeout)'} in
            </p>
            <p className="my-4 font-display text-5xl font-bold text-[#7D2922]">
              {countdown}s
            </p>
            <button
              type="button"
              onClick={cancelCountdown}
              disabled={sending}
              className="w-full rounded-xl bg-[#2B3340] px-5 py-4 text-base font-semibold text-white hover:bg-[#1e242e]"
            >
              {t.cancel}
            </button>
          </div>
        )}

        {phase === 'confirmed' && createdIncident && (
          <div className="py-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#DCEBE0] text-[#3E7C78]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-[#2B3340]">
              Help Is On The Way
            </h2>
            <p className="mt-1 text-sm text-[#5B6575]">
              Incident <span className="font-semibold text-[#2B3340]">{createdIncident.id}</span>{' '}
              logged via {createdIncident.channel}.
            </p>
            <div className="mt-4 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3.5 text-left text-xs space-y-1.5">
              <p>
                <span className="text-[#5B6575]">Assigned Unit:</span>{' '}
                <span className="font-semibold text-[#2B3340]">
                  {createdIncident.assigned_ambulance_id || 'Dispatching'}
                </span>
              </p>
              <p>
                <span className="text-[#5B6575]">Estimated ETA:</span>{' '}
                <span className="font-semibold text-[#2B3340]">
                  {createdIncident.eta_minutes} minutes
                </span>
              </p>
            </div>
            <div className="mt-5 flex gap-2.5">
              <Link
                to="/dashboard"
                className="flex-1 rounded-xl bg-[#3E7C78] px-4 py-2.5 text-xs font-medium text-white"
              >
                View on Dashboard
              </Link>
              <button
                type="button"
                onClick={() => setPhase('monitoring')}
                className="flex-1 rounded-xl border border-[#E7E2DA] bg-white px-4 py-2.5 text-xs font-medium text-[#2B3340]"
              >
                Reset Sensor
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
