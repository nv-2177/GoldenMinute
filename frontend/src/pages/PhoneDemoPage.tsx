import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  HeartPulse,
  Radio,
  ShieldAlert,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { api } from '../api';
import type { Incident } from '../types';

type Phase = 'permission' | 'monitoring' | 'countdown' | 'confirmed';

export function PhoneDemoPage() {
  const [phase, setPhase] = useState<Phase>('permission');
  const [offlineMode, setOfflineMode] = useState(false);
  const [accelG, setAccelG] = useState(1.0);
  const [gyro, setGyro] = useState(12.0);
  const [speed, setSpeed] = useState(78);
  const [countdown, setCountdown] = useState(10);
  const [sending, setSending] = useState(false);
  const [createdIncident, setCreatedIncident] = useState<Incident | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [medicalId, setMedicalId] = useState({
    name: 'Karthikeyan R',
    blood_group: 'O+',
    allergies: 'None',
    emergency_contact: 'Anitha K (+91 98401 99812)',
  });

  const timerRef = useRef<number | null>(null);

  // Subtle live sensor jitter in monitoring mode + optional real DeviceMotion
  useEffect(() => {
    if (phase !== 'monitoring') return;

    const jitter = window.setInterval(() => {
      setAccelG(Number((0.95 + Math.random() * 0.25).toFixed(2)));
      setGyro(Number((8 + Math.random() * 14).toFixed(1)));
      setSpeed((s) => Math.max(40, Math.min(105, s + Math.round((Math.random() - 0.5) * 4))));
    }, 900);

    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const g = Math.sqrt(
        (acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2
      ) / 9.81;
      setAccelG(Number(g.toFixed(2)));
      if (g > 3.8) {
        triggerCrash();
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => {
      clearInterval(jitter);
      window.removeEventListener('devicemotion', handleMotion);
    };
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
      // Desktop browsers don't require permission
    }
    setPhase('monitoring');
  };

  const triggerCrash = () => {
    setAccelG(7.8);
    setGyro(310.5);
    setCountdown(10);
    setPhase('countdown');
  };

  useEffect(() => {
    if (phase !== 'countdown') return;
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

  const dispatchAlert = async () => {
    setSending(true);
    setError(null);
    const lat = 12.9185;
    const lng = 79.2450;
    try {
      let inc: Incident;
      if (offlineMode) {
        const compact = `GM|${lat}|${lng}|${speed}|7.8|critical|${Math.floor(Date.now() / 1000)}|PH01`;
        inc = await api.sendSmsWebhook(compact);
      } else {
        inc = await api.sendAlert({
          lat,
          lng,
          speed_kmh: speed,
          g_force: 7.8,
          gyro_spike: 310.5,
          location_name: 'NH-48 near Arcot Bypass',
          highway_km: 'KM 118.4',
          confirmed: true,
          victim_name: medicalId.name,
          blood_group: medicalId.blood_group,
          allergies: medicalId.allergies,
          emergency_contact: medicalId.emergency_contact,
        });
      }
      setCreatedIncident(inc);
      setPhase('confirmed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send alert');
      setPhase('monitoring');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-card">
        <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#3E7C78]" />
            <span className="font-display text-lg font-bold text-[#2B3340]">
              Phone Crash Sensor
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOfflineMode(!offlineMode)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              offlineMode
                ? 'border-[#D9D2EB] bg-[#E8E3F4] text-[#3F3363]'
                : 'border-[#C8DCF0] bg-[#DDEAF6] text-[#244666]'
            }`}
          >
            {offlineMode ? <Radio className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
            {offlineMode ? 'Offline (SMS)' : 'Online (Data)'}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[#ECC8C3] bg-[#F8E1DE] p-3 text-xs text-[#7D2922]">
            {error}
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
              GoldenMinute monitors accelerometer, gyroscope, and speed on your
              device to detect severe highway impacts automatically.
            </p>
            <button
              type="button"
              onClick={requestPermissions}
              className="mt-6 w-full rounded-xl bg-[#3E7C78] px-5 py-3 text-sm font-medium text-white hover:bg-[#336864]"
            >
              Grant Sensor Access &amp; Start Monitoring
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
                <p className="mt-0.5 text-base font-bold text-[#2B3340]">
                  Monitoring Active
                </p>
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

            <button
              type="button"
              onClick={triggerCrash}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#ECC8C3] bg-[#F8E1DE] px-4 py-3 text-sm font-semibold text-[#7D2922] hover:bg-[#f4d2ce]"
            >
              <ShieldAlert className="h-4 w-4" />
              Simulate Crash (7.8g Impact)
            </button>

            <div className="border-t border-[#E7E2DA] pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2B3340]">
                <HeartPulse className="h-4 w-4 text-[#3E7C78]" />
                Medical ID (Transmitted on Confirmed Crash)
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
              Crash Detected
            </h2>
            <p className="mt-1 text-sm text-[#5B6575]">
              Sending emergency alert via {offlineMode ? 'SMS Gateway' : 'Cellular Data'} in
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
              I&apos;m Okay — Cancel Alert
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
