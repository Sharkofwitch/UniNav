'use client';

import { useState } from 'react';
import { Plus, Edit, Trash2, Save, X, Building2, MapPin, Layers, Users, Coffee, BookOpen, FlaskConical, Briefcase, Download, Upload, BarChart3 } from 'lucide-react';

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

interface AdminPanelProps {
  buildings: Building[];
  onUpdateBuildings: (buildings: Building[]) => void;
  onClose: () => void;
}

const roomTypes = [
  { value: 'lecture', label: 'Lecture Hall', icon: Users },
  { value: 'classroom', label: 'Classroom', icon: BookOpen },
  { value: 'lab', label: 'Laboratory', icon: FlaskConical },
  { value: 'office', label: 'Office', icon: Briefcase },
  { value: 'cafeteria', label: 'Cafeteria', icon: Coffee },
  { value: 'library', label: 'Library', icon: BookOpen },
  { value: 'auditorium', label: 'Auditorium', icon: Users },
  { value: 'conference', label: 'Conference Room', icon: Users },
];

export default function AdminPanel({ buildings, onUpdateBuildings, onClose }: AdminPanelProps) {
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<Floor | null>(null);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [newRoom, setNewRoom] = useState({ name: '', type: 'classroom' });
  const [newFloor, setNewFloor] = useState({ name: '' });
  const [newBuilding, setNewBuilding] = useState({
    name: '',
    coords: [51.708056, 8.772222] as [number, number],
    panorama: 'https://pannellum.org/images/alma.jpg'
  });

  // Calculate statistics
  const stats = {
    totalBuildings: buildings.length,
    totalFloors: buildings.reduce((acc, b) => acc + b.floors.length, 0),
    totalRooms: buildings.reduce((acc, b) => acc + b.floors.reduce((acc2, f) => acc2 + f.rooms.length, 0), 0),
    roomTypes: buildings.reduce((acc, b) => {
      b.floors.forEach(floor => {
        floor.rooms.forEach(room => {
          acc[room.type] = (acc[room.type] || 0) + 1;
        });
      });
      return acc;
    }, {} as Record<string, number>),
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(buildings, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = 'university-buildings.json';

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const importedBuildings = JSON.parse(e.target?.result as string);
          onUpdateBuildings(importedBuildings);
          alert('Data imported successfully!');
        } catch (error) {
          alert('Error importing data. Please check the file format.');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleAddRoom = () => {
    if (!selectedFloor || !newRoom.name.trim()) return;

    const roomId = `room-${selectedBuilding?.id}-${Date.now()}`;
    const room: Room = {
      id: roomId,
      name: newRoom.name,
      type: newRoom.type,
    };

    const updatedBuildings = buildings.map(building => {
      if (building.id === selectedBuilding?.id) {
        return {
          ...building,
          floors: building.floors.map(floor => {
            if (floor.id === selectedFloor.id) {
              return {
                ...floor,
                rooms: [...floor.rooms, room],
              };
            }
            return floor;
          }),
        };
      }
      return building;
    });

    onUpdateBuildings(updatedBuildings);
    setNewRoom({ name: '', type: 'classroom' });
  };

  const handleEditRoom = (room: Room) => {
    setEditingRoom(room);
  };

  const handleSaveRoom = () => {
    if (!editingRoom || !selectedFloor) return;

    const updatedBuildings = buildings.map(building => {
      if (building.id === selectedBuilding?.id) {
        return {
          ...building,
          floors: building.floors.map(floor => {
            if (floor.id === selectedFloor.id) {
              return {
                ...floor,
                rooms: floor.rooms.map(room =>
                  room.id === editingRoom.id ? editingRoom : room
                ),
              };
            }
            return floor;
          }),
        };
      }
      return building;
    });

    onUpdateBuildings(updatedBuildings);
    setEditingRoom(null);
  };

  const handleDeleteRoom = (roomId: string) => {
    if (!selectedFloor) return;

    const updatedBuildings = buildings.map(building => {
      if (building.id === selectedBuilding?.id) {
        return {
          ...building,
          floors: building.floors.map(floor => {
            if (floor.id === selectedFloor.id) {
              return {
                ...floor,
                rooms: floor.rooms.filter(room => room.id !== roomId),
              };
            }
            return floor;
          }),
        };
      }
      return building;
    });

    onUpdateBuildings(updatedBuildings);
  };

  const handleAddFloor = () => {
    if (!selectedBuilding || !newFloor.name.trim()) return;

    const floorId = `floor-${selectedBuilding.id}-${Date.now()}`;
    const floor: Floor = {
      id: floorId,
      name: newFloor.name,
      rooms: [],
    };

    const updatedBuildings = buildings.map(building => {
      if (building.id === selectedBuilding.id) {
        return {
          ...building,
          floors: [...building.floors, floor],
        };
      }
      return building;
    });

    onUpdateBuildings(updatedBuildings);
    setNewFloor({ name: '' });
  };

  const handleAddBuilding = () => {
    if (!newBuilding.name.trim()) return;

    const buildingId = `building-${Date.now()}`;
    const building: Building = {
      id: buildingId,
      name: newBuilding.name,
      coords: newBuilding.coords,
      floors: [],
      panorama: newBuilding.panorama,
    };

    onUpdateBuildings([...buildings, building]);
    setNewBuilding({
      name: '',
      coords: [51.708056, 8.772222],
      panorama: 'https://pannellum.org/images/alma.jpg'
    });
  };

  const handleDeleteBuilding = (buildingId: string) => {
    if (confirm('Are you sure you want to delete this building and all its floors and rooms?')) {
      const updatedBuildings = buildings.filter(b => b.id !== buildingId);
      onUpdateBuildings(updatedBuildings);
      if (selectedBuilding?.id === buildingId) {
        setSelectedBuilding(null);
        setSelectedFloor(null);
      }
    }
  };

  const handleDeleteFloor = (floorId: string) => {
    if (!selectedBuilding) return;
    if (confirm('Are you sure you want to delete this floor and all its rooms?')) {
      const updatedBuildings = buildings.map(building => {
        if (building.id === selectedBuilding.id) {
          return {
            ...building,
            floors: building.floors.filter(floor => floor.id !== floorId),
          };
        }
        return building;
      });
      onUpdateBuildings(updatedBuildings);
      if (selectedFloor?.id === floorId) {
        setSelectedFloor(null);
      }
    }
  };

  const getRoomTypeIcon = (type: string) => {
    const roomType = roomTypes.find(rt => rt.value === type);
    return roomType ? roomType.icon : MapPin;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Building2 className="w-6 h-6 mr-3" />
              <h2 className="text-xl font-bold">Campus Administration</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Statistics and Actions */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-lg text-white">
              <div className="flex items-center">
                <Building2 className="w-8 h-8 mr-3" />
                <div>
                  <div className="text-2xl font-bold">{stats.totalBuildings}</div>
                  <div className="text-sm opacity-90">Buildings</div>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-r from-green-500 to-green-600 p-4 rounded-lg text-white">
              <div className="flex items-center">
                <Layers className="w-8 h-8 mr-3" />
                <div>
                  <div className="text-2xl font-bold">{stats.totalFloors}</div>
                  <div className="text-sm opacity-90">Floors</div>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-4 rounded-lg text-white">
              <div className="flex items-center">
                <MapPin className="w-8 h-8 mr-3" />
                <div>
                  <div className="text-2xl font-bold">{stats.totalRooms}</div>
                  <div className="text-sm opacity-90">Rooms</div>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-4 rounded-lg text-white">
              <div className="flex items-center">
                <BarChart3 className="w-8 h-8 mr-3" />
                <div>
                  <div className="text-2xl font-bold">{Object.keys(stats.roomTypes).length}</div>
                  <div className="text-sm opacity-90">Room Types</div>
                </div>
              </div>
            </div>
          </div>

          {/* Export/Import Actions */}
          <div className="mb-6 flex gap-4">
            <button
              onClick={handleExportData}
              className="flex items-center px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Data
            </button>
            <label className="flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors cursor-pointer">
              <Upload className="w-4 h-4 mr-2" />
              Import Data
              <input
                type="file"
                accept=".json"
                onChange={handleImportData}
                className="hidden"
              />
            </label>
          </div>

          {/* Room Types Breakdown */}
          <div className="mb-6 bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
              <BarChart3 className="w-5 h-5 mr-2 text-indigo-500" />
              Room Types Distribution
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(stats.roomTypes).map(([type, count]) => {
                const IconComponent = getRoomTypeIcon(type);
                return (
                  <div key={type} className="flex items-center p-3 bg-white rounded-lg border">
                    <IconComponent className="w-5 h-5 mr-3 text-indigo-500" />
                    <div>
                      <div className="font-medium text-gray-900 capitalize">{type}</div>
                      <div className="text-sm text-gray-500">{count} rooms</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Buildings List */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Building2 className="w-5 h-5 mr-2 text-indigo-500" />
                Buildings
              </h3>

              {/* Add Building */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Add New Building</h4>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Building name"
                    value={newBuilding.name}
                    onChange={(e) => setNewBuilding({ ...newBuilding, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.000001"
                      placeholder="Latitude"
                      value={newBuilding.coords[0]}
                      onChange={(e) => setNewBuilding({
                        ...newBuilding,
                        coords: [parseFloat(e.target.value) || 51.708056, newBuilding.coords[1]]
                      })}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                    />
                    <input
                      type="number"
                      step="0.000001"
                      placeholder="Longitude"
                      value={newBuilding.coords[1]}
                      onChange={(e) => setNewBuilding({
                        ...newBuilding,
                        coords: [newBuilding.coords[0], parseFloat(e.target.value) || 8.772222]
                      })}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                    />
                  </div>
                  <button
                    onClick={handleAddBuilding}
                    className="w-full flex items-center justify-center px-4 py-2 bg-indigo-500 text-white rounded-md hover:bg-indigo-600 transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Building
                  </button>
                </div>
              </div>

              {/* Buildings List */}
              <div className="space-y-2">
                {buildings.map((building) => (
                  <div key={building.id} className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedBuilding(building);
                        setSelectedFloor(null);
                      }}
                      className={`flex-1 text-left px-4 py-3 rounded-lg border transition-all ${
                        selectedBuilding?.id === building.id
                          ? 'bg-indigo-50 border-indigo-300 shadow-md'
                          : 'bg-white border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="font-medium text-gray-900">{building.name}</div>
                      <div className="text-sm text-gray-500">
                        {building.floors.length} floors • {building.floors.reduce((acc, floor) => acc + floor.rooms.length, 0)} rooms
                      </div>
                    </button>
                    <button
                      onClick={() => handleDeleteBuilding(building.id)}
                      className="p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                      title="Delete Building"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Floors and Rooms */}
            <div className="space-y-4">
              {selectedBuilding && (
                <>
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <Layers className="w-5 h-5 mr-2 text-indigo-500" />
                    Floors in {selectedBuilding.name}
                  </h3>

                  {/* Add Floor */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-3">Add New Floor</h4>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Floor name"
                        value={newFloor.name}
                        onChange={(e) => setNewFloor({ name: e.target.value })}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                      <button
                        onClick={handleAddFloor}
                        className="px-4 py-2 bg-indigo-500 text-white rounded-md hover:bg-indigo-600 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Floors List */}
                  <div className="space-y-2">
                    {selectedBuilding.floors.map((floor) => (
                      <div key={floor.id} className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedFloor(floor)}
                          className={`flex-1 text-left px-4 py-3 rounded-lg border transition-all ${
                            selectedFloor?.id === floor.id
                              ? 'bg-indigo-50 border-indigo-300 shadow-md'
                              : 'bg-white border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="font-medium text-gray-900">{floor.name}</div>
                          <div className="text-sm text-gray-500">{floor.rooms.length} rooms</div>
                        </button>
                        <button
                          onClick={() => handleDeleteFloor(floor.id)}
                          className="p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                          title="Delete Floor"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Room Management */}
            <div className="space-y-4">
              {selectedFloor && selectedBuilding && (
                <>
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <MapPin className="w-5 h-5 mr-2 text-indigo-500" />
                    Rooms in {selectedFloor.name}
                  </h3>

                  {/* Add Room */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-3">Add New Room</h4>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Room name"
                        value={newRoom.name}
                        onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                      <select
                        value={newRoom.type}
                        onChange={(e) => setNewRoom({ ...newRoom, type: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        {roomTypes.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={handleAddRoom}
                        className="w-full flex items-center justify-center px-4 py-2 bg-indigo-500 text-white rounded-md hover:bg-indigo-600 transition-colors"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Room
                      </button>
                    </div>
                  </div>

                  {/* Rooms List */}
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {selectedFloor.rooms.map((room) => {
                      const IconComponent = getRoomTypeIcon(room.type);
                      return (
                        <div
                          key={room.id}
                          className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                        >
                          {editingRoom?.id === room.id ? (
                            <div className="space-y-3">
                              <input
                                type="text"
                                value={editingRoom.name}
                                onChange={(e) => setEditingRoom({ ...editingRoom, name: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                              />
                              <select
                                value={editingRoom.type}
                                onChange={(e) => setEditingRoom({ ...editingRoom, type: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                              >
                                {roomTypes.map((type) => (
                                  <option key={type.value} value={type.value}>
                                    {type.label}
                                  </option>
                                ))}
                              </select>
                              <div className="flex gap-2">
                                <button
                                  onClick={handleSaveRoom}
                                  className="flex-1 flex items-center justify-center px-3 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors"
                                >
                                  <Save className="w-4 h-4 mr-2" />
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingRoom(null)}
                                  className="px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center">
                                <IconComponent className="w-5 h-5 mr-3 text-indigo-500" />
                                <div>
                                  <div className="font-medium text-gray-900">{room.name}</div>
                                  <div className="text-sm text-gray-500 capitalize">{room.type}</div>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleEditRoom(room)}
                                  className="p-2 text-blue-500 hover:bg-blue-50 rounded-md transition-colors"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteRoom(room.id)}
                                  className="p-2 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}