import { useEffect, useState } from 'react';
import { Ambulance as AmbulanceIcon, Building2, Check, RefreshCw } from 'lucide-react';
import { api } from '../api';
import type { Ambulance, Hospital } from '../types';

export function AdminPage() {
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedId, setSavedId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ambs, hosps] = await Promise.all([
        api.getAmbulances(),
        api.getHospitals(),
      ]);
      setAmbulances(ambs);
      setHospitals(hosps);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAmbulanceStatus = async (id: string, status: Ambulance['status']) => {
    const updated = await api.updateAmbulance(id, { status });
    setAmbulances((prev) => prev.map((a) => (a.id === id ? updated : a)));
    setSavedId(id);
    setTimeout(() => setSavedId(null), 1500);
  };

  const handleHospitalBeds = async (id: string, available_beds: number) => {
    const updated = await api.updateHospital(id, {
      available_beds: Math.max(0, available_beds),
    });
    setHospitals((prev) => prev.map((h) => (h.id === id ? updated : h)));
    setSavedId(id);
    setTimeout(() => setSavedId(null), 1500);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6">
        <RefreshCw className="mx-auto h-6 w-6 animate-spin text-[#3E7C78]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2B3340]">
          Admin Data Management
        </h1>
        <p className="mt-1 text-sm text-[#5B6575]">
          View and update NH-48 ambulance availability and hospital bed capacity.
        </p>
      </div>

      {/* Ambulances Table */}
      <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
        <div className="flex items-center gap-2 text-base font-semibold text-[#2B3340]">
          <AmbulanceIcon className="h-5 w-5 text-[#2B5B84]" />
          Ambulances ({ambulances.length})
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E2DA] text-xs text-[#5B6575]">
                <th className="pb-2.5 font-medium">Call Sign</th>
                <th className="pb-2.5 font-medium">Driver</th>
                <th className="pb-2.5 font-medium">Type</th>
                <th className="pb-2.5 font-medium">Base Location</th>
                <th className="pb-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2DA]">
              {ambulances.map((amb) => (
                <tr key={amb.id}>
                  <td className="py-3 font-medium text-[#2B3340]">{amb.call_sign}</td>
                  <td className="py-3 text-[#5B6575]">{amb.driver_name}</td>
                  <td className="py-3 text-[#5B6575]">{amb.vehicle_type}</td>
                  <td className="py-3 text-[#5B6575]">{amb.base_location}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={amb.status}
                        onChange={(e) =>
                          handleAmbulanceStatus(
                            amb.id,
                            e.target.value as Ambulance['status']
                          )
                        }
                        aria-label={`Status for ${amb.call_sign}`}
                        className="rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-medium text-[#2B3340]"
                      >
                        <option value="available">available</option>
                        <option value="dispatched">dispatched</option>
                        <option value="en_route">en_route</option>
                        <option value="busy">busy</option>
                      </select>
                      {savedId === amb.id && (
                        <Check className="h-4 w-4 text-[#3E7C78]" />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hospitals Table */}
      <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
        <div className="flex items-center gap-2 text-base font-semibold text-[#2B3340]">
          <Building2 className="h-5 w-5 text-[#3E7C78]" />
          Trauma Hospitals ({hospitals.length})
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E2DA] text-xs text-[#5B6575]">
                <th className="pb-2.5 font-medium">Hospital</th>
                <th className="pb-2.5 font-medium">City</th>
                <th className="pb-2.5 font-medium">Trauma Level</th>
                <th className="pb-2.5 font-medium">Available Beds</th>
                <th className="pb-2.5 font-medium">Total Beds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2DA]">
              {hospitals.map((h) => (
                <tr key={h.id}>
                  <td className="py-3 font-medium text-[#2B3340]">{h.name}</td>
                  <td className="py-3 text-[#5B6575]">{h.city}</td>
                  <td className="py-3">
                    <span className="rounded-full bg-[#DCEBE0] px-2.5 py-0.5 text-xs font-medium text-[#244E3D]">
                      Level {h.trauma_level}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={h.total_beds}
                        value={h.available_beds}
                        onChange={(e) =>
                          handleHospitalBeds(h.id, Number(e.target.value))
                        }
                        aria-label={`Available beds for ${h.name}`}
                        className="w-20 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#2B3340]"
                      />
                      {savedId === h.id && (
                        <Check className="h-4 w-4 text-[#3E7C78]" />
                      )}
                    </div>
                  </td>
                  <td className="py-3 text-[#5B6575]">{h.total_beds}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
