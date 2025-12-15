'use client';

import { useState, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Settings, Moon, Sun, Heart, Clock, X } from 'lucide-react';
import { useUniNav } from '../hooks/useUniNav';
import SearchBar from '../components/SearchBar';
import BuildingMenu from '../components/BuildingMenu';
import AdminPanel from '../components/AdminPanel';

// Dynamically import components that use browser-only APIs
const MapComponent = dynamic(() => import('../components/MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
      <div className="text-gray-500 dark:text-gray-400">Loading map...</div>
    </div>
  ),
});

const PanoramaComponent = dynamic(() => import('../components/PanoramaComponent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
      <div className="text-gray-500 dark:text-gray-400">Loading panorama...</div>
    </div>
  ),
});

export default function Home() {
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [showRecentSearches, setShowRecentSearches] = useState(false);
  const {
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
  } = useUniNav();

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      isDarkMode
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-indigo-900'
        : 'bg-gradient-to-br from-indigo-50 via-white to-cyan-50'
    }`}>
      <header className={`backdrop-blur-md shadow-lg border-b transition-colors duration-300 ${
        isDarkMode
          ? 'bg-gray-900/80 border-gray-700'
          : 'bg-white/80 border-gray-200'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className={`text-4xl font-bold bg-gradient-to-r transition-all duration-300 ${
                isDarkMode
                  ? 'from-indigo-400 to-cyan-400'
                  : 'from-indigo-600 to-cyan-600'
              } bg-clip-text text-transparent`}>
                UniNav
              </h1>
              <p className={`text-lg mt-1 transition-colors duration-300 ${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
                Navigate University of Paderborn
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <SearchBar
                  rooms={allRooms}
                  onRoomSelect={handleRoomSelect}
                  isDarkMode={isDarkMode}
                />
                {recentSearches.length > 0 && (
                  <button
                    onClick={() => setShowRecentSearches(!showRecentSearches)}
                    className={`absolute right-2 top-2 p-1 rounded transition-colors ${
                      isDarkMode
                        ? 'hover:bg-gray-700 text-gray-400'
                        : 'hover:bg-gray-100 text-gray-500'
                    }`}
                    title="Recent searches"
                  >
                    <Clock className="w-4 h-4" />
                  </button>
                )}
                {showRecentSearches && (
                  <div className={`absolute top-full mt-1 right-0 w-64 rounded-lg shadow-lg border z-50 transition-colors ${
                    isDarkMode
                      ? 'bg-gray-800 border-gray-700'
                      : 'bg-white border-gray-200'
                  }`}>
                    <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                      <div className="flex items-center justify-between">
                        <h3 className={`text-sm font-medium ${
                          isDarkMode ? 'text-gray-200' : 'text-gray-900'
                        }`}>
                          Recent Searches
                        </h3>
                        <button
                          onClick={clearRecentSearches}
                          className={`text-xs px-2 py-1 rounded transition-colors ${
                            isDarkMode
                              ? 'text-gray-400 hover:bg-gray-700'
                              : 'text-gray-500 hover:bg-gray-100'
                          }`}
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      {recentSearches.map((search, index) => (
                        <button
                          key={index}
                          className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                            isDarkMode
                              ? 'text-gray-300 hover:bg-gray-700'
                              : 'text-gray-700 hover:bg-gray-50'
                          }`}
                          onClick={() => {
                            const room = allRooms.find(r => r.name === search);
                            if (room) handleRoomSelect(room);
                            setShowRecentSearches(false);
                          }}
                        >
                          {search}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={toggleDarkMode}
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode
                    ? 'bg-gray-700 text-yellow-400 hover:bg-gray-600'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button
                onClick={() => setIsAdminMode(!isAdminMode)}
                className={`flex items-center px-4 py-2 rounded-lg transition-all ${
                  isAdminMode
                    ? 'bg-purple-500 text-white hover:bg-purple-600'
                    : isDarkMode
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Settings className="w-4 h-4 mr-2" />
                {isAdminMode ? 'Exit Admin' : 'Admin Mode'}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isAdminMode ? (
          <AdminPanel
            buildings={buildings}
            onUpdateBuildings={updateBuildings}
            onClose={() => setIsAdminMode(false)}
          />
        ) : currentPanorama ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className={`text-2xl font-bold transition-colors duration-300 ${
                isDarkMode ? 'text-gray-100' : 'text-gray-900'
              }`}>
                360° View
              </h2>
              <button
                onClick={closePanorama}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  isDarkMode
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Back to Map
              </button>
            </div>
            <Suspense fallback={
              <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
                <div className="text-gray-500">Loading panorama...</div>
              </div>
            }>
            <div className="h-96 rounded-lg overflow-hidden">
              <PanoramaComponent
                image={currentPanorama}
                onClose={closePanorama}
              />
            </div>
            </Suspense>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className={`text-2xl font-bold mb-2 transition-colors duration-300 ${
                isDarkMode ? 'text-gray-100' : 'text-gray-900'
              }`}>
                Campus Map
              </h2>
              <p className={`transition-colors duration-300 ${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
                Click on a building to explore rooms and floors
              </p>
            </div>

            <div className="relative h-96">
              <Suspense fallback={
                <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-gray-500">Loading map...</div>
                </div>
              }>
                <MapComponent
                  buildings={buildings}
                  selectedBuilding={selectedBuilding}
                  onBuildingClick={handleBuildingClick}
                />
              </Suspense>

              {selectedBuilding && (
                <BuildingMenu
                  building={selectedBuilding}
                  onClose={closeBuildingMenu}
                  onFloorSelect={handleFloorSelect}
                  onRoomSelect={handleRoomSelect}
                  onViewPanorama={handleViewPanorama}
                  onToggleFavorite={toggleFavorite}
                  isFavorite={isFavorite}
                />
              )}
            </div>

            {/* Favorites Section */}
            {favorites.length > 0 && (
              <div className={`rounded-lg p-4 transition-colors duration-300 ${
                isDarkMode ? 'bg-gray-800/50 border border-gray-700' : 'bg-white/50 border border-gray-200'
              }`}>
                <div className="flex items-center mb-3">
                  <Heart className={`w-5 h-5 mr-2 ${
                    isDarkMode ? 'text-red-400' : 'text-red-500'
                  }`} />
                  <h3 className={`text-lg font-semibold transition-colors duration-300 ${
                    isDarkMode ? 'text-gray-100' : 'text-gray-900'
                  }`}>
                    Favorite Rooms
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {favorites.map(favId => {
                    const room = allRooms.find(r => r.id === favId);
                    if (!room) return null;
                    return (
                      <button
                        key={favId}
                        onClick={() => handleRoomSelect(room)}
                        className={`p-3 rounded-lg text-left transition-all duration-200 ${
                          isDarkMode
                            ? 'bg-gray-700 hover:bg-gray-600 border border-gray-600'
                            : 'bg-white hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className={`font-medium transition-colors duration-300 ${
                              isDarkMode ? 'text-gray-100' : 'text-gray-900'
                            }`}>
                              {room.name}
                            </p>
                            <p className={`text-sm transition-colors duration-300 ${
                              isDarkMode ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                              {room.type}
                            </p>
                          </div>
                          <Heart className={`w-4 h-4 ${
                            isDarkMode ? 'text-red-400' : 'text-red-500'
                          }`} fill="currentColor" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
