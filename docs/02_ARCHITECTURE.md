# Architektur · Zielzustand

App Router liefert Shell und getrennten Admin. Öffentlicher Browser lädt nur veröffentlichte Daten, berechnet Suche, Kartenfilter und Route lokal. Keine GPS-Daten in URLs, Logs oder Cache. DE/EN ohne URL-Präfix für stabile QR-Ziele. React-State für lokale Interaktion, kein zweiter Servercache im Admin. Karte und Viewer dynamisch, Text bleibt bei WebGL-Ausfall verfügbar.

Editor → gleichursprüngliche API → Sitzung und Objektprüfung → Schema → optimistische Versionsprüfung → Entwurf. Admin → erneute Validierung inkl. Graph → neue unveränderliche Revision und Audit in einer Transaktion. Rollback erzeugt eine weitere Revision. Nur deren öffentliche Projektion darf im Offline-Speicher landen. Authentisierte Antworten sowie Fehler nie cachen. Medien erst nach Prüfung und Publikation sichtbar.

## Zehn Risiken und Gegenproben

1. Verwechslung Test/Real: getrennte Netze, Marker und Druckhinweis.
2. Fehlende Breite: keine stufenlose Freigabe; Test mit null.
3. Aufzug defekt: kein Liveversprechen; redaktionelle Sperre.
4. Gleichzeitige Änderungen: erwartete Version, 409 und neu laden.
5. Rechtesprung durch Umhängen: alte und neue Eltern prüfen.
6. Ungültiger Import: Vorschau und atomare Ablehnung.
7. Offline-Mischstand: komplette Version vor Umschalten prüfen.
8. WebGL-Verlust: unabhängige Textnavigation.
9. Speicherverbrauch: Bildpixel und Upload begrenzen, Viewer abbauen.
10. Ausfall der Quelle: geprüften lokalen Extrakt erhalten, Fehlerobjekte erkennen.

Siehe [Daten](adr/001-data.md), [Karte](adr/002-map.md), [Zugriff](adr/003-access.md), [Client](adr/004-client.md).

[Offline und QR](adr/005-offline.md). Node 25 war der Audit-Host; Ziel ist bewusst Node 24 LTS. Suchbudget 50 ms für die Berechnung, unter 100 ms einschließlich Anzeige. Keine Konten oder schreibbaren Daten aus dem Prototyp migrieren; initial leere Rechtevergabe, Aufbau über lokale Betreiberkonfiguration. ICU-Ausbau jenseits DE/EN ist keine Lieferanforderung.
