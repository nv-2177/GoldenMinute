import type { Ambulance, Hospital, Incident, SimulationResult } from './types';

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const WS_URL = API_BASE.replace(/^http/, 'ws') + '/live';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  getIncidents: () => request<Incident[]>('/incidents'),
  getIncident: (id: string) => request<Incident>(`/incidents/${id}`),
  updateIncidentStatus: (id: string, status: string, confirmed?: boolean) =>
    request<Incident>(`/incidents/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, confirmed }),
    }),
  acceptIncident: (id: string) =>
    request<Incident>(`/incidents/${id}/accept`, {
      method: 'POST',
    }),
  sendAlert: (payload: {
    lat: number;
    lng: number;
    speed_kmh: number;
    g_force: number;
    gyro_spike: number;
    location_name: string;
    highway_km: string;
    confirmed: boolean;
    victim_name?: string;
    blood_group?: string;
    allergies?: string;
    emergency_contact?: string;
  }) =>
    request<Incident>('/alert', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  sendSmsWebhook: (payload: string) =>
    request<Incident>('/sms-webhook', {
      method: 'POST',
      body: JSON.stringify({ payload }),
    }),
  getAmbulances: () => request<Ambulance[]>('/ambulances'),
  updateAmbulance: (id: string, data: Partial<Ambulance>) =>
    request<Ambulance>(`/ambulances/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  getHospitals: () => request<Hospital[]>('/hospitals'),
  updateHospital: (id: string, data: Partial<Hospital>) =>
    request<Hospital>(`/hospitals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  runSimulation: (count = 200) =>
    request<SimulationResult>(`/simulate?count=${count}`, {
      method: 'POST',
    }),
};
