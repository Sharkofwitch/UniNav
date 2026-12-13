# Testplan · Freigabe nur mit Messung

S1–S8 aus der Matrix mobil und Desktop je hell/dunkel, zusätzlich Screenshots 390/820/1440. Browserfehler und fehlgeschlagene Requests protokollieren. Admin gegen isolierte Testdatenbank, zwei gleichzeitige Clients. Keine Freigabe durch reine Unit-Tests.

|NFR|Nachweis|
|---|---|
|01|Lighthouse mobil 4G ≥90/100/95; Android-Gerät LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,05, 60 fps, initial ohne Karte ≤200 KB gzip|
|02|60 Suchfälle, 20.000 Datensätze, ≤50 ms im Browser|
|03|Campusgraph ≤200 ms, Kosten mit Referenz vergleichen, Symmetrie nur bei ungerichteten gleichen Kosten, Dreiecksungleichung und alle Kantentypen|
|04|WCAG 2.2 AA: axe ohne serious/critical, Tastatur, Screenreader, 320 px, 200 %, reduzierte Bewegung, 44 px, Text ≥4,5:1|
|05|Jede Adminroute anonym und je Rolle, falscher Origin, Bereich, gesperrte Sitzung, Rate, XSS, Bildtyp/-größe, CSP, npm audit|
|06|Netzwerkprotokoll ohne Standort oder Tracker, lokale Fonts, Datenschutztext|
|07|Leere DB migrieren, Backup wiederherstellen, Health prüfen|
|08|strict, Lint ohne Warnungen, Kernabdeckung ≥85 %|
|09|Safari ab iOS 16, Chrome, Edge und Firefox aktuell und Vorgänger|
|10|Sauberer Klon: npm install, db:setup, dev, Docker Compose mit Beispielumgebung|
|11|Lizenzinventar und sichtbare Attribution prüfen|

Chaos: Slow 3G, Offline-Neustart, Datenbank leer und 10.000 Räume, fehlende Standortrechte. Maximal fünf Iterationen, keine Freigabe bei P0/P1 oder fehlender Evidenz. Zwei unabhängige saubere Kritikdurchläufe erforderlich.
