import { useState, useEffect } from 'react';
import buildingsData from '../data/buildings.json';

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

export function useUniNav() {
  // Initialize state directly with data to avoid useEffect setState issues
  const [buildings, setBuildings] = useState<Building[]>(buildingsData as Building[]);
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [currentPanorama, setCurrentPanorama] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Load preferences from localStorage on mount
  useEffect(() => {
    const savedDarkMode = localStorage.getItem('uninav-dark-mode');
    const savedFavorites = localStorage.getItem('uninav-favorites');
    const savedRecentSearches = localStorage.getItem('uninav-recent-searches');

    if (savedDarkMode) {
      setIsDarkMode(JSON.parse(savedDarkMode));
    }
    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites));
    }
    if (savedRecentSearches) {
      setRecentSearches(JSON.parse(savedRecentSearches));
    }
  }, []);

  // Save preferences to localStorage
  useEffect(() => {
    localStorage.setItem('uninav-dark-mode', JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('uninav-favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('uninav-recent-searches', JSON.stringify(recentSearches));
  }, [recentSearches]);

  // Calculate all rooms dynamically from current buildings
  const allRooms = buildings.flatMap((building: Building) =>
    building.floors.flatMap((floor: Floor) => floor.rooms)
  );

  const handleBuildingClick = (building: Building) => {
    setSelectedBuilding(building);
  };

  const handleRoomSelect = (room: Room) => {
    const building = buildings.find(b =>
      b.floors.some(f => f.rooms.some(r => r.id === room.id))
    );
    if (building) {
      setSelectedBuilding(building);
    }
    // Add to recent searches
    setRecentSearches(prev => {
      const newSearches = [room.name, ...prev.filter(s => s !== room.name)].slice(0, 5);
      return newSearches;
    });
    alert(`Selected: ${room.name}`);
  };

  const handleFloorSelect = (floor: Floor) => {
    console.log('Selected floor:', floor);
  };

  const handleViewPanorama = () => {
    if (selectedBuilding) {
      setCurrentPanorama(selectedBuilding.panorama);
    }
  };

  const closeBuildingMenu = () => {
    setSelectedBuilding(null);
  };

  const closePanorama = () => {
    setCurrentPanorama(null);
  };

  const updateBuildings = (newBuildings: Building[]) => {
    setBuildings(newBuildings);
  };

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  const toggleFavorite = (roomId: string) => {
    setFavorites(prev => {
      if (prev.includes(roomId)) {
        return prev.filter(id => id !== roomId);
      } else {
        return [...prev, roomId];
      }
    });
  };

  const isFavorite = (roomId: string) => {
    return favorites.includes(roomId);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
  };

  return {
    buildings,
    selectedBuilding,
    currentPanorama,
    allRooms,
    isDarkMode,
    favorites,
    recentSearches,
    handleBuildingClick,
    handleRoomSelect,
    handleFloorSelect,
    handleViewPanorama,
    closeBuildingMenu,
    closePanorama,
    updateBuildings,
    toggleDarkMode,
    toggleFavorite,
    isFavorite,
    clearRecentSearches,
  };
}