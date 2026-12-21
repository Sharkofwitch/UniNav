# Prüfprotokoll

## 2026-12-21 · Aktualisierung der Wegführung

`659f039`: Die [Browserprüfung](../../tests/e2e/avoid.spec.ts) veröffentlicht zuerst eine Textkorrektur, trennt anschließend die Verbindung und sperrt den Weg von der Haltestelle in der Simulation. Nach Wiederverbindung endet die Führung. Das Zurücksetzen stellt die Aufzugroute mit demselben stufenlosen Profil wieder her. Der Vergleich nutzt die publizierte Revision, keine privaten Entwürfe. Der Versionsabruf verwendet HEAD und umgeht den Offline-Cache. Eine ältere zwischengespeicherte GET-Antwort darf den neueren Versionshinweis nicht bestätigen.

135 Chromium-Fälle bestanden, 14 gesonderte Fälle ausgelassen. 113 Unit-Tests, Lint, strikte Typprüfung und beide Graphen grün. Frischer Node-24-Klon mit Installation, Datenbanksetup und Produktionsbuild. Worker: 115,9 ms außen, 104,2 ms Simulation. Drei lokale Live-Zeiten: 1686, 1610 und 1350 ms. Die GitHub-Prüfungen des früheren Stands `e5d2153` einschließlich Lighthouse und Compose waren erfolgreich.

## 2026-12-18 · Redaktion, Rückmeldungen und Aktualität

`f6ba6e3`: 134 Chromium-Tests bestanden, 14 historische bzw. Trace-Fälle ausgelassen. 113 Unit-Tests, Lint, strikte Typprüfung, beide Graphen und Paketprüfung erfolgreich. Frischer Node-24-Klon: `npm ci`, Einrichtung einschließlich Migration 005, Produktionsbuild. [Vier Außenrouten](perf/worker-upb.json) in 111,4 ms, [zwei Demorouten](perf/worker-demo.json) in 97,7 ms. [Live](perf/live-timing.json): Median 1555 ms auf localhost. [Kartenmessung](perf/map-pan.json): 300 Bewegungsereignisse, 60,00 fps rAF im emulierten SVG-Modus.

Der Live-Test versetzt die Uhr eines Empfängers um 31 Sekunden. Marker, ETA und „Alle da“ verschwinden; beide Beiträge tragen eine Warnung. Der Routentest führt über O, W und wieder O zum Start zurück. Der Redaktionslauf prüft unter anderem die Sperre bei einem isolierten Teilgraphen und den Entzug des öffentlichen Medienzugriffs nach einem Rollback. Der erste Panorama-Test hatte versehentlich das Link-Array der Vorlage übernommen. Die Prüfung wies den Selbstverweis mit 422 ab; dieser Fall bleibt als Gegenprobe erhalten. Rückmeldungen sind im Testserver aktiviert, in der normalen Demo deaktiviert.

## 2026-12-18 · Abnahme und unabhängige Rückmeldungen

Gesamtlauf `6ddcdc2`: 131 bestanden, 14 historische bzw. Trace-Fälle ausgelassen. Vorher scheiterte in einer Teilprüfung der Test zur künstlich verzögerten Detailkarte: Der Service Worker konnte die Anfrage aus dem Cache bedienen. Nur dieser Fall blockiert nun die Service-Worker-Registrierung. Drei Wiederholungen und der anschließende Gesamtlauf bestanden. Die Offline-Fälle verwenden weiterhin den Service Worker. Die verknüpfte [Panoramavorschau](tour/390-dark.png) wird dekodiert und der Zielknopf bei allen sechs Größen- und Farbkombinationen im sichtbaren Bereich geprüft.

Lokale Demo auf `ee152aa` aus frischem Node-24-Klon, zehn Redaktionstests bestanden. 390 px: [Navigation in einer Zeile, Werkzeuge mit 8 px Abstand](editor-entry/390-light.png). Chromium 160, Firefox 162 und WebKit 27.2 bei 390 × 844 mit reduzierter Bewegung: Audimax, simulierte Route 143 m, erste Anweisung 28 m. Der Vercel-Branch verlangte beim anonymen Aufruf weiterhin eine Anmeldung (302); die bisherige Hauptdomain lieferte für `/api/campus?demo` HTTP 500. Keine öffentliche Funktionsabnahme.

Gesamtlauf `f3b0f7f`: 130 bestanden, 14 gesonderte Fälle ausgelassen. Der Navigationstest prüft ungenauen Empfang, Abweichung, Neuberechnung und Ende der Ortung nach Ankunft. Bei überlappendem Rückweg verlangt die Projektion zunächst eine genaue Position am Zwischenziel. [Etagenwechsel](itinerary/820-dark.png) tragen Start, Richtung und Zieletage. Die Nachprüfung von vier Bildern meldete als P1 knappe Abstände zwischen Werkzeugen. Abstand auf 8 px erhöht, Innenabstand der Routenkarten auf 10 px gesetzt. Die feste Spaltenbreite auf großen Bildschirmen und die vertikal scrollende Routenliste bleiben erhalten.

Im [Filmstreifen vor der Korrektur](lk012-before.png) fehlt während des Wechsels auf die Detailkarte zeitweise der Hintergrund. [Nach der Korrektur](lk012-after.png) bleibt die Übersicht an gleicher Position bis zum Ladeereignis sichtbar. Jeweils die ersten 16 Bilder bei zehn Bildern/s, Chromium 390 × 844, Suche Audimax nach Zoom. Die Aufnahmen zeigen keine Aussage zur tatsächlichen GPU-Bildrate.

Live-Nachprüfung: Die vermutete Freigabe bei verborgenem Dokument wird vor dem Netzaufruf geprüft. Bei Netzfehler bleibt die Löschoption erhalten, bei HTTP 410 ist die Gruppe bereits abgelaufen. Die Statusregion enthält „veraltet“ ab einem Alter über 30 s. Ein rascher Wechsel zu einem anderen Tab und zurück während der Verschlüsselung ist gesondert abgesichert: Nur eine unverändert aktive Ortung darf die verschlüsselte Position absenden. Bereits gesendete Nachrichten können weiterhin ankommen.

Auf `6a9c37f` sind 22/22 Fälle für Datenübernahme, Wegsperren, Kartenebenen und Live bestanden. Die neue Datei übernimmt bei der Migration die Innenkontur und das dauerhafte Meiden von Treppen. Nach Entfernen der alten Speicherwerte führt die importierte Route über den Aufzug. Anschließend bestanden 23/23 Fälle einschließlich Ablauf einer veröffentlichten Sperre bei geöffnetem Planer, automatischer Ankunft am Eingang nach einem ungenauen GPS-Wert sowie Wechsel der Systemfarbe bei offline geladener Hybridkarte mit demselben Canvas.

Die beiden früheren CI-Messungen auf `dbc3406` ergaben 72 bzw. 81 Punkte für die App (1902 bzw. 829 ms Blockierzeit). Ab `6a9c37f` laufen die mobilen Messungen getrennt von den Browserfällen in einem eigenen CI-Job. Je drei Kaltstarts pro URL, Median für Performance und Zeitwerte, schlechtester Wert für Barrierefreiheit und Best Practices. Rohberichte in den CI-Artefakten. Beide Lighthouse- und Compose-Jobs auf `6a9c37f` bestanden. Lokal [Produktseite](product.json) 99/99/99, LCP im Median 2179 ms; [App](lighthouse.json) 100/92/100, LCP 757 ms für die Ladeansicht. Jeweils CLS 0 im Median. Frühere Vergleichswerte unten beziehen sich auf die damaligen Einzelberichte.

Unabhängige Sichtung: 72/100 für sechs App-Ausschnitte. Der angeschnittene nächste Werkzeugname war horizontal erreichbar; die Werkzeugzeilen brechen nun um. Fehlende Voraussetzungen für den Live-Check-in werden erklärt. Die vermuteten willkürlichen Primärfarben stimmen nicht mit den definierten Akzenten `#005dc6` und `#77baff` für Tag und Nacht überein. Abstände und typografische Hierarchie bleiben Gegenstand der Abnahme. Die dritte Produktprüfung bestätigte die CSS-Übereinstimmung von zwei Bildern (100/100); diese engere Fragestellung ersetzt die vorherige Gestaltungsbewertung nicht.

Bewegungs- und Zugänglichkeitsprüfung: 68/100 vor Gegenprobe. Bei reduzierter Bewegung behielten Suche und Dialog im Produktionsbrowser eine durchgehende 3-px-Fokuskontur. Die Statusregion war als `role=status`, `display:block`, `visibility:visible` und 1 px breit vorhanden. Beide vermuteten kritischen Fehler ließen sich nicht reproduzieren. Der Griff ist eine Schaltfläche mit Stufenangabe im Namen. Werteattribute werden für die echten Regler mit Grad- und Pixelangabe verwendet. Eine eigene Statusregion meldet die Aktivierung der Außenortung. Eine Prüfung mit physischem Screenreader steht aus.

Nach Überarbeitung der Redaktion und Kamera 24/24 aktive Fälle für Verwaltung, Campus und Glas, zwei gesonderte Messfälle ausgelassen. Die Auswahl von „Schließen“ beim Audimax traf auch den verborgenen QR-Dialog; der Test verwendet jetzt die sichtbare Schaltfläche. Die Zeichenfläche liegt bei allen sechs [Einstiegen](editor-entry/) im sichtbaren Bereich. Nach Anpassung von Radien und Beschriftungsabständen 14/14 für Campus, Suchsheet und Barrierefreiheit. [Tag](map/390-light.png) · [Nacht](map/390-dark.png).

Gesamtlauf mit dynamischem Kartendialog und zwei unabhängig sendenden Browsern: 128 bestanden, 14 historische bzw. Trace-Fälle ausgelassen. „Alle da“ erst nach beiden Check-ins; nach einzelnem Widerruf verschwand die Bestätigung, die andere Person blieb sichtbar. Live-Median 1674 ms (1674/2192/1419), Außen-Worker 160,6 ms, Demo-Worker 147,6 ms. Danach folgten Kamerarückkehr, Nachtfarben und kompaktere Redaktion.

19/19 Fälle für Dialoge, persönliche Daten, Routen und Live. [18 Dialogaufnahmen](dialogs/) bei 390, 820 und 1440 px, jeweils hell und dunkel, Fokus innerhalb des Dialogs, Escape, keine horizontale Überbreite, mobile axe-Prüfung. Weitere 12/12 Fälle für Redaktion und Einstellungen: Fremdpolygon W mit Kennung O abgewiesen, legitimer Entwurf weiterhin möglich. Export nach Altdatenmigration mit einem gültigen Favoriten, ungültige Datei nach gültiger Vorschau verworfen, Änderung erst nach Speichern dauerhaft.

Playwright Firefox 162 und WebKit 27.2: DE, 390 × 844, reduzierte Bewegung. Produktseite → Karte → Audimax → Demo-Route → erster Schritt mit Folgehinweis und ETA. Ein alter, manuell ausgewählter Firefox 159 lieferte keinen verwendbaren Seiteninhalt. Der zum installierten Testwerkzeug gehörende Firefox bestand. Keine vollständige Testsuite auf diesen Engines.

Lighthouse 13.8.0, mobil simuliert vor der verzögerten Erstellung des Kartendialogs. Drei lokale Läufe: `/` Performance 68/99/99, TBT 3852/9/9,5 ms; `/app` 95/100/100, TBT 271/14/14,5 ms. Die JSON-Kurzberichte zeigen je den dritten Lauf. Der erste Produktlauf enthielt einen nicht zugeordneten 4195-ms-Task. CI auf `e1b1edb` meldete für `/app` 86 und 72 Punkte bei 553 und 2157 ms TBT. Beide Compose-Läufe bestanden. Die Grenzwerte bleiben unverändert.

Gesamtlauf vor Dialogmatrix und letzter Layoutanpassung: 120 bestanden, 14 ausgelassen. Vier Routen ab A in 297,4 ms und zwei Demorouten in 348,4 ms ab erster Worker-Konstruktion; Live-Median 1700 ms aus 1700/2486/1359 ms. 141335 Bytes gzip. [Karte in Bewegung](perf/map-pan.json): 59,80 fps rAF, Maximum 33,33 ms bei 298 Bewegungsereignissen. Kein GPU-Beleg.

Erster Gesamtlauf nach dem Umzug: ein mehrdeutiger Selektor traf auch den Quellenhinweis des geschlossenen Kartendialogs. Auf `.poster small` präzisiert. Danach 114 bestanden, 14 historische bzw. Trace-Fälle ausgelassen. 14/14 gesonderte Fälle nach Erweiterung der Gebäuderedaktion und GPS-Tests. Der erste Lauf mit automatischen Messgrenzen ergab 20 grüne und zwei ausgelassene Fälle. [Messwerte und Vorbehalte](../16_FINAL_REPORT_PHASE2.md).

Produktprüfung: erste Bewertung 7,0/10, nach Anpassung von Kontrast, Fokus, Radien und Typografie 7,8/10. Inter ist lokal eingebunden. Die beanstandete helle Footer-Farbe gehört zur dekorativen Linie. Browserprüfung für Textfarbe `rgb(19, 45, 38)` und mindestens 44 px hohe Navigationslinks ergänzt. Die Bewertung bleibt unter 9. Keine zusätzliche Schrift oder Glasfläche für die Produktseite.

Tastatur und Bewegung: Zustandsangabe am Griff, Bild-Auf/Ab, Pfeiltasten für Profile und eigene Statusregionen für Routen und Mitglieder ergänzt. Keine sekündliche Ansage der Alterswerte. Der vermutete fehlende Bewegungsabbruch war bereits in `Sheet.snap` vorhanden. Die vermutete fehlende `sr-only`-Klasse wurde über die berechnete Breite von 1 px im Produktionsbrowser widerlegt.

Performance: automatische Messungen für gzip, Worker und Live-Median ergänzt. Anfangsfehler bei der Offline-Installation werden angezeigt. Geräteschutz hat im Labor auch bei manueller Stufenwahl Vorrang. Browserzeiten und Eingaberaten sind kein Nachweis der physischen Bildausgabe.

## 2026-12-17 · Live-Standort

`npm run test:e2e -- live --repeat-each=3`: 6/6 in getrennten Chromium-Kontexten. Klick bis entschlüsselter manueller Check-in 1883/1884/1892 ms (Median 1884 ms, localhost). Nur ansehen, Treffpunkt, Offline-Stopp, erneute Löschung, Größenlimit, maximale Gruppengröße und fremde Tokens geprüft. Unit-Gegenproben für Schlüssel, Senderbindung, IV und Manipulation. Kein Mobilfunk- oder Sicherheitsgutachten. [Entwurf](../14_DSFA_ENTWURF.md).

## 2026-12-17 · Wegführung und Kartenmodi

8/8 Wegführungsfälle inkl. synthetischer Außenpositionen, Rückkehr zur Linie, drei Abweichungen und `clearWatch`. Abstand zur Außengeometrie, Rücksetzschwelle 15 m, Auslösung über max(25 m, Genauigkeit + 10 m), höchstens 25 m Ungenauigkeit, maximal 30 Sekunden alte Messungen. Zentrieren zeigt den Schrittanfang. ETA basiert auf verbleibenden Schritten, keine sekundengenaue Messung des Gehfortschritts.

6/6 S14-Fälle nach Präzisierung des Luftbild-Selektors. [Mobil](layers/390-light.png) · [Tablet](layers/820-dark.png). WMS-Ecken und OSM-Punkte A, ME, Audimax visuell auf 660 × 473 und im Hybridmodus verglichen. Plausible Überlagerung, keine Vermessung. Neigung bis 60°, Durchsicht, Innen- und Außenkonturen, Offline-Neustart und Simulation ohne Luftbild. Keine Geländehöhen oder Dachgeometrien belegt. Physische Geräteprüfung und finale unabhängige Abnahme ausstehend.

## 2026-12-17 · Routenprofile

1. [Mobile Auswahl](profiles/loop1.png). Der erste Test erwartete für „Einfachste“ die Treppe. Die Aufzugroute spart jedoch eine Richtungsänderung. Gegenprobe: eigenes Testnetz mit zwei verschiedenen Ankunftsrichtungen an derselben Kreuzung. Zusätzliche Tests für Zeit gegenüber Distanz und die 1,6-Grenze mit und ohne Ausschlüsse.
2. [Tablet](profiles/loop2.png). Profil im Kopf ergänzt, 15/15 Browserfälle inklusive QR-Link und axe. Bei Auswahl einer Alternative konnte „Schnellste“ irrtümlich wie eine Aussage über den ausgewählten Weg wirken.
3. [Profilansichten](../13_SCREENS.md#routenprofile). Kopf zeigt bei manueller Abweichung die Nummer der Alternative. 96 Browserfälle bestanden, 14 historische bzw. Trace-Fälle ausgelassen. 100 Unit-Tests, Typprüfung und Lint grün. Stichprobe OSM A → O: schnellste 276 m, einfachste 300 m, keine bestätigte stufenlose Verbindung. Unabhängige visuelle Abnahme offen.

## 2026-12-17 · Wege meiden (S11)

1. [Mobil](avoid/loop1.png): vorhandene Regeln erst hinter dem Formular erreichbar. 13/13 Routen- und Ausschlussfälle.
2. [Dunkel](avoid/loop2.png): Dauer direkt änderbar, Regel vor Formular. „Rückgängig“ am Rand abgeschnitten. 8/8 inklusive axe.
3. [Konflikt](avoid/390-light.png): Hinweis mit Platz für Regel und Rückgängig in den sichtbaren Bereich gescrollt. 89 reguläre Browserfälle grün, 14 historische bzw. Trace-Fälle ausgelassen. Ein Offline-Test fand die Zielauswahl mit exaktem Label nicht; über Rolle und zugänglichen Namen im Einzeltest bestanden. Axe prüft auch die geöffnete Regelansicht. 97 Unit-Tests, Typprüfung und Lint grün. Englischer Konflikthinweis lokal mit `VERCEL=1` geprüft. Unabhängige visuelle Abnahme offen.

## 2026-12-17 · Routenvergleich

1. [Erste Serie](compare/loop1.png): aktive Zeitangabe kontrastarm, Profilnamen abgeschnitten. Worker mit blockiertem Service Worker erfolgreich, mit Cache fehlte `#params`. Neue Response für Worker aus dem Cache erhält die Startparameter. 10/10 Routen- und Offlinefälle grün.
2. [Zweite Serie](compare/loop2.png): Zeit auf Sekunden aufgelöst, aktive Textfarbe korrigiert, Profile umbrechbar. Auf 820 px stand die Einheit allein. 8/8 inklusive axe bei 320 px und Auswahl der Aufzuglinie per Kartenklick.
3. [Dritte Serie](compare/820-dark.png): Zahl und Einheit zusammengehalten, Dauer in Kopf und Kachel identisch. 83 Browserfälle grün, 14 historische bzw. Trace-Fälle ausgelassen. 94 Unit-Tests, Typprüfung und Lint grün. Unabhängige visuelle Abnahme ausstehend.

Lokaler Produktionsbuild `VERCEL=1`, Chromium auf dem Mac: A → O vier Vorschläge (276, 300, 305, 314 m). Fünf neue Worker mit bereits geladenen Assets, jeweils Konstruktion bis Antwort einschließlich Datentransfer: 31, 33, 23, 14, 13 ms. Kein Smartphone- oder Kaltstartnachweis. [Verfahren und Grenzen](../13_SCREENS.md#routenvergleich).

## 2026-12-17 · Vorschau und Wegführung

Die öffentliche Hauptdomain lieferte vor der Änderung 200 für `/`, aber 500 für `/api/campus?demo`. Der Branch-Link leitet Gäste zur Vercel-Anmeldung um. Lokaler Produktionsbuild mit `VERCEL=1 UNINAV_DIR=/dev/null/no-database npm start -- --hostname 127.0.0.1 --port 3000`: Health und beide Snapshots 200, 89 Außenorte bzw. 11 Demo-Orte, Verwaltung und Admin-API 404. Chromium: Einstieg über `/?demo`, Direktlink zur Aufzugroute, acht Schritte (143 m, 3 min), Rückkehr zur Ortskarte und Außenkarte geprüft. Dies ist keine Bestätigung der entfernten Laufzeit.

Erste Bilder: Haltestelle unter dem Sheet, Ziel hinter der Steuerung. Kartenabstand angepasst, Zielposition in die Kameragrenzen aufgenommen. [Aktuelle Ansichten](../13_SCREENS.md#laufende-vorschau-und-wegführung). Unabhängige Sichtprüfung ohne bestätigte Verdeckung in den drei Stichproben. Produktionslauf 82 reguläre Browserfälle bestanden, 14 gezielt ausgelassen; 92 Unit-Tests, Typprüfung und Lint grün. S10/S16 bleiben offen: unter anderem Routenvergleich, absolute Ankunftszeit, Abweichungserkennung und Geräteprüfung fehlen.

## 2026-12-17 · Phase 13 · Entdecken

1. [Erste Kacheln](discover/loop1.png): zweites Ziel angeschnitten, Filter und Kacheln gleich gewichtet. 18 Browserfälle grün. Kontrastverdacht beim markierten Treffer widerlegt: `#c0c6d0` auf `#303239` ergibt 7,45:1.
2. [Zweite Fassung](discover/loop2.png): zwei ganze Kacheln sichtbar, persönliche Listen ohne Dubletten. 8/8 inkl. axe. Weitere Ziele per horizontalem Scrollen schwer zu entdecken.
3. „Alle“ ergänzt, direkte Trefferposition statt linearer Suche bei Mausbewegung, Kategorien in 80er-Schritten. 82/82 reguläre Browserfälle bestanden, 14 historische bzw. Trace-Fälle ausgelassen, 92 Unit-Tests grün. Lange Wörter auf 820 px ungünstig getrennt, Löschaktion kaum unterscheidbar.
4. [Vorschau](discover/preview-820-dark.png) ersetzt das Symbol, [Löschen](discover/personal-390-dark.png) farblich abgesetzt. 14/14 inkl. sechs Gegenproben mit leerer Ergebnismenge und Pfeiltasten/Enter, Lint und Typprüfung grün. Technische Nachprüfung: kein Absturz bei leerer Liste, keine veralteten Abhängigkeiten nachweisbar. Die Projektion entspricht bewusst der lokalen UPB-Übersicht.

Lokale Einordnung: Hierarchie und Lesbarkeit 9/10, Vorschau 8/10 (kleiner Ausschnitt, kein Eingangsnachweis). CI am Vorgänger `43c138a`: 86 bzw. 74 Performance-Punkte bei 571 bzw. 1494 ms TBT. Die Übersicht gruppiert 1516 Linien als offene Unterpfade in zwei SVG-Elementen. [Lighthouse lokal, Runde 3](lighthouse.json) 100/100/100, LCP 757 ms, TBT 7,5 ms, CLS 0. Kein Kausalnachweis oder Ersatz für die CI-Messung.

## 2026-12-14 Phase 8 – Nachholprüfung der Rollen
Unabhängige Prüfung: P0:0 P1:0 P2:1 P3:2. Globaler Anmeldezähler durch getrennte Kontozähler ersetzt, für unbekannte Nutzer denselben Passwortprüfaufwand vorgesehen. Keine IP-Erfassung; zusätzlicher Schutz vor Lastspitzen liegt beim Betreiber. Editor-Schreibzugriff serverseitig auf `simulation` und Gebäude O begrenzt, Kapazität kann auch entfernt werden. Leserechte an Entwürfen und Schutz der Grundrissbilder in README präzisiert. Vor der Migration lokales Backup (416 Seiten); Update auf Schema 4, beide Graphen, 92/92 Unit-Tests, Lint, Produktionsbuild und 10/10 Admin-E2E mit frischer DB erfolgreich. Kein Nachweis für exakt gleiches Zeitverhalten.

## 2026-12-14 Phase 11 – Iteration 4
`npm run test:e2e -- --max-failures=2` mit neuem Produktionsbuild: 46/46. Die vier Suchzeiten lagen zwischen 6,1 und 42,5 ms bei 20.011 Indexeinträgen. `npm run graph:check`, `npm run lint`, `npm run typecheck` und Kernabdeckung grün.

Nachprüfung 1: Architektur- und Betriebsreview der Änderungen ohne bestätigte P0/P1. Nachprüfung 2 durch weiteren Reviewer: zwei Verdachtsfälle nach Nachlesen zurückgenommen. `dequeue` läuft nur bei nichtleerer Queue und kehrt beim letzten Element früh zurück. Der API-Fehler enthält weiterhin `error` neben `issues`. Kein bestätigter P0/P1 im geprüften Diff. Keine projektweite Abnahme. Neuer Lighthouse-Lauf: 93/100/96, LCP 871 ms (Campusadresse), CLS 0, TBT 306 ms. Der aktuelle Wert ersetzt die frühere Messung im Bericht.

## 2026-12-14 Phase 11 – Iteration 3
Die unabhängigen Daten- und Betriebsprüfungen waren im zweiten Anlauf erreichbar. Befunde und Gegenprüfung:

- Vermuteter P0 in `editorAllowed` nicht reproduzierbar: `structuredClone` lieferte unterschiedliche Referenzen für Array und Einträge. Die Rollenprüfung weist fremde Gebäudezuordnungen ab. `nearest` beschränkt GPS und freie Kartenpunkte absichtlich auf Außenwege; die Ebene eines Gebäudes ist daraus nicht ableitbar.
- P1 Datenherkunft: ursprüngliche OSM-Quelle zusätzlich zu `manual` im Entwurf bewahren. P1 Skalierung: binärer Min-Heap statt Sortieren bei jedem A*-Schritt, Vergleich der Standardzeiten mit unabhängiger Kantenrelaxation. P1 Diagnose: vollständige Graphfehler in Importvorschau, Prüfung und API. 91/91 Unit-Tests, 96,81 % Statements, 91,60 % Branches. Die Profilstrafe wird zur Auswahl addiert und zur Zeitanzeige abgezogen; kein negativer Zeitwert nachgewiesen.
- Betriebsreview: `git ls-files` bestätigt `.github/workflows/check.yml`; die gemeldete leere Workflow-Liste war falsch. 21 Orte verweisen auf Knoten vom Typ `entrance`. P1 Nachweis offen: Docker, Podman und Colima fehlen. CI-Job für Start und Neuanlage des Containers mit persistentem Volume ergänzt, beide YAML-Dateien lokal geparst. Keine Aussage über den Remote-Lauf.
- P2 Bedienung: Fokusverlust nach Escape reproduziert und behoben. Die Kartenpunktauswahl lässt sich abbrechen und ein gesetzter Punkt durch einen manuellen Start ersetzen. S8 und S5/S6 je 4/4. Ein Lauf hatte Zeitüberschreitungen in S2/S3 und S4; einzeln nachgeprüft. Der Test schwenkte den Hotspot aus dem Sichtfeld; nun Standortwechsel vor Schwenk. S4 6/6 inkl. Position, Richtung und Fokus. Neue Routen- und Tourbilder als Montage angesehen.

## 2026-12-14 – Erster Versuch der unabhängigen Prüfungen
Die Architektur- und Datenprüfung (Phase 10) und die Betriebsprüfung (Phase 11) endeten beide mit `ECONNREFUSED`. Keine der beiden Prüfungen lieferte eine Bewertung. Beide nach Wiederherstellung der Verbindung erneut anfordern; sie zählen nicht als saubere Kritikrunden.

## 2026-12-14 Phase 11 – Iteration 2
Gesamtlauf 45/45 auf Produktionsbuild. 30 Bilder als Übersicht angesehen. Kartenhintergründe sichtbar, Redaktion auf 390 px sehr lang, Tour bei 820 px dunkel noch im Übergang. [Lighthouse](lighthouse.json) 100/100/96, LCP 764 ms, CLS 0. P0:0 P1:1 P2:2 P3:0. Bei der Wiederherstellung wurden Herkunft, Zeitstempel und ggf. Prüfstatus wie bei einer neuen Bearbeitung überschrieben. Korrektur: validierten historischen Inhalt unverändert als neue Revision schreiben, Akteur und Zeitpunkt separat protokollieren. Erneuter Build und Admin-Lauf 10/10: parallele Entwürfe mit identischer Versionsnummer ergaben einmal 200 und einmal 409, danach vollständige Gleichheit des wiederhergestellten OSM-Dokuments mit dem Original. Lint und Typprüfung grün. Keine vollständige Freigabe, siehe [Abnahmestand](../06_FINAL_REPORT.md).

## 2026-12-13 Phase 0 – Iteration 1
Geprüft: [Audit](../00_AUDIT.md), Playwright Chrome Dev, unabhängige Architektur- und Designprüfung.
Funde: P0:1 P1:3 P2:2 P3:0. Installation blockiert; Demo täuscht echte Daten vor, Änderungen verschwinden, verwundbare Pakete; Fokus und Lint fehlerhaft.
Entscheidung: Neuaufbau innerhalb des App Routers. Keine Übernahme der alten Beispielorte.

## 2026-12-13 Phase 0 – Iteration 2
Geprüft: `npm view next version` → 16.5.1, Installation ohne Legacy-Flag, `npm audit fix` → 0, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` (Node 24, ausdrücklich 0 Tests). Hook optional via `git config core.hooksPath .githooks`. Conventional Commits auf kurzen Feature-Branches.
Funde im Setup: P0:0 P1:0 P2:0 P3:0. Rubrik Wartbarkeit 7/10: Checks lokal grün, Remote-CI offen. Produktwerte noch nicht bewertbar.
Risiken: Docker fehlt lokal, Node 25 außerhalb Testmatrix, Overpass liefert Fehlerobjekt trotz HTTP 200. Kein Beleg für Produktionsbetrieb. Nutzer könnten die Beispielräume für echte Ziele halten; bis zum validierten Import verweist der Leerzustand auf den offiziellen Lageplan. Nächste Verbesserung: eindeutiger Demo-Modus.
Entscheidung: Setup-Gate grün, weiter zur Spezifikation.

## 2026-12-13 Phase 1 – Iterationen 1/2
Geprüft: Matrix, Universitätsseite Raumangaben, Kartenausschnitt mit 18.808 Elementen, Architekturreview. P0:0 P1:1 P2:2 P3:2. Offline-Invalidierung, QR-Standort und Suchbudget präzisiert (ADR 005 und Architektur). Host ist nicht Zielplattform. Risiko: S1 könnte als echter Raum verstanden werden. Demo strikt trennen. Rubrik Dokumentation 8: Soll und Ist getrennt, Evidenzmatrix nach Implementierung ergänzen. Entscheidung: weiter.

## 2026-12-13 Phase 2 – Iteration 1
Geprüft: `npm run lint`, `npm run typecheck`, `npm test` (noch leer), `npm run test:e2e` 6/6, [Galerie](gallery/) alle sechs Bilder angesehen. Funde P0:0 P1:0 P2:0 P3:1. Auf 390 px benötigt der Griff Erklärung; Tastaturbezeichnung vorhanden. Kartenhintergrund ist ausschließlich ein Farbmuster der Galerie. Design 8/10: Produktzustände, Gesten auf Gerät und Screenreader noch offen. Nächster Schritt: Daten statt Muster.

## 2026-12-13 Phase 3 – Iterationen 1/2
Geprüft: `npm run osm:import -- …/upb.json`, `npm run db:setup`, `npm run graph:check`, direkter Aufruf GET für beide Datenstände (200, ausschließlich osm bzw. demo), `npm run db:backup` 398 Seiten, Lint, Typecheck, Vitest 3/3. Funde P0:0 P1:1 P2:1 P3:0. Mehrere getrennte Inseln mit eigenem Eingang bestanden den ersten Entwurf. Jetzt größte Komponente importiert und zusätzlicher Zusammenhangstest. Gemischte Provenienz gesperrt. 21 echte Ziele mit direktem Eingangsknoten; 89 Orte sind keine 89 routbaren Ziele. Keine Barrierefreiheitsfreigabe. Datenintegrität 8: offene Vor-Ort-Prüfung, keine Multipolygone, Wegeattribute unvollständig. Entscheidung: Kartenansicht mit explizitem Hinweis.

## 2026-12-13 Phase 4 – Iterationen 1/2
Funde P0:1 P1:0 P2:1 P3:0. Worker im Dev-Bundle lud nicht; lokale Originaldateien per postinstall und explizite URL. Regression: Maplabels in Playwright. SwiftShader meldet ReadPixels-Stalls bei Screenshots; als GPU-Annotation erhalten, keine Anwendungswarnung. Die Eingaberate ist kein FPS-Beleg. 60 fps auf Android offen. Nutzer könnten 3D als Höhenmessung verstehen: ohne Höhe keine Extrusion. Weiter prüfen.

## 2026-12-14 Phase 4/5 – Iteration 3
Geprüft: `tests/e2e/campus.spec.ts` 6/6 inkl. verweigertem Standort, [Bilder](map/) angesehen; `npm test` 75/75, `tests/e2e/search.spec.ts` 1/1. Chromium, 20.011 Indexeinträge, Input bis DOM für O2.267/o2 267/O 2.267/O2.268: 12,4/10/8,9/35,7 ms. P0:0 P1:0 P2:1 P3:1. Kombinierte Typnamen verhinderten Tippfehlertoleranz → einzeln indizieren. Versionsnummer durch Datum ergänzt. Performance 8: synthetische Stichprobe, kein Referenzgerät. Offen: Treffergruppierung, Hervorhebung und Touch-Zielgrößen von Kartenlabels. Entscheidung: funktionale Erprobung Routing, kein Release.

## 2026-12-14 Phase 6 – Iterationen 1/2
Geprüft: Tests 81/81 inkl. Symmetrie und Dreiecksungleichung aller Demo-Ortstripel, OSM A → O, unbekannte/89-cm-Breite, Einbahnrichtung, S2/S3 in sechs [Browseransichten](routes/). Funde P0:0 P1:1 P2:1 P3:0. Zieltür hing ausschließlich an Treppenknoten: Test reproduzierte null, korrigiert durch Flurverbindung statt Lockerung der Sperre. Nur unveränderte Erst-Seeds werden aktualisiert. Profilwort brach um, Breite angepasst. Routing 8: Outdoor-Startpunkt kann auf gegenüberliegendem Weg liegen, Anweisungen nicht vor Ort erprobt, GPS-Follow nicht gerätegeprüft. Keine Freigabe für Orientierung ohne Gegenprüfung.

## 2026-12-14 Phase 7 – Iteration 1
Geprüft: Lizenz und Seitenverhältnis des CC0-Fotos (8192 × 4096 → 4096 × 2048). P0:0 P1:1 P2:0 P3:0. Erster Viewer-Test blieb in Loading, Hotspot fehlte. Ein Bild für zwei simulierte Positionen ist kein fotografischer Nachweis eines Ortswechsels. Entscheidung: nochmal.

## 2026-12-14 Phase 7 – Iteration 2
Initialisierung erst im nächsten Frame, vorzeitigen Aufbau beim Entwicklungsmount abbrechen. S4 6/6 inkl. echtem Hotspot-Klick, Escape und [Bildern](tour/) geprüft. JS-Heap nach GC bei 5/10/15/20 Öffnungen 16,65/17,44/17,60/17,64 MB. Lint und Typen grün. P0:0 P1:0 P2:1 P3:1. Robustheit 8: keine Aussage zu GPU-Speicher oder iOS-Gyro, Minimap schematisch, teils Screenshots während der Überblendung. Fachlich weiterhin klar als Simulation ausweisen. Entscheidung: weiter.

## 2026-12-14 Phase 8 – Iteration 1
Geprüft: 85 Unit-Tests inkl. Austauschformate; Admin-API drei Rollen, fehlender Origin, Logout, Versionskonflikt, ungültiges PNG; S7 mit Upload, drei Passpunkten, Raum, Tür, Kante, Draft, Publish, öffentlichem GET und Rollback. [Erste Ansicht](editor.png). P0:0 P1:0 P2:2 P3:0. Demo-Hinweis beim Scrollen nicht zuverlässig sichtbar → direkt vor Arbeitsfläche ergänzt; Bedienung der Etagen über IDs für echte OSM-Gebäude unhandlich. Sicherheit 7: Rollenprüfung vorhanden, keine externe Prüfung. Betrieb ohne eingerichtete Konten gesperrt. Kein vollständiger CAD-Editor, keine Mehrfachauswahl. Entscheidung: weitere Bildschirmgrößen prüfen.

## 2026-12-14 Phase 8 – Iteration 2
Admin 9/9 einschließlich [S7 in 6 Ansichten](admin/), Bilder angesehen. P0:0 P1:0 P2:1 P3:0. Auf schmalen Geräten ist präzises Zeichnen schwierig, Desktop bevorzugen. Kein Beleg für touchoptimierte CAD-Bedienung. Entscheidung: weiter.

## 2026-12-14 Phase 9 – Iteration 1
Produktionsbuild mit Nonce-CSP. `npx playwright test offline` 4/4: Erstbesuch → Offline-Neuladen → Kartenlabels → Demo → Suche → PNG als QR dekodiert → Deep Link geöffnet → stufenlose Route. P0:0 P1:0 P2:2 P3:0. Offline-Verfügbarkeit nur nach vollständigem Cache. Keine Zusage für hochgeladene Fotos. DE/EN im öffentlichen Kern, Admin deutsch, keine ICU-Nachrichtendateien. Robustheit 8: Quota-Fehler und Upgrade bei mehreren Tabs offen.

## 2026-12-14 Phase 10 – Iteration 1
Lighthouse Mobil lokal 49/96/96, LCP 5,1 s, TBT 4 s; axe auf Start, Demo-Raum und Login ohne Verstöße. V8-Kernabdeckung 91,53 % Statements, 85,13 % Branches. P0:0 P1:1 P2:1 P3:0. MapLibre-Chunk bindet unter CPU-Drosselung die Hauptausführung, Kartenlabel E teilweise verdeckt. Entscheidung: erste Karte leichter rendern, WebGL bei Interaktion, erneut messen.

## 2026-12-14 Phase 10 – Iterationen 2/3
2D-Übersicht aus demselben OSM-Ausschnitt, WebGL erst bei Detailwahl oder 3D. Lighthouse 91/100/96, LCP 3,5 s. 176.040 übertragene Script-Bytes im lokalen Browser (keine Garantie für alle Clients). 40/41 E2E: Ziehen über IW öffnete fälschlich A. Pointer-Capture inklusive Labels und separate Drag-Erkennung; neuer Test prüft erhaltenen Campus-Titel. 6/6 Kartenfälle nach Fix. P0:0 P1:1 P2:1 P3:0. Vorgeladener Datenabruf allein reicht nicht: 90/100/96, LCP 3,6 s.

## 2026-12-14 Phase 10 – Iteration 4
Serverseitige Ausgabe von Campusadresse und offiziellem Lageplan vor Hydrierung: Lighthouse 100/100/96, 0,8 s LCP (Adresse, nicht die interaktive Karte), CLS 0. P0:0 P1:0 P2:2 P3:0. Unzulässiger Etagenwechsel zwischen verschiedenen Häusern abgefangen; künstlicher Regenzuschlag nicht mehr in der angezeigten Zeit. 90 Vitest-Tests, 96,55 % Statements, 91,25 % Branches für model/routing/search. Geprüft: npm audit 0. Kein Ersatz für externen Sicherheitstest; unabhängiger Serverreview scheiterte am Verbindungsaufbau. Kein Vor-Ort-Nachweis, keine Browsermatrix. Entscheidung: Gesamtprüfung des letzten Stands.

## 2026-12-14 Phase 10 – Iteration 5
Funde P0:0 P1:0 P2:2 P3:1. Im erweiterten S8-Lauf fand `getByLabel` das Startfeld wegen der enthaltenen Optionen nicht. Accessibility-Tree zeigte `combobox "Start"`; Auswahl daher mit Rollen-Locator geprüft. Einige Screenshots vor dem SVG-Decode; auf dekodierten Kartenhintergrund warten. Synthetische 10.000 zusätzliche Räume in ca. 75 ms validiert (Node); 5.114.202 Byte überschritten 5-MB-Grenze. JSON-Budget auf 12 MB angeglichen. Nicht mit einem vollständigen 10k-Redaktionstest verwechseln. Iterationsgrenze erreicht, Restumfang siehe [Matrix](TRACE.md).

## 2026-12-14 Phase 11 – Iteration 1
Frischer lokaler `git clone --no-local` von fe42b69 in separatem Verzeichnis mit Node 24.24: `npm install` 543 Pakete, 0 Auditmeldungen; `npm run db:setup` 89/11 Orte, `npm run dev`, GET `/api/health` 200 `{"ok":true}`, Playwright in Chrome: „o2 267“, Route, Barrierefrei → 8 Anweisungen inklusive Aufzug bis Etage 2. Dev-Server danach gestoppt. Funde P0:0 P1:0 P2:1 P3:0. npm ergänzte `hasInstallScript` für better-sqlite3 im Lockfile; übernommen. Zusätzlich Backup 416 Seiten in neues Verzeichnis kopiert, `integrity_check` ok, `npm run graph:check` dort für beide Bestände grün. Docker und Podman nicht installiert, Remote-CI nicht ausgeführt. Kein vollständiges Release-Gate.

## 2026-12-16 Phase 12 – Glas-Labor

1. [Mobil, Luftbild](glass/loop1.png): wechselnde Regleranfänge, Fokus am zuletzt gesetzten Regler in den Vergleichsbildern. Einheitliche Spalten eingerichtet, Aufnahme nach Verlassen des Reglers. Tastaturfokus bleibt im Produkt sichtbar.
2. [Mobil, Panorama](glass/loop2.png): Auswahl jetzt farblich erkennbar. Effektwunsch und tatsächlich gerenderte Stufe bei Systemschutz noch nicht unterscheidbar. Statusausgabe ergänzt, zugängliche Reglernamen von aktuellen Werten getrennt.
3. [Ausgewogen](glass/390-light-balanced-aerial.png) und [Einfach](glass/820-dark-simple-gradient.png): aktive Stufe sichtbar. Opake Rückfallebene im Bild und per CSS geprüft. Alle drei Durchläufe mit 126 Aufnahmen, stichprobenweiser Sichtprüfung und vollständiger Pixelmessung. [Messwerte und Grenzen](../12_GLASS_SYSTEM.md). Letzter Lauf 12/12 inklusive beider lokalen Frame-Messungen.

Vorläufige Eigenbewertung Labor: Geometrie 9, Hierarchie 8, Typografie 8, Material 7 (auf ruhigen Karten sind Klar und Standard schwer unterscheidbar), Dunkelmodus 8, Kontrast 9, Bewegung/Performance noch offen. Keine Freigabe für die App, keine LK-ID allein durch das Labor geschlossen.

Unabhängige Nachprüfung: Bildreview bestätigt den Fokus im ersten Stand und die Statuszeile im dritten. Aus der Bedienprüfung: Vorschau per Pfeiltasten verschiebbar, Pos1 zentriert, zweifarbiger Fokus. Aus der Leistungsprüfung: bei laufenden Größenänderungen Textur erst nach 100 ms Ruhe neu berechnen; Bewegungsschutz auch am berechneten Übergang geprüft. Die vermutete fehlende Schutzschicht bei Klar ist durch CSS und Pixelmessung widerlegt. Die Typografieprüfung hatte keinen Bildzugriff; Grundschrift und variable Gewichte sind in `globals.css` und `layout.tsx` definiert. Nach Korrektur: 6/6 reguläre Laborfälle inkl. Tastatur, beide separaten Messläufe in diesem Nachtest ausgelassen. Zwei fehlerfreie unabhängige Abschlussrunden stehen aus.

### Runde 4 – Materialunterschied und Schwenktest

[Klar über Luftbild](glass/loop4.png) zeigt jetzt Gebäude und Wege unter der Schrift, während Standard sie stärker glättet. [Dunkles Panorama](glass/loop4-dark.png). Die Bildprüfung sah keine Blocker. Die technische Prüfung beanstandete eine unklare Meldung bei reduzierter Bewegung und die Dauer ab dem ersten Messpunkt. Die Berechnung aus Intervallzahl und tatsächlich verstrichener Zeit war korrekt; der Vorlauf gehört nicht in den Nenner. 13 Laborfälle bestanden. Die Datei für den Telefontest entsteht direkt im Browser; die Automatisierung prüft dieselbe Ausgabe.

### Runde 5 – Abschluss der lokalen Messreihe

[390 px dunkel](glass/390-dark-high-aerial.png) und [1440 px hell](glass/1440-light-balanced-photo.png). Unabhängige Bildprüfung erneut ohne visuelle Blocker. Technische Nachprüfung nach expliziter Bewegungsprüfung und mindestens fünf vollen Sekunden ab dem ersten Messpunkt ohne Blocker. 301 Intervalle je Lauf, längstes Intervall 16,8 ms. Schmale Desktop-Ansicht und großer Desktop je 60,00 fps. Keine Aussage über Smartphone-Hardware. Fünf Durchläufe × 126 Aufnahmen; nur die verlinkte Auswahl wird eingecheckt.

Lokale Prüfung: Lint, Typprüfung, Build, 92 Unit-Tests, 59 Browserfälle bestanden; 12 historische Baseline-Aufnahmen absichtlich ausgelassen. `UNINAV_TRACE=1 UNINAV_GLASS=loop5 npm run test:e2e`. CI vor diesem Durchlauf: `8357f77`, Run `49908027633`, Lighthouse 94/100/96.

Eigenbewertung nach dem Vergleich: Material 9 (Unterschied bei identischen Einstellungen sichtbar), Geometrie 9, Kontrast 9, Dunkelmodus 9. Typografie und Hierarchie des technischen Inspektors 8: Funktionsnamen und Messwerte sind gleichrangiger als in einer Endnutzeransicht. Bewegung und Geräteleistung erst nach Referenzmessung bewerten. Kein Transfer der Laborbewertung auf App, Gesten oder Produktseite.

### Nachtrag – unabhängige Gegenprüfung und eingereichter Schwenktest

Zweite Abschlussprüfung ohne belegte P0/P1 bei Tastatur, Bewegungsreduktion und Messverfahren. [Eingereichte Rohdaten](perf/glass-balanced-750x402.json) unabhängig ausgewertet: 300 positive Intervalle, 5.001 ms, 59,99 fps, p95 und Maximum je 17 ms. Ausgewogen erreicht den Zielwert. Gerätemodell und Browser sind im Export nicht erfasst. CI für `77b9c57`: Quality im Push-Lauf `49912678441` grün, im PR-Lauf `49912724751` Lighthouse 88/100/96 statt mindestens 90/100/95.

Gerät nachträglich bestätigt: iPhone 16 Pro. Die Messung gilt für dieses Modell; Mittelklasse-Nachweis bleibt offen.

## Phase 13 · Suchsheet und Kartentasten

1. [Erste Suche](sheet/loop1.png): Markenleiste unterbrach die Trefferfolge. Fokusrahmen angeschnitten, parallele Hervorhebung durch Maus und Tastatur.
2. [Zweite Suche](sheet/loop2.png): Marke aus der Ergebnisansicht entfernt, Hervorhebung abgestuft. Bei reduzierter Bewegung verschob eine Fokusreaktion den Button vor dem Klick. Nur Tastaturfokus vergrößert jetzt bei weiteren Bedienelementen das Sheet.
3. [Dritte Suche](sheet/loop3.png): Fokusrahmen nach innen verlegt, angeschnittene Kartentasten bei Large ausgeblendet. Wechsel von Peek zum Tablet zeigte noch den vorherigen Scrollversatz.
4. [Seitenleiste](sheet/820-light.png) und [Grifffokus](sheet/large-dark.png): Scrollposition beim Wechsel der Anordnung korrigiert, Fokus am Griff sichtbar. Unabhängige Bildprüfung ohne Blocker. Lokaler Gesamtlauf 56 bestanden, 14 gezielt ausgelassen (Baseline und Frame-Traces), 92 Unit-Tests grün.
5. Technische Nachprüfung bemängelte ungetesteten Verlust der Zeigererfassung und Größenänderungen während der Bewegung. Abbruch beim Wechsel der Bühnenhöhe ergänzt, reale Freigabe der Zeigererfassung im Test ausgelöst. 5/5 Sheet-Fälle im Produktionsbuild, Typprüfung und Lint grün. [Abnahmeumfang](../13_SCREENS.md).

## 2026-12-17 · Phase 13 · Orte, Umsehen und QR

1. [Erste Raumansicht](places/loop1.png): Vorschau und vier Aktionen sofort sichtbar, dem Raum fehlt der Etagenkontext. 19/19 Fälle für Orte, Offline und Panorama. QR als A4-PDF angesehen. Technischer Verdacht auf fehlendes Frame-Cleanup widerlegt; die Abbruchlogik war vorhanden.
2. [Zweite Ansicht](places/loop2.png): Gebäudeumriss und Graphsegmente hinzugefügt, Nachbarraum links angeschnitten. Clipboard-Ersatz mit Textauswahl. axe meldete abweichenden Namen der Fototaste: sichtbarer Text dient nun als Name. 16/17, eine gemessene Viewer-Taste lag während des Übergangs bei 43,99997 px.
3. [Dritte Ansicht](places/room-390-light.png): Demo-Gebäude eingerahmt, 48-px-Viewer-Tasten. 76 Browserfälle bestanden, 14 historische Aufnahmen bzw. Traces ausgelassen. 92 Unit-Tests grün. Kontaktbögen der 18 Detail-/QR-, sechs Tour- und 48 Zustandsbilder geprüft. Zwei technische Nachprüfungen einschließlich der Sheet-Abbrüche ohne belegte P0/P1. Visuelle Kritik an sachfremden Einstellungen im Leerzustand.
4. [Leere Suche](places/de-DE-empty-390-light.png): Einstellungen und Verwaltungslinks aus laufenden Suchen entfernt. 26/26 Fälle für Orte, Suche, Sheet und axe auf neuem Produktionsbuild. Lint und Typprüfung grün. Bildnachprüfung ohne P0/P1.

Lokale Einordnung: Hierarchie und Lesbarkeit der Ortskarte 9/10, QR 9/10, Demo-Karte 8/10 (nur schematische Innenwege, einfache Knotensymbole). Der Viewer zeigt dasselbe Beispielfoto. Keine Geräte- oder Gesamtfreigabe.

CI-Ausgangspunkt `137c191`: Lighthouse 84 bzw. 79, TBT 647 bzw. 912 ms. Ortskarte und Routenrechner erst bei Bedarf importiert. Initiale Skripte laut Netzwerkbericht 620.394 → 499.162 Bytes unkomprimiert. Erste lokale Messung 92/100/100, LCP 3,32 s am Suchplatzhalter. Nach serverseitiger Ladeansicht ohne interaktives Sheet [100/100/100](lighthouse.json), LCP 764 ms, TBT 24 ms, CLS 0. Lokaler Zwischenstand Runde 2, kein Beleg für Kartenbereitschaft oder CI-Stabilität.
