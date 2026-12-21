# UniNav · Abnahmebericht Phase 2 · 21.12.2026

**Status: Erprobung. Die Produktionsfreigabe bleibt offen.** [Start und Betrieb](../README.md) · [Prüfvertrag](11_REQUIREMENTS_PHASE2.md) · [Nachweise](quality/TRACE.md) · [Prüfprotokoll](quality/QUALITY_LOG.md).

## Funktionsstand

- **12/13:** [Glaslabor](12_GLASS_SYSTEM.md), drei Rastpunkte, Bedienung per Tastatur, reduzierte Bewegung und Transparenz, Suche und [Ortskarten](13_SCREENS.md). Das neue Material bleibt im Labor. Die mobile Suche startet auf der Außenkarte kompakt. Ein zeitnah geladener Ortstitel übernimmt die Position des Suchtreffers, sofern Bewegung erlaubt ist.
- **14:** [Luftbild und Hybridansicht](quality/layers/) aus Geobasis NRW, getrennte Innen-, Außen- und Etagenkonturen, Neigung und Durchsicht. Acht OSM-Höhen und 41 aus Stockwerken abgeleitete Schätzungen. Keine belastbaren Terrain- oder Dachmodelle.
- **15:** Sechs Profile, zwei persönliche Gewichte, bis drei Zwischenziele und vier geometrisch unterschiedliche Vorschläge. Der [Vergleich](quality/compare/) zeigt verfügbare Alternativen. [Persönliche Regeln](quality/avoid/) für Abschnitte, Typen und Umkreise lassen sich aussetzen. Aktive administrative Sperren und stufenlose Anforderungen bleiben verbindlich. Offline gilt der letzte Kartenstand. Außen werden GPS-Messungen auf Strecken projiziert, innen wird manuell weitergeschaltet.
- **16:** Freiwilliges verschlüsseltes Teilen, Treffpunkt, manuelle Check-ins, ETA und sichtbarer Stopp. [Einzelprozess-Relay](adr/009-live.md) ohne Persistenz, auf Vercel deaktiviert. Ohne bestätigte Löschung kann ein letzter Beitrag bis zum Ablauf bestehen bleiben. [Datenschutzentwurf](14_DSFA_ENTWURF.md).
- **17:** Versionierte Einstellungen, Zuhause, persönliche Notizen und Sammlungen. Der Darstellungslink ist auf Anzeigeoptionen begrenzt. Exportdateien enthalten private Daten, Kartenoptionen und gespeicherte Wegsperren. Einmalige Wegsperren bleiben an die laufende Route gebunden.
- **18:** [DE/EN-Produktseite](15_PRODUKTSEITE.md) auf `/`, PWA und Karte auf `/app`. Die bisherigen Orts- und Routeneinstiege sowie `/?demo` bleiben erhalten.
- **19:** Editor im Demo-Gebäude O kann eigene Pläne ausrichten, Räume und Türen zeichnen und interne Verbindungen ergänzen. Nur die Administration veröffentlicht oder stellt frühere Revisionen wieder her. Die schreibgeschützte Vorschau enthält keine Redaktionsfunktionen.
- **Redaktion und Datenschutz:** Die Administration kann Wegpunkte verschieben, Abschnitte ändern, Hotspots pflegen, fehlende Angaben filtern und Feldänderungen vergleichen. Beim Verschieben ersetzt die Luftlinie die Länge direkt angeschlossener Wege auf derselben Ebene. Die beiden Campusdatensätze bleiben fest. Freiwillige Rückmeldungen sind standardmäßig aus. Bei Aktivierung bleiben nur Summen pro Kategorie und Campus. Veraltete Live-Beiträge verlieren nach 30 Sekunden ihre Kartenmarkierung und Ankunftszeit.

### Veröffentlichte Sperren

Im selbst gehosteten Betrieb prüft der sichtbare Routenplaner beim Öffnen, bei Rückkehr in den Tab, nach Wiederverbindung und alle 30 Sekunden die veröffentlichte Version. Die Anfrage enthält nur die Auswahl Außenkarte oder Simulation. Bei Änderungen am Wegenetz stoppt die laufende Wegführung einschließlich ihrer Ortung. Start und Route müssen erneut geprüft werden. Dies gilt vorsorglich auch für Änderungen außerhalb der gewählten Strecke. Reine Textkorrekturen unterbrechen die Führung nicht. Die Karte und die Ortssuche übernehmen den vollständigen neuen Stand beim Neuladen. Offline bleibt der letzte verfügbare Stand mit einem Hinweis aktiv.

## Messungen

|Prüfung|Lokaler Befund und Aussagegrenze|
|---|---|
|Kern|113 Unit-Tests; Modell, Suche und Routing: 97,28 % Anweisungen, 92,69 % Zweige, 99,01 % Zeilen. Lint, strikte Typprüfung und beide Graphen grün. `npm audit --package-lock-only` ohne gemeldeten Fund.|
|Browser|135 Chromium-Fälle auf `659f039` bestanden, 14 historische bzw. Trace-Fälle ausgelassen. Initiale Tastaturinteraktion auf `/`: 16 ms im Event-Timing-Test, kein Feld-INP.|
|Neuinstallation|Frischer Klon `ee152aa`, Node 24: `npm ci` ohne Auditfund, Datenbanksetup, 110 Unit-Tests, Build, Lint, Typprüfung, beide Graphen und Health. Chromium 160, Firefox 162 und WebKit 27.2: Audimax und erste Anweisung der simulierten Route auf Englisch. [Audimax-Übergang](quality/lk012-after.png) auf `1a1fb6b`.|
|Erster Worker|[Vier Außenrouten](quality/perf/worker-upb.json) 115,9 ms; [zwei Demorouten](quality/perf/worker-demo.json) 104,2 ms. Je ein frischer Chromium-Kontext, Start vor Worker-Konstruktion bis Empfang inklusive Kopieren. Grenzwert 400 ms.|
|Live|[Drei Check-ins](quality/perf/live-timing.json): Median 1610 ms zwischen Klick und lesbarer Anzeige auf localhost. Keine Mobilfunkmessung.|
|Produktseite|141335 Bytes gzip für initial in Chromium angeforderte Skripte. [Lighthouse](quality/product.json) und [App](quality/lighthouse.json) getrennt; die Ladeansicht misst keine Kartenbereitschaft. Performance lokal 99/99/99 und 100/92/100. Beide separaten CI-Messreihen auf `6a9c37f` bestanden. Frühere Ausreißer und Auswertungsmethode im [Protokoll](quality/QUALITY_LOG.md).|
|Material|[Gerätelauf](quality/perf/glass-balanced-750x402.json) iPhone 16 Pro, 59,99 fps im Labor. [Produktkarte](quality/perf/map-pan.json) 60,00 fps bei 300 Bewegungsereignissen im emulierten 390-px-Viewport, Chromium, SVG. Keine Mittelklasse- oder GPU-Bestätigung.|

## Offene Freigabepunkte

1. Referenzgerät: auf einem Mittelklasse-Smartphone `/dev/glass` mit „Ausgewogen“ messen. Ergänzend `/app?measure=1` öffnen, „Karte messen“ und fünf Sekunden auf der Karte schwenken. Die JSON-Datei enthält rAF-Intervalle, Bewegungshäufigkeit, Modus und Bildschirmmaße. Gerät, Browser, Energiemodus und tatsächliche GPU-Ausgabe separat dokumentieren. Keine automatische Übertragung.
2. Der visuelle Zielwert und zwei durchgängig beanstandungsfreie unabhängige Runden sind nicht belegt. Offene [LK-Befunde](10_LOOK_FORENSIK.md), physische Touch- und Screenreader-Tests, Safari, Firefox, Feld-INP, Mobilfunk und gedruckte QR-Codes bleiben nachzuweisen. Die CSS- und Browserprüfungen decken diese Punkte nur teilweise ab.
3. Vor dem Einsatz mit echten Personen sind Betreiberangaben, Rechtsgrundlage, Betroffenenrechte, Löschprozesse und unabhängige Sicherheitsprüfung zu klären. Keine Zusage für Hintergrundortung oder eine sichere Heimkehr. Ein Link kann weitergegeben werden.
4. Reale Grundrisse, Panoramen, Türbreiten und Wege müssen freigegeben und vor Ort geprüft werden. Der Außenbestand enthält 89 Orte und 21 direkt verknüpfte Eingänge. Keine reale stufenlose Route ist bestätigt. Die Innenansichten zeigen zwei fiktive Gebäude und ein CC0-Beispielfoto.
