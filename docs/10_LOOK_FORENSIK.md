# 10 · Visuelle Bestandsaufnahme

Ausgangspunkt: `e014e63`, vor dem Umbau. Die Bilder dokumentieren das ausgelieferte Produkt. Keine gestellten UI-Mockups. Änderungen an der Anwendung erst nach Abschluss dieser Aufnahme.

## Sichtbefunde und Abnahmekriterien

Zielbild: Das Auge findet zuerst den Ort, dann die nächste Aktion. Der Materialrand soll die Hintergrundstruktur erkennbar lassen, die Textzone dagegen beruhigen. Eine höhere Unschärfe allein löst weder Hierarchie noch Ergonomie.

|ID|Ist und Ursache|Erledigt erst mit|Status|
|---|---|---|---|
|LK-001|[Start mobil](quality/map/390-light.png): 46 % Anfangshöhe, Kopf, Adresse und Demo-Aktion vor den Treffern; „Orte entdecken“ angeschnitten.|Peek zeigt Suche vollständig, Medium persönliche Ziele, Large Entdecken.|[behoben](13_SCREENS.md#entdecken-und-kartenvorschau)|
|LK-002|[Tablet](quality/map/820-dark.png): 380 px breite Leiste beansprucht fast die Hälfte der Breite und nahezu die ganze Höhe.|Kompaktere, nach Inhalt wachsende Spalte; Ziel und Karte bleiben sichtbar.|offen|
|LK-003|`.glass` hat 90 % Deckung, festen 24-px-Blur und einen gleichmäßigen Rand. Die Karte scheint kaum durch, Lichtkante und Tiefenstaffel fehlen.|Messbare Durchsicht im Labor, klarer Lichtrand und lesbare opake Alternative in der App.|offen|
|LK-004|[Steuergruppe](quality/map/390-light.png): 3D als Text neben Würfel, Plus/Minus und Kompass als Einzelglyphen; abgerundete Trennlinien wirken wie gestapelte Tasten.|Einheitliches Strichgewicht, optische Zentren, eine Fläche, Kompass nur bei Drehung.|offen|
|LK-005|Textgewicht der Marke dominiert die Suche. Viele gleich gewichtete blaue Aktionen, gleichförmige Listen ohne semantisch unterscheidbare Typen.|Typenskala, eine Primäraktion, klare Ergebniskategorien und farbige Kreisglyphen.|offen|
|LK-006|20 px Außenradius bei 20 px Abstand und weiteren 16 px Innenradius, verschachtelte Flächen ohne gemeinsames Zentrum.|Radien aus Insets ableiten und im Detailbild prüfen.|offen|
|LK-007|`Sheet.tsx` verwendet nur Anfang und Ende der Geste. Die Fläche bleibt während des Ziehens stehen. 128 px Peek konkurriert mit Kopf und Griff.|Weg und Geschwindigkeit bestimmen Rastpunkt; reduzierte Bewegung ohne Feder; Tastatur erreichbar.|[behoben](13_SCREENS.md#suchsheet) · [Gestentests](../tests/e2e/sheet.spec.ts)|
|LK-008|[Führung](quality/routes/390-dark.png): angeschnittene Segmentierung, Hinweis unter anderen Aktionen, „Weiter“ über Scrollliste, keine ständig sichtbare Ankunft.|Oben aktuelles Manöver, unten ETA und Beenden, klare Etagenübergänge.|offen|
|LK-009|[Nachtkarte](quality/map/820-dark.png): Wege und Gebäude fast gleich dunkel, Code-Plaketten dominieren. Unterschied zu [Tag](quality/map/820-light.png) beruht primär auf Palette.|Nachtstil mit differenzierten Wegstärken, abgestuften Konturen und weniger konkurrierenden Labels.|offen|
|LK-010|[Umsehen](quality/tour/390-light.png): große rechteckige Minikarte mit zwei unbeschrifteten Punkten, vier kleine untere Symbole ohne gemeinsame Formensprache.|Kompakte, beschriftete Minikarte, klare Ziele, mindestens 44 px, Fokus und Demo-Hinweis erhalten.|[behoben im Demo-Viewer](quality/places/tour-390-dark.png)|
|LK-011|[Redaktion](quality/admin/390-dark.png): Navigation und Aktionen verbrauchen mehr als einen halben Bildschirm, Zeichenbereich erst nach Scrollen. IDs dominieren Änderungen.|Kompakte kontextuelle Navigation, sprechende Änderungen; Datenbereiche opak lassen.|offen|
|LK-012|Übergang von SVG zu WebGL beim Auswählen wechselt Darstellung und Kamera ohne gemeinsamen räumlichen Bezug.|Aufnahme Auswahl → Ortskarte → zurück mit stabiler visueller Verankerung.|offen|
|LK-013|[Raum](quality/before/room/390-light.png): Beim Einstieg liegt jede Aktion unter dem Falz. Gelber Hinweis und zweites Demo-Label, aber keine Bildvorschau.|Titel und erste Aktion sofort lesbar, eine sichtbare Demo-Kennzeichnung, zugänglicher Einstieg ins Panorama.|[behoben](quality/places/room-390-light.png)|
|LK-014|[Route](quality/before/route/390-light.png): O2.267 teilweise unter Werkzeugleiste, Summen abgeschnitten.|Kamera-Padding und kollisionsfreie Ziele bei allen drei Breiten; Vergleich vor der Liste.|Ziel und Vergleich sichtbar: [390](quality/compare/390-light.png), [820](quality/compare/820-dark.png), [1440](quality/compare/1440-light.png). Nachbarlabel bei 820 noch teilweise verdeckt.|
|LK-015|[Keine Treffer](quality/before/empty/390-light.png), [503](quality/before/error/1440-dark.png), [404](quality/before/404/390-light.png): Fließtext oder seitenbreiter Balken, wenig Führung, Sprachen gemischt.|Kurzer lokalisierter Titel, Symbol, kontextuelle Aktion und sichtbarer Fokus.|[behoben](13_SCREENS.md#fehler-und-laden)|
|LK-016|[Teilen](quality/before/qr/390-light.png) und [Druck](quality/before/print/1440-dark.png): QR-Inhalt verschwindet am unteren Rand. Das bisherige Decoding eines Elementbilds prüft keine Papierseite.|Eigenes Teilen-Sheet, weiße Druckseite mit QR und vollständig sichtbarer Adresse.|[Dialog](quality/places/share-390-dark.png) und [A4-PDF](quality/places/room.pdf) behoben|

## Bildregister

138 unveränderte PNGs: jede Zeile pro Ansicht in 390, 820 und 1440 × 844 CSS-Pixeln, je Hell/Dunkel. Lange Dokumente und Redaktion als ganze Seite. Die sechs Dateien je Ordner heißen `{breite}-{light|dark}.png`. Playwright/Chromium, deutsche Sprache, isolierte Datenbank. Die Aufnahme der Lade- und Ausfallzustände verzögert den Datenabruf und antwortet dann mit 503. Offline ist eine echte Netztrennung. Keine Aussage über die Bildrate aus Standbildern. Alle 138 Bilder als Kontaktbögen, ausgewählte Details in Originalauflösung angesehen.

- Karte: [Start](quality/before/start/), [Gebäude](quality/before/building/), [Neigung](quality/before/tilt/), [Suche](quality/before/search/), [leer](quality/before/empty/), [Raum](quality/before/room/).
- Aktionen: [QR](quality/before/qr/), [Druckmedium](quality/before/print/), [Umsehen](quality/before/tour/), [Route](quality/before/route/), [Schritte](quality/before/guidance/).
- System: [Laden](quality/before/loading/), [Datenfehler](quality/before/error/), [Offline](quality/before/offline/), [404](quality/before/404/), [Info](quality/before/info/), [Galerie](quality/before/gallery/).
- Verwaltung: [Anmeldung](quality/before/login/), [Orte](quality/before/admin-Orte/), [Karte](quality/before/admin-Karte/), [Rundumblick](quality/before/admin-Rundumblick/), [Daten](quality/before/admin-Daten/), [Verlauf](quality/before/admin-Verlauf/).

Reproduktion nur am Ausgangsstand mit [Aufnahmeprogramm](../tests/e2e/baseline.spec.ts): `npm run build`, `UNINAV_BASELINE=e014e63 npx playwright test baseline`. Die Prüfung der ursprünglichen CSS-Regeln durch den unabhängigen Reviewer war textbasiert. Dessen Vermutung, 52 px lägen außerhalb des 4er-Rasters, ist falsch. Opaker Fallback bleibt Pflicht.

Ausgangswertung (Selbsteinschätzung, keine Freigabe): Material 4, Typografie 6, Hierarchie 5, Geometrie 5, Bewegung 3, Karte 5, Gesten 3, Zustände 5, Dunkelmodus 6, Konsistenz 5. Die Produktseite existiert noch nicht. Pixelkontrast und Bildrate erst nach Messung bewerten.
