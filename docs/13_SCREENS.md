# Phase 13 · Kartenoberfläche

Arbeitsstand: `/app` mit Suchsheet, [Kartenmodi](quality/layers/), Ortsdetails, Routenvergleich, Führung, persönlichen Einstellungen und Live-Standort. Das [Glas-Labor](12_GLASS_SYSTEM.md) bleibt separat, bis der Mittelklasse-Nachweis vorliegt. Die Bilder zeigen die bisherige Materialtechnik mit zusätzlichem opakem Modus.

## Routen und Treffen

Bis drei Zwischenziele werden in Eingabereihenfolge besucht und als wiederholte `via`-Parameter geteilt. Das Wunschprofil gewichtet Treppen und fehlende Überdachungsnachweise. Angezeigte Zeiten bleiben Geh- und Wartezeiten. Persönliche Bereiche sperren alle Strecken, die einen Kreis von 25 m um einen Ort schneiden, unabhängig von der Etage. Einmalige Ausnahmen gelten ausschließlich für eigene Regeln.

Treffpunkte werden aus dem Ortsmenü oder auf der Karte gewählt und erst mit einem Beitrag gesendet. „Alle da“ benötigt mindestens zwei Sender, gültige Beiträge aller Sender, höchstens 30 Sekunden Alter und übereinstimmende Ziele. Ein manueller Check-in muss den Zielort treffen. Bei GPS muss der Genauigkeitsradius höchstens 10 m betragen und vollständig in 20 m um das Ziel liegen. Keine Indoor-GPS-Bestätigung.

## Einstellungen

Unter „Notiz & Sammlung“ am Ort Zuhause, Sammlung und Notiz setzen. Unter „Einstellungen“ Erscheinung, kompakte Listen, Entfernungen, Gehgeschwindigkeit, Profil und Gruppendauer ändern. Der lokale JSON-Export enthält private Einträge, Kartenoptionen und gespeicherte Wegsperren. Regeln für die laufende Route bleiben im Arbeitsspeicher. Alte Dateien ohne Kartenoptionen und Sperren behalten die aktuellen Werte bei. Erst „Speichern“ übernimmt den geprüften Entwurf. Der Link enthält ausschließlich Anzeigeoptionen.

## Suchsheet

| Zustand | Hell | Dunkel | Verhalten |
|---|---|---|---|
| Peek | [390](quality/sheet/peek-light.png) | [390](quality/sheet/peek-dark.png) | Start auf der Außenkarte: Griff und vollständiges Suchfeld, 112 px plus unterer Sicherheitsabstand. |
| Medium | [390](quality/sheet/medium-light.png) | [390](quality/sheet/medium-dark.png) | 48 % Höhe. Zuletzt gewählte Orte und Favoriten vor der Campusinformation, falls vorhanden. Einstieg in Demo und Ortsdetails. |
| Large | [390](quality/sheet/large-light.png) | [390](quality/sheet/large-dark.png) | 90 % Höhe. Platz zum Entdecken; verdeckte Kartentasten ausgeblendet. |
| Suche | [390](quality/sheet/search-light.png) | [390](quality/sheet/search-dark.png) | Fokus öffnet Large. Gruppierung nach Gebäuden, Räumen und Orten in der Reihenfolge des jeweils ersten Treffers. Pfeiltasten folgen der sichtbaren Reihenfolge. |
| Seitenleiste | [820](quality/sheet/820-light.png) · [1440](quality/sheet/1440-light.png) | [820](quality/sheet/820-dark.png) · [1440](quality/sheet/1440-dark.png) | Über 700 px, Breite 324–380 px. Wechsel der Anordnung erhält die Sichtbarkeit des fokussierten Elements. |

Der Griff erfasst den Zeiger. Nach 4 px Weg folgt das Sheet der Bewegung; außerhalb der Rastpunkte nimmt der Widerstand zu. Die auf 160 ms projizierte Position bestimmt das Ziel, die letzte Geschwindigkeit initialisiert die Feder (Steifigkeit 300, Dämpfung 30, Masse 1). Nach 90 ms Pause zählt nur die Position. Reduzierte Bewegung behält die direkte Manipulation und überspringt das Nachfedern.

Tipp oder Enter wechselt die Höhe. ↑/↓ bewegt um eine Stufe, Pos1/Ende direkt zum kleinsten/größten Zustand. Abbruch, verlorene Zeigererfassung, Höhenwechsel oder geänderte Bewegungspräferenz verwerfen die laufende Geste. [Browsernachweis](../tests/e2e/sheet.spec.ts) mit Maus und Tastatur; kein physischer Touch-Test.

## Entdecken und Kartenvorschau

Die folgenden Aufnahmen ersetzen für die Suche die erste Sheet-Serie. [Medium](quality/discover/personal-390-dark.png) zeigt gespeicherte Ziele und zuletzt besuchte Einträge getrennt. Favoriten erscheinen nur einmal. „Löschen“ entfernt den lokalen Verlauf des aktiven Campus. [Large](quality/discover/tiles-390-light.png) bietet horizontale Kacheln und „Alle“ für die mehrzeilige Darstellung. Kategorien filtern exakt nach dem Datenfeld und zeigen zunächst bis zu 80 Treffer. Die Freitextsuche bleibt auf 40 begrenzt.

Die [Treffervorschau](quality/discover/preview-820-dark.png) folgt Pfeiltasten, Fokus oder Maus. Sie ersetzt das Typensymbol ohne Spaltenverschiebung. Die Position und, falls vorhanden, das Polygon stammen aus dem veröffentlichten Datensatz. Die Außenkarte nutzt die bestehende lokale SVG-Projektion, die Simulation ausschließlich ihre eigenen Geometrien. Die kleine Vorschau dient zur Orientierung, nicht als Eingangsnachweis.

[Test](../tests/e2e/discover.spec.ts): Kategorien über 40 Treffer, Tastatur mit und ohne Ergebnisse, Favoriten nach Reload, Verlauf löschen. `npm run test:e2e -- discover` erzeugt 18 Bilder unter `test-results/screenshots/discover`.

## Kartensteuerung

Eine schmalere Tastengruppe mit geraden Trennlinien, 44 px großen Zielen und einem 3D-Schalter ohne doppeltes Symbol. Die Übersicht bietet nach Verschiebung oder Zoom eine Zentriertaste. Die Detailkarte zeigt den Nordpfeil erst bei Drehung. „Transparenz reduzieren“ wirkt auf die bisherigen Navigationsflächen und bleibt lokal gespeichert. Das System kann Transparenz ebenfalls unterbinden.

## Ortskarte, Umsehen und QR

[Audimax](quality/places/building-820-dark.png) zeigt den Prüfstatus der Daten. Die [Demo](quality/places/room-390-light.png) zeigt beide Räume der Etage, gestrichelte Verbindungen aus dem Testgraphen und eine eigene Ausstiegstaste. Der Grundriss ist fiktiv. Die Kamera rahmt das zugehörige Gebäude ein. „Auf Karte zeigen“ wiederholt die Zentrierung. Die Etagenwahl wechselt vom Raum zum Gebäude und listet Räume dieser Ebene auf.

[Umsehen](quality/places/tour-390-light.png) öffnet über Foto oder Aktion. Beide Einstiege erhalten nach Escape den Fokus zurück. Die Minikarte bezeichnet Standort und verlinktes Ziel, die Blickrichtung folgt der Kamera. Beide Demo-Standorte nutzen dasselbe CC0-Beispielfoto. Gyroskop auf Gerät offen.

[Teilen](quality/places/share-390-dark.png) erzeugt den QR lokal. Bei fehlendem Clipboard-Zugriff markiert die App die Adresse. [A4-PDF](quality/places/room.pdf) aus Chromium, visuell geprüft; der Link nutzt den lokalen Testserver. Der Offline-Test dekodiert separat den Druckausschnitt und öffnet ihn in einem neuen Browserkontext. Kein Papier-/Kameratest.

## Fehler und Laden

[Laden](quality/places/de-DE-loading-820-dark.png) und [Datenfehler](quality/places/de-DE-503-390-light.png) verweisen auf den offiziellen Lageplan. Bei [404](quality/places/en-US-404-390-dark.png) führt die Tastatur zur Karte. [Keine Treffer](quality/places/de-DE-empty-390-light.png) bietet direkt Löschen und Rückkehr ins Suchfeld. [Englische Tabletansicht](quality/places/en-US-empty-820-dark.png).

Reproduktion: `npm run test:e2e -- place tour a11y offline`. Bilder in `test-results/screenshots/`, PDF in `test-results/room.pdf`. Je 390/820/1440 × 844, Hell/Dunkel; Fehler in DE und EN. Die Fehlerfälle blockieren den Service Worker gezielt, damit kein gespeicherter Stand den 503 verdeckt.

## Laufende Vorschau und Wegführung

[Demo öffnen](https://uni-nav-git-phase-2-liquid-glass-sharkofwitchs-projects.vercel.app/?demo) · [Aufzugroute](https://uni-nav-git-phase-2-liquid-glass-sharkofwitchs-projects.vercel.app/route?demo&from=bus&to=O2.267&profile=stepfree). Die Branch-Adresse gehört zur Vercel-Vorschau und verlangt eine Anmeldung. Bei `VERCEL=1` liest die Website nur die beiden mitgelieferten Datenstände. Verwaltung und Medien-API sind dann gesperrt. Der öffentliche OSM-Datensatz und die Simulation bleiben getrennt. Der reguläre selbst gehostete Betrieb verwendet die veröffentlichten Datenbankrevisionen.

Die [Routenvorschau](quality/guidance/preview-390-light.png) zeigt das Ziel, Dauer, Länge, Herkunft und Starttaste vor den Eingabefeldern. [Mobil](quality/guidance/390-dark.png) · [Tablet](quality/guidance/820-light.png) · [Desktop](quality/guidance/1440-dark.png): „Weiter“ schaltet Schritt und Kartenebene um. Die Restdauer enthält Tür- und Aufzugzeiten, keine Gewichtungsaufschläge. Bei aktiver Außenortung wechselt „Manuell weiter“ auf manuelle Fortschreibung. Die Simulation nutzt keine Standortmessung.

## Routenvergleich

[Demo mit Treppe und Aufzug](https://uni-nav-git-phase-2-liquid-glass-sharkofwitchs-projects.vercel.app/route?demo&from=bus&to=O2.267) · [A → O im Außenbereich](https://uni-nav-git-phase-2-liquid-glass-sharkofwitchs-projects.vercel.app/route?from=w461392076&to=w64748318). [Mobil](quality/compare/390-light.png) · [Tablet](quality/compare/820-dark.png). Die gewählte Linie ist blau, Alternativen sind gestrichelt. Die Auswahl über Kartenlinie oder Schaltfläche wechselt die Anweisungen. `variant=1` wählt den zweiten Vorschlag im aktuellen Datenstand, keine dauerhaft gespeicherte Geometrie.

Bis zu acht A*-Durchläufe gewichten bereits befahrene Kanten stärker. Nur die tatsächlichen Reisezeiten einschließlich Wartezeiten erscheinen im Vergleich. Höchstens vier Wege, maximal 1,6-fache Dauer des ersten Vorschlags und weniger als 90 % gemeinsame gerichtete Segmentlänge bezogen auf den kürzeren Weg. Der Vergleich nutzt Endpunktkoordinaten und Etagen; abweichend unterteilte, deckungsgleiche Linien werden damit nicht allgemein erkannt. Das Verfahren ist heuristisch. Die Prüfung des stufenlosen Profils gilt für jeden Durchlauf.

## Routenprofile

[Mobil](quality/profiles/390-light.png) · [Tablet](quality/profiles/820-dark.png) · [Desktop](quality/profiles/1440-light.png). Unter dem Ziel stehen sechs Profile. Die Erläuterung folgt der Auswahl. Der erste Vorschlag richtet sich nach dem Profil, weitere Linien dienen dem Vergleich. Beim Teilen bleibt `profile` erhalten.

- `standard` heißt jetzt „Schnellste“ und minimiert die modellierte Reisezeit mit Wartezeiten. `shortest` minimiert Meter.
- `easy` („Einfachste“) bewertet Abbiegungen über 0,65 rad mit 15 und Etagenwechsel mit 45 zusätzlichen Sekunden **nur für die Auswahl**. Die Suche unterscheidet Ankunftsrichtungen an Kreuzungen.
- `relaxed` („Gemütlich“) bewertet Treppenkanten mit 30 zusätzlichen Sekunden. Überschreitet der erste Vorschlag die 1,6-fache Dauer der schnellsten erlaubten Route, wird diese bevorzugt. Auch Alternativen müssen die Zeitgrenze einhalten. Das ist keine Garantie für einen stufenlosen Weg.
- `covered` bevorzugt markierte überdachte Abschnitte. `stepfree` schließt Treppen sowie fehlende Zugangs- und Breitenbelege aus. Persönliche Ausschlüsse gelten für alle Profile.

## Wege meiden

Unter dem Routenprofil „Wege meiden“ öffnen. Eine Treppe, Aufzüge oder Rampen als Typ oder einen einzelnen Abschnitt der gewählten Route aus der Liste auswählen. Die Abschnittsnummer folgt der Kantenfolge, nicht den zusammengefassten Manövern. Ein Abschnitt gilt in beiden Richtungen. „Diese Route“ endet beim Wechsel von Start oder Ziel bzw. Schließen der Planung. „Bis Mitternacht“ bezieht sich auf die lokale Uhr. Eine begonnene Führung behält ihre Schrittfolge bei. Dauerhafte Regeln und Tagesregeln liegen pro Campus unter `uninav:avoid:v1:<id>` im lokalen Speicher. Aktive Ausschlüsse werden nicht per QR geteilt.

[Konflikt mobil](quality/avoid/390-light.png) · [Tablet](quality/avoid/820-dark.png). Nur wenn derselbe Start und dasselbe Ziel mit demselben Profil ohne persönliche Regeln verbunden wären, bietet die Planung eine einmalige Ausnahme an. Das Profil bleibt aktiv. Der Wechsel des Profils beendet die Ausnahme. Kartenauswahl von Sperrflächen und zeitgesteuerte administrative Sperren sind nicht umgesetzt.

## Offene Abnahme

S9 teilweise belegt. Ausstehend sind unter anderem die Integration der drei Materialstufen, die visuelle Prüfung des Themenwechsels auf Flackern, Übergänge, Routen-, Navigations-, Einstellungs- und Live-Standort-Ansichten sowie die vollständige Fidelity-Matrix.
