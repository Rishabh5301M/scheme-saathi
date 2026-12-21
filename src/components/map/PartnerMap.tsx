import { useEffect } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { PartnerEvaluation } from '../../engine/types';

interface PartnerMapProps {
  center: [number, number];
  zoom: number;
  eligible: PartnerEvaluation[];
  excluded: PartnerEvaluation[];
  showExcluded: boolean;
  userCoords: { lat: number; lng: number } | null;
  selectedPartnerId: string | null;
  onSelect: (id: string) => void;
}

function AutoFitMap({
  center,
  zoom,
  eligible,
  userCoords,
}: {
  center: [number, number];
  zoom: number;
  eligible: PartnerEvaluation[];
  userCoords: { lat: number; lng: number } | null;
}) {
  const map = useMap();
  const pointsKey = `${userCoords ? `${userCoords.lat},${userCoords.lng}` : 'none'}|${eligible
    .map((e) => e.partner.id)
    .join(',')}`;

  useEffect(() => {
    const points: Array<[number, number]> = [];
    if (userCoords) {
      points.push([userCoords.lat, userCoords.lng]);
    }
    for (const item of eligible) {
      points.push([item.partner.lat, item.partner.lng]);
    }

    if (points.length >= 2) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 12, animate: true });
    } else if (points.length === 1) {
      map.flyTo(points[0], 11, { animate: true });
    } else {
      map.setView(center, zoom, { animate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pointsKey]);
  return null;
}

export default function PartnerMap({
  center,
  zoom,
  eligible,
  excluded,
  showExcluded,
  userCoords,
  selectedPartnerId,
  onSelect,
}: PartnerMapProps) {
  return (
    <div className="h-[340px] w-full overflow-hidden rounded-2xl border border-surface-border shadow-sm sm:h-[400px]">
      <MapContainer center={center} zoom={zoom} scrollWheelZoom className="h-full w-full z-0">
        <AutoFitMap center={center} zoom={zoom} eligible={eligible} userCoords={userCoords} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {userCoords && (
          <CircleMarker
            center={[userCoords.lat, userCoords.lng]}
            radius={9}
            pathOptions={{ color: '#1D4ED8', fillColor: '#3B82F6', fillOpacity: 0.9, weight: 3 }}
          >
            <Popup>
              <strong>Your selected location</strong>
            </Popup>
          </CircleMarker>
        )}

        {eligible.map(({ partner, distanceKm }) => {
          const isSelected = partner.id === selectedPartnerId;
          return (
            <CircleMarker
              key={partner.id}
              center={[partner.lat, partner.lng]}
              radius={isSelected ? 10 : 8}
              pathOptions={{
                color: isSelected ? '#B45309' : '#0B4646',
                fillColor: isSelected ? '#F59E0B' : '#0F5C5C',
                fillOpacity: 0.9,
                weight: isSelected ? 3 : 2,
              }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold">{partner.name}</div>
                  <div>
                    {partner.type} • NPA {partner.npaPct}%
                    {distanceKm !== null ? ` • ${distanceKm} km` : ''}
                  </div>
                  <div className="text-slate-600">{partner.address}</div>
                  <button
                    type="button"
                    onClick={() => onSelect(partner.id)}
                    className="mt-1 rounded bg-[#0F5C5C] px-2 py-1 font-semibold text-white"
                  >
                    Select Partner
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {showExcluded &&
          excluded.map(({ partner }) => (
            <CircleMarker
              key={partner.id}
              center={[partner.lat, partner.lng]}
              radius={7}
              pathOptions={{
                color: '#991B1B',
                fillColor: '#EF4444',
                fillOpacity: 0.75,
                weight: 2,
              }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-rose-700">{partner.name} (Excluded)</div>
                  <div>
                    {partner.type} • NPA {partner.npaPct}% • Overdues:{' '}
                    {partner.hasOverdues ? 'Yes' : 'No'}
                  </div>
                  <div className="text-slate-600">{partner.address}</div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
      </MapContainer>
    </div>
  );
}
