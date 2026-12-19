export type Severity = 'minor' | 'moderate' | 'critical';

export type IncidentStatus =
  | 'Detected'
  | 'Alerted'
  | 'Ambulance assigned'
  | 'Hospital pre-alerted'
  | 'En route'
  | 'Arrived';

export interface HospitalBreakdownItem {
  hospital_id: string;
  name: string;
  trauma_level: number;
  eta_minutes: number;
  available_beds: number;
  blood_match: string;
  specialty_match: string;
  score: number;
}

export interface Incident {
  id: string;
  location_name: string;
  highway_km: string;
  lat: number;
  lng: number;
  speed_kmh: number;
  g_force: number;
  gyro_spike: number;
  severity: Severity;
  severity_score: number;
  status: IncidentStatus;
  channel: 'Data' | 'SMS';
  confirmed: boolean;
  victim_name: string | null;
  blood_group: string | null;
  allergies: string | null;
  emergency_contact: string | null;
  assigned_ambulance_id: string | null;
  assigned_hospital_id: string | null;
  hospital_breakdown: HospitalBreakdownItem[];
  selection_reason?: string | null;
  escalation_note: string | null;
  event_log?: { stage: string; timestamp: string; detail: string }[];
  created_at: string;
  dispatched_at: string | null;
  arrived_at: string | null;
  eta_minutes: number | null;
}

export interface Ambulance {
  id: string;
  call_sign: string;
  driver_name: string;
  phone: string;
  vehicle_type: string;
  lat: number;
  lng: number;
  status: 'available' | 'dispatched' | 'en_route' | 'busy';
  base_location: string;
  speed_kmh: number;
}

export interface Hospital {
  id: string;
  name: string;
  trauma_level: string;
  lat: number;
  lng: number;
  available_beds: number;
  total_beds: number;
  blood_bank: Record<string, number>;
  specialties: string[];
  phone: string;
  city: string;
}

export interface SimulationResult {
  total_events: number;
  crashes_simulated: number;
  non_crash_events: number;
  baseline_median_dispatch_sec: number;
  goldenminute_median_dispatch_sec: number;
  baseline_wrong_hospital_pct: number;
  goldenminute_wrong_hospital_pct: number;
  precision: number;
  recall: number;
  confusion_matrix: {
    tp: number;
    fp: number;
    tn: number;
    fn: number;
  };
  dispatch_comparison: { stage: string; seconds: number }[];
  transfer_comparison: { system: string; wrong_pct: number }[];
  assumptions: string[];
}
