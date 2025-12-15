'use client';

import { useState } from 'react';
import { Search, MapPin } from 'lucide-react';

interface Room {
  id: string;
  name: string;
  type: string;
}

interface SearchBarProps {
  rooms: Room[];
  onRoomSelect: (room: Room) => void;
  isDarkMode?: boolean;
}

export default function SearchBar({ rooms, onRoomSelect, isDarkMode = false }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [filteredRooms, setFilteredRooms] = useState<Room[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    if (value) {
      const filtered = rooms.filter(room =>
        room.name.toLowerCase().includes(value.toLowerCase()) ||
        room.id.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredRooms(filtered);
      setIsOpen(true);
    } else {
      setFilteredRooms([]);
      setIsOpen(false);
    }
  };

  const handleSelect = (room: Room) => {
    onRoomSelect(room);
    setQuery('');
    setFilteredRooms([]);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <div className={`flex items-center rounded-full shadow-md px-4 py-2 focus-within:ring-2 transition-all ${
        isDarkMode
          ? 'bg-gray-700 focus-within:ring-indigo-400'
          : 'bg-gray-100 focus-within:ring-indigo-500'
      }`}>
        <Search className={`w-5 h-5 mr-2 ${
          isDarkMode ? 'text-gray-400' : 'text-gray-400'
        }`} />
        <input
          type="text"
          placeholder="Search for rooms..."
          value={query}
          onChange={handleSearch}
          className={`flex-1 bg-transparent outline-none placeholder-gray-400 ${
            isDarkMode ? 'text-gray-200' : 'text-gray-700'
          }`}
        />
      </div>
      {isOpen && filteredRooms.length > 0 && (
        <div className={`absolute top-full mt-2 rounded-lg shadow-xl w-full max-h-64 overflow-y-auto z-10 border ${
          isDarkMode
            ? 'bg-gray-800 border-gray-700'
            : 'bg-white border-gray-200'
        }`}>
          {filteredRooms.map((room) => (
            <div
              key={room.id}
              onClick={() => handleSelect(room)}
              className={`px-4 py-3 cursor-pointer transition-colors border-b last:border-b-0 ${
                isDarkMode
                  ? 'hover:bg-gray-700 border-gray-700 text-gray-200'
                  : 'hover:bg-indigo-50 border-gray-100 text-gray-900'
              }`}
            >
              <div className="flex items-center">
                <MapPin className={`w-4 h-4 mr-3 ${
                  isDarkMode ? 'text-indigo-400' : 'text-indigo-500'
                }`} />
                <div>
                  <div className={`font-semibold ${
                    isDarkMode ? 'text-gray-100' : 'text-gray-900'
                  }`}>
                    {room.name}
                  </div>
                  <div className={`text-sm capitalize ${
                    isDarkMode ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    {room.type} • {room.id}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}