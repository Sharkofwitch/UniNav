# UniNav - University of Paderborn Campus Navigation (Next.js)

A modern, complex web-based navigation app replicating Apple Maps and Street View for the University of Paderborn campus, built with Next.js, React, and TypeScript.

## Features
- **Interactive Map**: Built with React Leaflet, centered on Paderborn University with clickable building markers.
- **Room Search**: Global search bar to find any room across all buildings and floors.
- **Building Selection**: Click on a building marker to open a detailed menu with floor selection and room options.
- **360° Panoramas**: Immersive views using Pannellum, switchable via building menus.
- **Admin Panel**: Complete campus management interface for adding, editing, and deleting buildings, floors, and rooms.
- **Data Management**: Export/import building data, view statistics, and manage room types.
- **Modern UI**: Tailwind CSS for responsive, gradient-based design with animations and modals.
- **Complex Structures**: Hierarchical data for buildings, floors, and rooms with dynamic interactions.

## Getting Started
1. Navigate to the `nextjs-app` directory.
2. Install dependencies: `npm install`
3. Run the development server: `npm run dev`
4. Open `http://localhost:3000` in your browser.

## Usage
- **Search**: Use the search bar to find rooms by name or ID.
- **Map Interaction**: Click on building markers to open the building menu.
- **Building Menu**: Select floors to view rooms, or click "View Panorama" to switch the panorama.
- **Panorama**: Explore 360° views with interactive hotspots.
- **Admin Mode**: Click "Admin Mode" in the header to access the management interface.

## Admin Features
- **Statistics Dashboard**: View total buildings, floors, rooms, and room type distribution.
- **Building Management**: Add, edit, and delete buildings with GPS coordinates.
- **Floor Management**: Create and remove floors within buildings.
- **Room Management**: Add, edit, and delete rooms with different types (lecture halls, labs, offices, etc.).
- **Data Export/Import**: Download campus data as JSON or upload existing configurations.
- **Real-time Updates**: All changes are immediately reflected in the main application.

## Data Structure
- Buildings, floors, and rooms are stored in `src/data/buildings.json`.
- Add more data or integrate with a backend for real-time updates.
- Supports 8 room types: lecture halls, classrooms, labs, offices, cafeterias, libraries, auditoriums, and conference rooms.

## Technologies
- Next.js (React framework)
- TypeScript
- Tailwind CSS
- React Leaflet (maps)
- Pannellum React (panoramas)
- Lucide React (icons)

## Customization
- Update `src/data/buildings.json` with real campus data.
- Replace placeholder panoramas with actual 360° images.
- Extend components for additional features like indoor maps or routing.
- Modify room types and icons in the AdminPanel component.
