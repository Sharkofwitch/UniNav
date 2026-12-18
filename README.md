# UniNav · Universität Paderborn

Experimentelle Campusnavigation mit **ungeprüftem OSM-Außenbereich** und einer **separaten Indoor-Simulation**. Keine offizielle Wegauskunft. 89 importierte Orte, 21 mit direktem Eingang am zusammenhängenden Wegenetz. Die realen Außenwege sind nicht für stufenlose Navigation verifiziert. Die beiden Demo-Häuser und ihre Routen sind erfunden.

**Freiwillige Rückmeldungen:** Standardmäßig aus. Selbst gehostet mit `UNINAV_FEEDBACK=1` und passendem `UNINAV_ORIGIN` aktivierbar. Nach `npm run db:setup` und Neustart unter Einstellungen → Freiwillige Rückmeldung erreichbar. Die Administration sieht im Verlauf nur Summen pro Kategorie und Campus. Keine automatische Nutzungszählung. Der Proxy sollte keine Anfragetexte oder IP-Adressen protokollieren.

## Lokal starten

Node.js 24 LTS mit npm und einem beschreibbaren Projektverzeichnis. Im Wurzelverzeichnis:

```sh
npm install
npm run db:setup
npm run dev
```

Auf `http://localhost:3000/app` einen Gebäudecode suchen (z. B. A), Ort öffnen und „Route“ wählen. Für die Simulation `http://localhost:3000/r/O2.267?demo` öffnen. Von der Demo-Haltestelle zum Ziel einmal Schnellste und einmal Barrierefrei testen. Nur die Simulation hat Indoor-Geometrien. Die [Produktseite](docs/15_PRODUKTSEITE.md) liegt unter `/`, die Galerie unter `/dev/ui`, Quellen und Datenschutz unter `/info`.

**Live-Standort:** Nur beim selbst gehosteten Betrieb mit passendem `UNINAV_ORIGIN`. Auf der Außenkarte „Live-Standort“ wählen, Gruppe erstellen und den Link vertraulich teilen. Ansehen erfordert keine eigene Freigabe. Check-in oder Außenposition separat senden. Vor dem Schließen „Teilen beenden“ und die Löschbestätigung abwarten. Bei Netzverlust im selben Tab erneut löschen. Ein Neustart des einzigen Prozesses beendet sämtliche Gruppen. [Betriebsgrenzen](docs/adr/009-live.md) und [Datenschutzentwurf](docs/14_DSFA_ENTWURF.md).

**Offline:** Dev-Server stoppen, `npm run build`, dann `npm start`. Online öffnen, auf „Offline verfügbar“ unten in der Seitenleiste warten. Dann Netzwerk trennen und neu laden. Nur localhost oder HTTPS. Der öffentliche Datenstand wird beim nächsten Online-Abruf aktualisiert. Keine Offline-Zusage für Verwaltung oder hochgeladene Medien. Bei Wechsel zurück zur Entwicklung die Websitedaten des Produktionsursprungs löschen oder einen anderen Port verwenden.

## Betrieb

Bei Updates auf Schema 4 vor dem Start `npm run db:setup` ausführen. Die Migration ersetzt ausschließlich die kurzlebigen Anmeldezähler. Pro Konto und Kalenderminute sind höchstens 15 fehlgeschlagene oder laufende Anmeldungen erlaubt. Unbekannte Konten teilen einen separaten Zähler.

`docker compose up --build -d` bindet an `127.0.0.1:3000` und speichert in einem benannten Volume. Docker ist lokal noch nicht abgenommen. Für externes Hosting HTTPS-Reverse-Proxy vorschalten, den öffentlichen Ursprung in `UNINAV_ORIGIN` exakt ohne abschließenden Schrägstrich angeben und Request-Größe auf 12 MB begrenzen. Ein Prozess, persistentes lokales Volume, kein Netzwerkdateisystem. Health: `/api/health`. Schema: `src/db/*.sql`. Bei Updates zuerst Backup, dann `npm run db:setup` (Migrationen, fehlende Seeds und initiale Konten).

`npm run db:backup` legt eine SQLite-Kopie einschließlich Medien unter `storage/backup-*.sqlite` an. Regelmäßig extern sichern und Zugriff beschränken: enthält Konten, Sitzungshashes und Pläne. Wiederherstellung bei gestopptem Server: aktuelles Storage-Verzeichnis als Ganzes sichern, leeres Verzeichnis anlegen, Kopie als `storage/campus.sqlite` einspielen, Setup und `npm run graph:check`, Dienst starten und Health sowie Revision kontrollieren.

## Redaktionshandbuch

1. Ohne Konfiguration gibt es kein Standardkonto. `.env.example` als `.env` kopieren. Für benötigte Konten `UNINAV_ADMIN_PASSWORD`, `UNINAV_EDITOR_PASSWORD` bzw. `UNINAV_VIEWER_PASSWORD` mit verschiedenen zufälligen Werten ab 14 Zeichen setzen. `npm run db:setup` legt fehlende Konten an. Vorhandene Passwörter werden nicht überschrieben; Startpasswörter danach aus der Umgebung entfernen. Login `/admin` als `admin`, `editor` oder `viewer`. Standard-Origin ist `http://localhost:3000`, nicht `127.0.0.1`.
2. Der Einstieg ist die Demo. „Paderborn · OSM“ nur für reale, freigegebene Datensätze verwenden. Alle Konten dürfen Entwürfe und Revisionslisten lesen. Die Editorrolle kann im zugewiesenen Demo-Gebäude O eigene Grundrissbilder hochladen, Räume zeichnen, Türen setzen und Innenwege ergänzen. Nur Admins sehen alle Pläne und das Auditprotokoll, bearbeiten bestehende Kanten, veröffentlichen oder rollen zurück. Unter „Karte → Zeitweilige Wegsperrung“ Abschnitt und lokales Enddatum wählen. Nach Veröffentlichung gilt die Sperre bei neuer Routenberechnung mit aktualisiertem Datenstand. Offline-Geräte kennen nur ihren letzten Stand. Eingaben sind zunächst lokal. Vor dem Tabwechsel im JSON-Editor die Arbeitskopie übernehmen, vor dem Verlassen den Entwurf speichern.
3. **Karte:** Etage wählen. Unter „Passpunkte“ PNG/JPEG hochladen, Bild-Ecken oben links, oben rechts und unten links in dieser Reihenfolge auf der Karte anklicken und ausrichten. Deckkraft regeln. Unter „Raum“ Code und mindestens drei Ecken setzen, Polygon schließen. Tür anklicken, „Verbindung“ wählen, Breite und stufenlosen Zugang nur nach Prüfung eintragen, dann Tür und vorhandenen Knoten anklicken. Für vertikale Übergänge zwei gleichartige Knoten auf verschiedenen Ebenen verbinden. Mit „Eckpunkt“ die nächstgelegene Ecke verschieben. Der Graph-Check zeigt offene Fehler.
4. **Rundumblick:** Zielort und Anfangsrichtung auswählen, 2:1-Bild hochladen (JPEG/PNG, maximal 12 MB und 36 MP). Hotspot-Ziel und Winkel einstellen und beim Ausgangsbild verbinden. Aufnahmen und Nutzungsrechte vorab prüfen. Das Demo-Bild ist eine Lagerhalle, kein Campusfoto.
5. **Daten:** JSON ist das vollständige Fachmodell eines Campus, ohne Konten und Mediendateien. Bestehende IDs beibehalten, neue eindeutig vergeben. Gebäude, Etagen und POIs können über die JSON-Arbeitskopie angelegt werden. GeoJSON aktualisiert Geometrien und CSV aktualisiert Raumtexte, Code und Kapazität über vorhandene IDs. Export als Vorlage verwenden. Vorschau prüfen, Arbeitskopie übernehmen, dann Entwurf speichern. Neue OSM-Ausschnitte gemäß [Datenhinweis](data/README.md) erzeugen; Setup überschreibt keine laufende Redaktion. Geänderte Geometrien in den Entwurf importieren und Hintergrund neu bauen.
6. **Freigabe:** Änderungsübersicht und Graph prüfen. „Veröffentlichen“ schreibt eine Revision; öffentliche Ansicht neu laden. Bei Versionskonflikt lokale Änderungen sichern und auf dem neuen Stand wiederholen. „Verlauf“ → „Wiederherstellen“ ersetzt den Entwurf und publiziert die gewählte Fassung als neue Revision. Nicht mehr referenzierte Uploads bleiben im Backup und in der DB.

## Qualität und Architektur

[Abnahmestand Phase 2](docs/16_FINAL_REPORT_PHASE2.md) · [Erster Abnahmestand](docs/06_FINAL_REPORT.md) · [Nachweismatrix](docs/quality/TRACE.md)

```sh
npx playwright install chromium --only-shell
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

E2E baut die Produktion und nutzt Port 3219 und einmalige Testdatenbanken unter `storage/test-*`. `npm test -- --coverage --coverage.include='src/lib/{routing,model,search}.ts'` misst Kernlogik. Lokale Hooks optional mit `git config core.hooksPath .githooks`.

Next.js App Router, React, TypeScript, Tailwind. Öffentlicher Browser → Snapshot und Suchindex → lokale Vektorkarte, MapLibre und A*. Verwaltung → gleichursprüngliche API → SQLite/Drizzle, revisionierte Daten, serverseitige Sitzungen. Siehe [Audit](docs/00_AUDIT.md), [Anforderungen](docs/01_REQUIREMENTS.md), [Architektur](docs/02_ARCHITECTURE.md), [Modell](docs/03_DATA_MODEL.md), [Design](docs/04_DESIGN_SYSTEM.md), [Tests](docs/05_TEST_PLAN.md) und [Protokoll](docs/quality/QUALITY_LOG.md).

© [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), ODbL 1.0, siehe [Extrakt und CC0-Panorama](data/README.md). Inter OFL, Lucide ISC, MapLibre GL JS BSD-3-Clause, Photo Sphere Viewer MIT. Paketversionen und Lizenzfelder im Lockfile; vollständige Lizenzfreigabe vor Veröffentlichung erforderlich.
