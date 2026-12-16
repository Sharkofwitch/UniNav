# Glas · Labor und Freigabe

`/dev/glass` zeigt alle vier Materialien über demselben Ausschnitt. Die App verwendet sie erst nach der Freigabe. Die [Ausgangsaufnahmen](10_LOOK_FORENSIK.md) bleiben der Vergleichsmaßstab für die App.

## Aufbau

`GlassProvider` bündelt die Stufenwahl. `Glass` zeichnet eine Navigationsfläche. Pro Ansicht höchstens fünf aktive Backdrops, höchstens zwei Ebenen; Listen, Tabellen und der Laborinspektor sind opak. Eine Gruppe teilt sich eine Fläche. Das Labor benutzt drei aktive Backdrops und eine opake Referenz ohne Stapelung.

| Parameter | Start | Grenzen |
|---|---:|---:|
| Unschärfe | 16 px | 0–36 px |
| Tönung | 52 % | 4–72 % |
| Brechung (SVG-Skala) | 14 | 0–32 |
| Kontur | 80 % | 0–100 % |
| Radius | 28 px | 12–40 px |

Die neutrale Grundschicht sichert die Schrift gegen Schwarz und Weiß ab. Darüber liegt bei Standard eine zweite neutrale Schicht, bei Klar eine schwächere, bei Getönt eine blaue. Opak hat keinen Filter. Eine maskierte 1-px-Kante und ein inneres Licht trennen die Fläche von der Karte. Schatten geben Abstand. Keine laufende Bildanalyse, kein Übergang des Unschärferadius.

Die Verschiebung folgt der abgerundeten Kontur, fällt über 16 CSS-Pixel quadratisch ab und bleibt innen neutral. Eine halbauflösende Canvas-Textur pro Fläche liefert die beiden Richtungen in Rot und Grün. Die Skala ändert sich unabhängig von der Textur. Der Browser muss auf der Chromium-Positivliste stehen und die Filtersyntax akzeptieren. Der Streifentest prüft die tatsächliche Bildwirkung im getesteten Browser.

## Abnahme

Stand 16.12.2026: Die [Bildauswahl](quality/glass/) enthält zwei Zwischenstände und sechs Beispiele aus der dritten Matrix. Pro Durchlauf 3 Breiten × 2 Farbschemata × 3 Stufen × 7 Hintergründe × 4 Beschriftungen = 504 Messflächen. Minimum hell 5,96:1, dunkel 7,60:1 (abgerundet). Gilt für die geprüfte Schriftfarbe, nicht automatisch für weitere Textfarben, Icons oder die künftigen App-Ansichten.

| Chromium Headless, bewegte Karte | Mittel | p95 | Maximum |
|---|---:|---:|---:|
| [390 × 844, Ausgewogen](quality/perf/glass-balanced.json) | 57,60 fps | 16,8 ms | 183,3 ms |
| [1440 × 844, Hoch](quality/perf/glass-high.json) | 60,00 fps | 16,8 ms | 16,8 ms |

Der schmale Lauf enthält zwei deutliche Aussetzer (183,3 und 50 ms). Der Mittelwert allein würde das verdecken. NFR-12 bleibt offen. Kein physisches Referenztelefon im Testaufbau.

Die Automatik startet auf geeigneten Geräten mit Ausgewogen und misst mindestens 1,1 s im sichtbaren Tab. Unter 55 fps wird Einfach gewählt, ab 59,9 fps ist Hoch für große Fenster mit präzisem Zeiger und Filterunterstützung möglich. Bis zwei Kerne, bis 2 GB gemeldeter Speicher oder Datensparsignal führen automatisch zu Einfach. Datensparen ist kein Nachweis eines aktiven Batteriesparmodus. Manuelle Wahl respektiert fehlende Filter, erzwungene Farben, erhöhten Kontrast und reduzierte Transparenz. Bewegungsreduktion schaltet dynamisches Licht und Tastendruckbewegung aus. Die angezeigte Startprobe ist kein laufender Leistungsmonitor.

Nach `npm run build`:

- `UNINAV_GLASS=loop1 npx playwright test glass` legt 126 Aufnahmen unter `test-results/loop1` ab. Pro Aufnahme vier Schriftflächen. Für die zusätzliche Messung werden die Labels unsichtbar, ihre Position und berechnete Farbe bleiben erhalten. Die Auswertung vergleicht jeden RGB-Pixel darunter mit der Schriftfarbe bei 4 % Tönung und 0 px Unschärfe. Die Schwelle ist auch bei den großen Labels 4,5:1.
- `UNINAV_TRACE=1 npx playwright test glass -g Trace` zeichnet die Frame-Abstände der bewegten lokalen OSM-Übersicht auf. 500 ms Vorlauf, danach fünf Sekunden Schwenk. Diese Messung der Browser-Callbacks belegt weder die Displayausgabe noch die Leistung einer WebGL-Kamera.
- Referenzgerät: Produktionsstand öffnen, Gerätebezeichnung, Betriebssystem, Browser, Bildfrequenz und Energieprofil festhalten. Karte hell, Ausgewogen, Standardregler; Schwenk mit drei aktiven Filtern im Geräte-Profiler aufnehmen. Präsentierte Frames und ausgelassene Frames auswerten, Trace und Messbedingungen unter `docs/quality/perf/` ablegen. Ein schmaler Desktop-Viewport ersetzt diesen Schritt nicht.
