# UniNav · Abnahmestand 14.12.2026

**Entscheidung: für lokale Erprobung geeignet, keine Produktionsfreigabe.** Die Außenkarte nutzt einen lokalen OSM-Ausschnitt mit 89 Orten. 21 haben einen direkt angeschlossenen Eingang. Das ist keine Begehung. Aus dem realen Netz lässt sich derzeit keine verifizierte stufenlose Verbindung ableiten.

Die [Startanleitung und Redaktion](../README.md) beschreibt den Betrieb. Zum Ausprobieren `/r/O2.267?demo` öffnen, „Route“ wählen und zwischen Standard und Barrierefrei wechseln. Zwei erfundene Gebäude und zwei Standpunkte mit demselben CC0-Foto dienen ausschließlich der Erprobung.

## Lokale Ergebnisse

|Prüfung|Befund|
|---|---|
|Produktionsbuild, Lint, strikte Typprüfung|Erfolgreich. `npm audit` meldete zum Prüfzeitpunkt keine bekannten Schwachstellen.|
|Kernlogik|91 Unit-Tests bestanden. Modell, Suche und Routing zusammen: 96,81 % Statements, 91,60 % Branches, 98,71 % Zeilen.|
|Chromium|46/46 im Gesamtlauf einschließlich paralleler Entwürfe und Rollback. Die Tests berühren alle acht Szenarien; Einschränkungen unten.|
|Suche|Vier Eingaben bei 20.011 Indexeinträgen: 6,1–42,5 ms im letzten Gesamtlauf. Kein Perzentil über alle Anfragen.|
|[Lighthouse mobil](quality/lighthouse.json)|93 Performance, 100 Barrierefreiheit, 96 Best Practices. Simulierte Drosselung, LCP 871 ms, CLS 0, TBT 306 ms. LCP erfasst die Adresse, nicht die bedienbare Karte.|
|Zugänglichkeit|axe ohne serious/critical auf Start, Demo-Raum und Login in beiden Farbschemata bei 320 px.|
|Betrieb|Frischer lokaler Klon unter Node 24, Installation, Datenbank, Dev-Server, Health und Demo-Route erfolgreich. SQLite-Kopie separat wiederhergestellt und beide Graphen geprüft.|

Die 30 Bildschirmaufnahmen zeigen [Karte](quality/map/), [Routen](quality/routes/), [Tour](quality/tour/), [Verwaltung](quality/admin/) und [Galerie](quality/gallery/) jeweils in 390, 820 und 1440 px, hell und dunkel. Zum Aktualisieren `UNINAV_CAPTURE=1 npm run test:e2e`. Der normale Testlauf schreibt nach `test-results/`.

## Fehlende Nachweise und Maßnahmen

1. **Daten und Navigation:** Freigegebene Grundrisse, Eingangslagen, Türbreiten, Aufzüge und Bildrechte mit der Hochschule klären. Vor Veröffentlichung Wege vor Ort mit Betroffenen abgehen. Bis dahin Demo und ungeprüfte Außenwege getrennt halten.
2. **Redaktion:** S7 läuft für die grafische Bearbeitung als Admin. Der Gebäuderedakteur darf nur bestehende Raumtexte und Kapazitäten ändern. Bereichsgebundene Plan- und Graphbearbeitung, vollständiges Campus-CRUD und den gesamten Panorama-Import vor der Abnahme mit getrennten Konten testen.
3. **Geräte und Bedienung:** S4 prüft Hotspotwechsel, Position, Blickrichtung per Tastatur und Fokus nach Escape. S6 dekodiert die gerenderte Druckansicht und öffnet das Ziel in einem frischen Browserkontext ohne Standortrechte. Gyroskop, Fokus mit Screenreader, Ausdruck und Scan auf zweitem Gerät, Installation, Offline-Upgrade, INP und Bildrate auf Referenzgeräten prüfen. Safari, Firefox und Edge einschließlich Vorversionen ausstehend.
4. **Betrieb und Qualität:** Den neuen Compose-Job mit leerem und bestehendem Volume in der Remote-CI ausführen. Die zwei Nachprüfungen der jüngsten Änderungen decken nicht die gesamte Anwendung ab. Vollständige Qualitätsrunden sowie Sicherheits-, Datenschutz- und Lizenzprüfung abschließen. Lokale Messungen begründen keine pauschale Bewertung von mindestens 9/10.

Die [Nachweismatrix](quality/TRACE.md) verknüpft FR-01–31 und NFR-01–11 mit Tests und Grenzen. Das [Prüfprotokoll](quality/QUALITY_LOG.md) enthält Fehlversuche und Korrekturen.
