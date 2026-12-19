import { useEffect } from 'react';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import type { Ambulance, Hospital, Incident } from '../types';

function makeIcon(bg: string, border: string, label: string) {
  return L.divIcon({
    className: 'custom-gm-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${bg};border:2px solid ${border};color:#2B3340;font-weight:700;font-size:11px;box-shadow:0 2px 4px rgba(43,51,64,0.15);">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

const crashIcons = {
  critical: makeIcon('#F8E1DE', '#B94A40', '!'),
  moderate: makeIcon('#FBF0CC', '#B88B14', '!'),
  minor: makeIcon('#DCEBE0', '#3E7C78', '!'),
};

const ambulanceIcon = makeIcon('#DDEAF6', '#2B5B84', 'A');
const hospitalL1Icon = makeIcon('#FFFFFF', '#3E7C78', 'H1');
const hospitalL2Icon = makeIcon('#FFFFFF', '#5B6575', 'H2');

function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.panTo([lat, lng], { animate: true });
  }, [lat, lng, map]);
  return null;
}

interface LiveMapProps {
  incidents: Incident[];
  ambulances: Ambulance[];
  hospitals: Hospital[];
  selectedIncident: Incident | null;
  onSelectIncident: (inc: Incident) => void;
}

export function LiveMap({
  incidents,
  ambulances,
  hospitals,
  selectedIncident,
  onSelectIncident,
}: LiveMapProps) {
  const centerLat = selectedIncident?.lat ?? 12.91;
  const centerLng = selectedIncident?.lng ?? 79.35;

  const assignedAmb = selectedIncident?.assigned_ambulance_id
    ? ambulances.find((a) => a.id === selectedIncident.assigned_ambulance_id)
    : null;
  const assignedHosp = selectedIncident?.assigned_hospital_id
    ? hospitals.find((h) => h.id === selectedIncident.assigned_hospital_id)
    : null;

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-xl border border-[#E7E2DA] bg-white shadow-card">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={10}
        className="h-full w-full"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {selectedIncident && (
          <RecenterMap lat={selectedIncident.lat} lng={selectedIncident.lng} />
        )}

        {incidents.map((inc) => (
          <Marker
            key={inc.id}
            position={[inc.lat, inc.lng]}
            icon={crashIcons[inc.severity]}
            eventHandlers={{
              click: () => onSelectIncident(inc),
            }}
          >
            <Popup>
              <div className="text-xs text-[#2B3340]">
                <p className="font-semibold">{inc.id} — {inc.location_name}</p>
                <p className="mt-0.5 text-[#5B6575]">
                  Severity: {inc.severity} ({inc.g_force.toFixed(1)}g)
                </p>
                <p className="text-[#5B6575]">Status: {inc.status}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {ambulances.map((amb) => (
          <Marker
            key={amb.id}
            position={[amb.lat, amb.lng]}
            icon={ambulanceIcon}
          >
            <Popup>
              <div className="text-xs text-[#2B3340]">
                <p className="font-semibold">{amb.call_sign} ({amb.vehicle_type})</p>
                <p className="text-[#5B6575]">Driver: {amb.driver_name}</p>
                <p className="text-[#5B6575]">Status: {amb.status}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {hospitals.map((hosp) => (
          <Marker
            key={hosp.id}
            position={[hosp.lat, hosp.lng]}
            icon={hosp.trauma_level === 'I' ? hospitalL1Icon : hospitalL2Icon}
          >
            <Popup>
              <div className="text-xs text-[#2B3340]">
                <p className="font-semibold">{hosp.name}</p>
                <p className="text-[#5B6575]">
                  Level {hosp.trauma_level} Trauma • {hosp.available_beds} beds free
                </p>
              </div>
            </Popup>
          </Marker>
        ))}

        {selectedIncident && assignedAmb && (
          <Polyline
            positions={[
              [assignedAmb.lat, assignedAmb.lng],
              [selectedIncident.lat, selectedIncident.lng],
            ]}
            pathOptions={{ color: '#3E7C78', weight: 3, dashArray: '6 6' }}
          />
        )}

        {selectedIncident && assignedHosp && (
          <Polyline
            positions={[
              [selectedIncident.lat, selectedIncident.lng],
              [assignedHosp.lat, assignedHosp.lng],
            ]}
            pathOptions={{ color: '#5B6575', weight: 2.5, dashArray: '4 6' }}
          />
        )}
      </MapContainer>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2 rounded-lg border border-[#E7E2DA] bg-white/95 px-3 py-1.5 text-xs text-[#2B3340] shadow-card">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F8E1DE] ring-1 ring-[#B94A40]" />
          Crash
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#DDEAF6] ring-1 ring-[#2B5B84]" />
          Ambulance (A)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-white ring-1 ring-[#3E7C78]" />
          Trauma Hospital (H1/H2)
        </span>
      </div>
    </div>
  );
}
