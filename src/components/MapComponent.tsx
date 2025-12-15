'use client';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Building2 } from 'lucide-react';

// Fix for default markers in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icon
const createCustomIcon = (isSelected: boolean) => {
  const iconHtml = `
    <div style="
      background-color: ${isSelected ? '#6366f1' : '#3b82f6'};
      border-radius: 50%;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      transition: all 0.2s ease;
    ">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 21h18v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2z"/>
        <circle cx="9.5" cy="7.5" r="4"/>
        <path d="M21 11V5a2 2 0 0 0-2-2h-4"/>
        <path d="M8 11V5a2 2 0 0 1 2-2h4"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
};

interface Room {
  id: string;
  name: string;
  type: string;
}

interface Floor {
  id: string;
  name: string;
  rooms: Room[];
}

interface Building {
  id: string;
  name: string;
  coords: [number, number];
  floors: Floor[];
  panorama: string;
}

interface MapComponentProps {
  buildings: Building[];
  onBuildingClick: (building: Building) => void;
  selectedBuilding: Building | null;
}

export default function MapComponent({ buildings, onBuildingClick, selectedBuilding }: MapComponentProps) {
  return (
    <div className="relative h-full w-full rounded-lg overflow-hidden shadow-lg">
      <MapContainer
        center={[51.708056, 8.772222]}
        zoom={16}
        style={{ height: '100%', width: '100%' }}
        className="z-0"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        {buildings.map((building) => (
          <Marker
            key={building.id}
            position={building.coords}
            icon={createCustomIcon(selectedBuilding?.id === building.id)}
          >
            <Popup>
              <div className="text-center p-2 min-w-[200px]">
                <div className="flex items-center justify-center mb-2">
                  <Building2 className="w-5 h-5 mr-2 text-indigo-500" />
                  <h3 className="font-bold text-gray-900">{building.name}</h3>
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  {building.floors.length} floors • {building.floors.reduce((acc, floor) => acc + floor.rooms.length, 0)} rooms
                </p>
                <button
                  onClick={() => onBuildingClick(building)}
                  className="w-full px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-md font-medium"
                >
                  Select Building
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}