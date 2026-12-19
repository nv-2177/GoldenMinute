import { useEffect } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Ambulance, Hospital, Incident } from '../types';

function makeMarker(bg: string, border: string, textColor: string, label: string, pulse = false) {
  const pulseRing = pulse
    ? 'box-shadow:0 0 0 4px rgba(200,69,59,0.22), 0 1px 3px rgba(31,42,55,0.2);'
    : 'box-shadow:0 1px 3px rgba(31,42,55,0.2);';
  return L.divIcon({
    className: 'custom-gm-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:${bg};border:2px solid ${border};color:${textColor};font-weight:600;font-size:11px;${pulseRing}">${label}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

const crashIcons = {
  critical: makeMarker('#FBE4E1', '#C8453B', '#C8453B', '!', true),
  moderate: makeMarker('#FCF1D9', '#D99A2B', '#9A6B16', '!'),
  minor: makeMarker('#E1F2E8', '#3D8A5F', '#3D8A5F', '!'),
};

const ambulanceIcon = makeMarker('#E3EFF6', '#2F6F8F', '#2F6F8F', 'A');

function hospitalIcon(level: string) {
  const isCapable = level !== 'none';
  return makeMarker(
    isCapable ? '#E1F2E8' : '#F7F9FA',
    isCapable ? '#3D8A5F' : '#DFE5EA',
    isCapable ? '#3D8A5F' : '#566170',
    level === 'none' ? 'H' : level
  );
}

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
    <div className="relative h-full min-h-[380px] w-full overflow-hidden rounded-[10px] border border-[#DFE5EA] bg-white">
      <MapContainer center={[centerLat, centerLng]} zoom={10} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {selectedIncident && <RecenterMap lat={selectedIncident.lat} lng={selectedIncident.lng} />}

        {incidents.map((inc) => (
          <Marker
            key={inc.id}
            position={[inc.lat, inc.lng]}
            icon={crashIcons[inc.severity]}
            eventHandlers={{ click: () => onSelectIncident(inc) }}
          >
            <Popup>
              <div className="text-[12px] text-[#1F2A37]">
                <p className="font-semibold">{inc.id} · {inc.location_name}</p>
                <p className="text-[#566170]">{inc.g_force.toFixed(1)}g · {inc.status}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {ambulances.map((amb) => (
          <Marker key={amb.id} position={[amb.lat, amb.lng]} icon={ambulanceIcon}>
            <Popup>
              <div className="text-[12px] text-[#1F2A37]">
                <p className="font-semibold">{amb.call_sign} · {amb.vehicle_type}</p>
                <p className="text-[#566170]">{amb.driver_name} · {amb.status}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {hospitals.map((hosp) => (
          <Marker key={hosp.id} position={[hosp.lat, hosp.lng]} icon={hospitalIcon(hosp.trauma_level)}>
            <Popup>
              <div className="text-[12px] text-[#1F2A37]">
                <p className="font-semibold">{hosp.name}</p>
                <p className="text-[#566170]">Level {hosp.trauma_level} · {hosp.available_beds} beds</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {selectedIncident && assignedAmb && (
          <Polyline
            positions={[[assignedAmb.lat, assignedAmb.lng], [selectedIncident.lat, selectedIncident.lng]]}
            pathOptions={{ color: '#2F6F8F', weight: 3, dashArray: '6 6' }}
          />
        )}

        {selectedIncident && assignedHosp && (
          <Polyline
            positions={[[selectedIncident.lat, selectedIncident.lng], [assignedHosp.lat, assignedHosp.lng]]}
            pathOptions={{ color: '#3D8A5F', weight: 3, dashArray: '4 6' }}
          />
        )}
      </MapContainer>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex gap-3 rounded-[10px] border border-[#DFE5EA] bg-white/95 px-3 py-1.5 text-[12px] text-[#1F2A37]">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C8453B]" /> Crash
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2F6F8F]" /> Ambulance
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#3D8A5F]" /> Hospital
        </span>
      </div>
    </div>
  );
}
