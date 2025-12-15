'use client';

import { Pannellum } from 'pannellum-react';
import { useState } from 'react';
import { X, RotateCcw, ZoomIn, ZoomOut, Compass } from 'lucide-react';

interface PanoramaComponentProps {
  image: string;
  onClose: () => void;
}

export default function PanoramaComponent({ image, onClose }: PanoramaComponentProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className="relative w-full h-full bg-black">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/70 to-transparent p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center text-white">
            <Compass className="w-5 h-5 mr-2" />
            <span className="font-medium">360° Campus View</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {/* Panorama */}
      <Pannellum
        width="100%"
        height="100%"
        image={image}
        pitch={10}
        yaw={180}
        hfov={110}
        autoLoad
        onLoad={() => {
          console.log('Panorama loaded');
          setIsLoaded(true);
        }}
        compass
        showControls={true}
        mouseZoom={true}
        hotSpots={[
          {
            pitch: 0,
            yaw: 0,
            type: 'info',
            text: 'Welcome to the campus! Drag to look around.',
            cssClass: 'custom-hotspot',
          },
        ]}
      />

      {/* Loading overlay */}
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-lg font-medium">Loading panorama...</p>
          </div>
        </div>
      )}

      {/* Instructions */}
      {isLoaded && (
        <div className="absolute bottom-4 left-4 right-4 z-10">
          <div className="bg-black/70 backdrop-blur-sm rounded-lg p-3 text-white text-sm">
            <p>🖱️ Drag to look around • 🔍 Scroll to zoom • 📍 Click hotspots for info</p>
          </div>
        </div>
      )}
    </div>
  );
}