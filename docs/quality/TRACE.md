# Prüfnachweise · Stand 21.12.2026

## Erweiterung

|Szenario|Prüfung|Grenze|
|---|---|---|
|S9|`sheet.spec.ts`, `glass.spec.ts`, [Geräteprotokoll](perf/glass-balanced-750x402.json)|Mittelklassegerät und Integration offen|
|S10/S11|`avoid.spec.ts`, `profiles.spec.ts`, `route.spec.ts`, `unit/avoid.test.ts`|Kosten und Reihenfolge je Teilstrecke; veröffentlichte Sperren nach Versionsprüfung, offline letzter Stand|
|S12/S13|`live.spec.ts`, `unit/live.test.ts`, [DSFA](../14_DSFA_ENTWURF.md)|Einzelprozess, keine Rechtsfreigabe|
|S14|`layers.spec.ts`, [Herkunft](../adr/008-orthophoto.md)|Keine Geländevermessung|
|S15|`personal.spec.ts`: Migration, Export, Ablehnung, Vorschau, Bestätigung und Persistenz. `unit/personal.test.ts`, [Dialoge](dialogs/)|Einmalige Regeln bleiben an die laufende Route gebunden.|
|S16|`progress.spec.ts`, `route.spec.ts`|Synthetische GPS-Messungen|
|S17|`product.spec.ts`, `offline.spec.ts`, [Produktseite](../15_PRODUKTSEITE.md)|INP und physische Geräte offen|

## Ausgangsstand

„Teil“ bedeutet: der Test deckt einen Durchstich ab, nicht den gesamten Sollumfang. Testdateien sind unter `tests/` relativ adressiert. Für alle Szenarien gilt: Chromium ist keine Bestätigung für Safari oder ein Android-Gerät.

|FR|Implementierung|Nachweis|Grenze|
|---|---|---|---|
|01–03|`Overview`, `CampusMap`|[Karte](../../tests/e2e/campus.spec.ts), [Bilder](map/)|Teil: reale Höhen fehlen, keine Geisteretage, keine Referenzgeräte-FPS|
|04,10,11|`lib/search`, `Explorer`|[72 Suchfälle](../../tests/unit/search.test.ts), [20k im Browser](../../tests/e2e/search.spec.ts), [Entdecken](../../tests/e2e/discover.spec.ts)|Gruppierte Freitextsuche bis 40 Ergebnisse, exakte Kategorien in 80er-Schritten|
|05–07|`routing`, `Directions`|[Kern](../../tests/unit/routing.test.ts), [Integrität](../../tests/unit/integrity.test.ts), [S2/S3](../../tests/e2e/route.spec.ts)|Teil: keine Vor-Ort-Führung, keine Live-Aufzüge, GPS-Snapping nur Annäherung|
|08,09,12|`Explorer`, `Share`|[S1](../../tests/e2e/campus.spec.ts), [QR](../../tests/e2e/offline.spec.ts)|Teil: Druckansicht als Bild dekodiert und Ziel in frischem Browserkontext geprüft; kein Papierausdruck, keine Fotogalerie|
|13–16|`Tour`|[S4 und 20 Zyklen](../../tests/e2e/tour.spec.ts), [Wegpunktvorschau](tour/390-dark.png), [Leerzustand](../../tests/e2e/failures.spec.ts)|Teil: dasselbe Demo-Foto, schematischer Blickkegel, Gyro unbestätigt|
|17|`api/admin`, `db/admin`|[Rollen und Konflikt](../../tests/e2e/admin.spec.ts)|Drei lokale Rollen; kein SSO. Editor kann im Demo-Gebäude O Räume und interne Wege ergänzen und eigene Pläne einlesen.|
|18–20|`admin/page`, `PlanEditor`, `EdgeEditor`, `model`|[S7, Wegpunkt verschieben, Insel blockieren](../../tests/e2e/admin.spec.ts), [Graph](../../tests/unit/model.test.ts)|Campusname, Zoom und Wartezeit änderbar. Die zwei Datensätze bleiben fest, einzelne Felder nur per JSON.|
|21|`db/media`, `api/media`, `Tour`|[Upload, Freigabe, beide WebP-Größen und Widerruf nach Rollback](../../tests/e2e/admin.spec.ts)|Ältere Revisionen behalten ihre Medien.|
|22|`db/store`, `db/admin`|[Feldvergleich, Entwurf und Rollback](../../tests/e2e/admin.spec.ts)|Undo vor Speicherung, Rollback für veröffentlichte Revisionen.|
|23–25|`exchange`, `admin/page`|[Formate und mehrdeutige IDs](../../tests/unit/exchange.test.ts), [Qualitätsfilter und Medienreferenzen](../../tests/e2e/admin.spec.ts)|CSV/GeoJSON aktualisieren bestehende IDs, kein Archiv mit Binärdateien.|
|26,31|`api/feedback`, `Personal`, `admin/page`|[Manuelles Senden und Zugriffsrechte](../../tests/e2e/feedback.spec.ts)|Standardmäßig aus. Summen nach Kategorie und Campus, keine Einzelfälle oder Freitexte.|
|27|`scripts/pwa.mjs`, `scripts/offline.js`|[Kaltstart und QR](../../tests/e2e/offline.spec.ts)|Installation auf realem Gerät offen|
|28–30|`Explorer`, `Sheet`, `globals.css`|[Galerie](../../tests/e2e/gallery.spec.ts), [Englische Tour](../../tests/e2e/tour.spec.ts), [Deutsch](../../tests/e2e/campus.spec.ts)|Teil: Admin deutsch, keine ICU-Dateien, vereinfachte Sheet-Gestik|

|NFR|Beleg und Einschränkung|
|---|---|
|01|[Lighthouse](lighthouse.json) lokaler Lauf Phase 19, [Streuung](QUALITY_LOG.md). LCP des Ladezustands; INP und reale Bildrate offen.|
|02–03|Such- und Routingtests wie oben; A* gegen unabhängige Kantenrelaxation ab A zu allen 21 verknüpften Orten, Standardprofil. Routengrenze in Node gemessen, nicht auf physischem Gerät.|
|04|[axe und Tastatur](../../tests/e2e/a11y.spec.ts) in 320 px. Keine manuelle WCAG-Zertifizierung.|
|05|[Rollen und Campusgrenzen](../../tests/e2e/admin.spec.ts), [getrennte Anmeldezähler](../../tests/unit/login.test.ts), `src/proxy.ts`, Audit. Keine vollständige ASVS-Prüfung.|
|06|`src/app/info/page.tsx`, lokales Routing und selbst gehostete Dateien. Datenschutzfreigabe offen.|
|07|Migrationen 001–005, Backup und Health im [Protokoll](QUALITY_LOG.md). Backup-Test vor Migration 005.|
|08|ESLint, strict, V8-Kernabdeckung im Protokoll.|
|09|Chromium automatisiert. Kurzer Funktionstest in Firefox 162 und WebKit 27.2. Weitere Browser und Vorversionen offen.|
|10|Dockerfile, Compose, `.env.example`, [README](../../README.md), [CI-Starttest](../../.github/workflows/check.yml) mit leerem und erneut eingebundenem Volume. [Compose erfolgreich](https://github.com/Sharkofwitch/UniNav/actions/runs/50256073799/job/155002822294); lokal kein Docker verfügbar.|
|11|[Datenlizenzen](../../data/README.md), `/info`, Paket-Lizenzfelder. Keine abschließende Lizenzprüfung.|
