# Ausgangsstand 6f0335d · 13.12.2026

Vollständige Prüfung des Anwendungscodes, der Konfiguration und JSON-Daten. Node 25.2.1, macOS. `npm ci`: ERESOLVE (Pannellum-Wrapper verlangt React 16). Nur zur Bestandsaufnahme `npm ci --legacy-peer-deps`: 19 Meldungen, davon laut `npm audit --omit=dev` sieben im Produktionsbaum (1 kritisch, 5 hoch, 1 mittel). `npm run build` erfolgreich; `npm run lint`: 5 Fehler, 5 Warnungen (any, Effekt, ungenutzte Variablen). Keine Tests oder CI.

Playwright gegen `npm run dev -- --hostname 127.0.0.1 --port 3218`, Chrome Dev: vier `.custom-marker` im DOM. A001 eingeben und Lecture Hall A001 klicken → Alert „Selected: Lecture Hall A001“, Gebäudemenü mit drei Etagen, keine Raumkarte. Neu laden → Admin Mode ohne Login → Statistik 4 Gebäude, 11 Etagen, 46 Räume, 8 Typen. Gebäude QA-demo hinzugefügt und sichtbar; nach Reload und erneutem Öffnen 0 Treffer. Keine dauerhafte Änderung. Keine Laufzeitaussage zu Kacheln, Panorama, Import, Export oder Favoriten.

## Entscheidungen aus der Codeprüfung

| Modul | Befund und Entscheidung |
|---|---|
| App Router, TS, PostCSS, ESLint | strict und App-Struktur behalten, Abhängigkeiten aktualisieren; Build allein übersieht Lint. |
| Layout, globals, page | Neu gestalten: Arial überschreibt geladene Schriften, konkurrierende Farbmodi, Admin statisch importiert, starre Kartenhöhe. |
| useUniNav | Neu: mehrfaches Flatten, ungeschütztes JSON.parse, Effekte überschreiben Einstellungen, Auswahl nach Namen mehrdeutig. IDs speichern. |
| SearchBar / BuildingMenu | Neu: klickbare divs, kein Leerzustand, kein Dialogfokus, abgeschnittene Inhalte, Etage nur lokal und console.log. |
| MapComponent | Neu: externe Rasterkacheln und private Icon-API, keine Flächen, kein Wegenetz. |
| PanoramaComponent / beide d.ts | Entfernen: fremde Bilder wiederholt als Campus, statischer Infopunkt, kein Fehlerpfad, ungesicherte Typen. |
| AdminPanel | Neu: stale Objektkopien nach Änderungen, kein Umbenennen von Gebäude/Etage, Import ohne Schema, fehlende Persistenz und Zugriffskontrolle. Kein schreibbarer Server im Altstand. |
| buildings.json | Nicht migrieren: unbestätigte Personennamen, wiederholte Etagen-IDs, keine Herkunft, Koordinatenreihenfolge nicht GeoJSON. |

Unabhängige Reviews bestätigten Fokusprobleme und fehlende Servergrenzen. Keine realen Wege aus Markerpositionen ableiten. Kein Offline-Cache, Datenschutztext, Routing, Mehrsprachigkeit oder Monitoring vorgefunden.
