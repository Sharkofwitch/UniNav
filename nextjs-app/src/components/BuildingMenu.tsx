'use client';

import { useState } from 'react';
import { X, ChevronDown, MapPin, Eye, Building2, Layers, Heart } from 'lucide-react';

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

interface BuildingMenuProps {
  building: Building;
  onClose: () => void;
  onFloorSelect: (floor: Floor) => void;
  onRoomSelect: (room: Room) => void;
  onViewPanorama: () => void;
  onToggleFavorite?: (roomId: string) => void;
  isFavorite?: (roomId: string) => boolean;
}

export default function BuildingMenu({
  building,
  onClose,
  onFloorSelect,
  onRoomSelect,
  onViewPanorama,
  onToggleFavorite,
  isFavorite,
}: BuildingMenuProps) {
  const [selectedFloor, setSelectedFloor] = useState<Floor | null>(null);

  const handleFloorSelect = (floor: Floor) => {
    setSelectedFloor(floor);
    onFloorSelect(floor);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[80vh] overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Building2 className="w-6 h-6 mr-3" />
              <h2 className="text-xl font-bold">{building.name}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-6 space-y-6">
          <button
            onClick={onViewPanorama}
            className="w-full flex items-center justify-center px-4 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-md"
          >
            <Eye className="w-5 h-5 mr-2" />
            View Panorama
          </button>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Layers className="w-5 h-5 mr-2 text-indigo-500" />
              Select Floor
            </h3>
            <div className="space-y-3">
              {building.floors.map((floor) => (
                <button
                  key={floor.id}
                  onClick={() => handleFloorSelect(floor)}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-all ${
                    selectedFloor?.id === floor.id
                      ? 'bg-indigo-50 border-indigo-300 shadow-md'
                      : 'bg-gray-50 border-gray-200 hover:bg-indigo-50 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">{floor.name}</div>
                      <div className="text-sm text-gray-500">{floor.rooms.length} rooms</div>
                    </div>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {selectedFloor && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <MapPin className="w-5 h-5 mr-2 text-indigo-500" />
                Rooms on {selectedFloor.name}
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedFloor.rooms.map((room) => (
                  <div key={room.id} className="flex items-center space-x-2">
                    <button
                      onClick={() => onRoomSelect(room)}
                      className="flex-1 text-left px-4 py-3 rounded-lg border bg-white hover:bg-indigo-50 border-gray-200 hover:border-indigo-300 transition-all"
                    >
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-3 text-indigo-500" />
                        <div>
                          <div className="font-medium text-gray-900">{room.name}</div>
                          <div className="text-sm text-gray-500 capitalize">{room.type}</div>
                        </div>
                      </div>
                    </button>
                    {onToggleFavorite && (
                      <button
                        onClick={() => onToggleFavorite(room.id)}
                        className={`p-3 rounded-lg border transition-all ${
                          isFavorite?.(room.id)
                            ? 'bg-red-50 border-red-300 text-red-500'
                            : 'bg-gray-50 border-gray-200 hover:bg-red-50 hover:border-red-300 hover:text-red-500'
                        }`}
                        title={isFavorite?.(room.id) ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        <Heart className={`w-4 h-4 ${isFavorite?.(room.id) ? 'fill-current' : ''}`} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}