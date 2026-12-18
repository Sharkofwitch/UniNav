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

Stand 16.12.2026: Die [Bildauswahl](quality/glass/) enthält Beispiele aus fünf Durchläufen. Pro Durchlauf 3 Breiten × 2 Farbschemata × 3 Stufen × 7 Hintergründe × 4 Beschriftungen = 504 Messflächen. Minimum hell 5,96:1, dunkel 7,60:1 (abgerundet). Gilt für die geprüfte Schriftfarbe, nicht automatisch für weitere Textfarben, Icons oder die künftigen App-Ansichten.

Bei gleichen Reglerwerten erhält „Klar“ 22 % des Unschärferadius und 16 % der Tönung (mindestens 4 %). Die neutrale Unterlage bleibt erhalten. Der Filter bricht das bereits weichgezeichnete Bild am Rand. Vergleich: [vorher](quality/glass/390-light-balanced-aerial.png) · [nachher](quality/glass/loop4.png) · [dunkel](quality/glass/390-dark-high-aerial.png).

| Chromium Headless, bewegte Karte | Mittel | p95 | Maximum |
|---|---:|---:|---:|
| [390 × 844, Ausgewogen](quality/perf/glass-balanced.json) | 60,00 fps | 16,7 ms | 16,8 ms |
| [1440 × 844, Hoch](quality/perf/glass-high.json) | 60,00 fps | 16,7 ms | 16,8 ms |

Im dritten Durchlauf (`1d96517`) enthielt der schmale Lauf zwei Aussetzer (183,3 und 50 ms). Sie traten in Durchlauf vier und fünf nicht wieder auf; die Ursache ist nicht nachgewiesen.

**Eingereichter [Schwenktest](quality/perf/glass-balanced-750x402.json), 16.12.2026:** iPhone 16 Pro (Modell vom Nutzer bestätigt), Ausgewogen, helle Karte, 750 × 402 CSS-Pixel im Querformat, DPR 3. Aus den Rohdaten nachgerechnet: 300 Intervalle in 5.001 ms ergeben **59,99 fps**. Minimum 16 ms, p95 und Maximum 17 ms. Alle drei exportierten Kennzahlen stimmen. Der Lauf übertrifft 55 fps auf diesem Gerät. Browser und Energieprofil sind unbekannt. Das Pro-Modell belegt keine Mittelklasseleistung; dieser Teil von NFR-12 bleibt offen.

Die Automatik startet auf geeigneten Geräten mit Ausgewogen und misst mindestens 1,1 s im sichtbaren Tab. Unter 55 fps wird Einfach gewählt, ab 59,9 fps ist Hoch für große Fenster mit präzisem Zeiger und Filterunterstützung möglich. Bis zwei Kerne, bis 2 GB gemeldeter Speicher oder Datensparsignal führen automatisch zu Einfach. Datensparen ist kein Nachweis eines aktiven Batteriesparmodus. Manuelle Wahl respektiert fehlende Filter, erzwungene Farben, erhöhten Kontrast und reduzierte Transparenz. Bewegungsreduktion schaltet dynamisches Licht und Tastendruckbewegung aus. Die angezeigte Startprobe ist kein laufender Leistungsmonitor.

Auch bei manueller Wahl bleiben Geräte mit höchstens zwei Kernen, höchstens 2 GB gemeldetem Speicher oder aktivem Datensparsignal auf Einfach. Das Labor zeigt die wirksame Stufe an.

Nach `npm run build`:

- `UNINAV_GLASS=loop1 npx playwright test glass` legt 126 Aufnahmen unter `test-results/loop1` ab. Pro Aufnahme vier Schriftflächen. Für die zusätzliche Messung werden die Labels unsichtbar, ihre Position und berechnete Farbe bleiben erhalten. Die Auswertung vergleicht jeden RGB-Pixel darunter mit der Schriftfarbe bei 4 % Tönung und 0 px Unschärfe. Die Schwelle ist auch bei den großen Labels 4,5:1.
- `UNINAV_TRACE=1 npx playwright test glass -g Trace` zeichnet die Frame-Abstände der bewegten lokalen OSM-Übersicht auf. 500 ms Vorlauf, danach fünf Sekunden Schwenk. Diese Messung der Browser-Callbacks belegt weder die Displayausgabe noch die Leistung einer WebGL-Kamera.

### Auf dem Referenztelefon

1. Produktionsstand `/dev/glass` im Hochformat öffnen. Gerätebezeichnung, Betriebssystem, Browser, Displayfrequenz und Energieprofil separat notieren.
2. „Ausgewogen“ direkt wählen. Bei aktivierter Bewegungs- oder Transparenzreduktion ist die Messung nicht möglich. „Schwenktest“ antippen. Die helle Campuskarte und die Standardregler gelten nur während des Tests.
3. Vorschau ohne Scrollen, Drehen oder Tabwechsel sichtbar lassen. Nach 500 ms Vorlauf wird vom ersten Messpunkt an mindestens fünf Sekunden lang gemessen. Der Test lässt sich abbrechen. Die Einstellungen werden anschließend wiederhergestellt.
4. „Messdaten speichern“ exportiert die Intervalle, Fenstermaße, Pixeldichte, Stufe und Szene lokal als JSON. Kein Upload. Die Datei zusammen mit den Messbedingungen unter `docs/quality/perf/` ablegen. Ziel ≥55 fps. Für die tatsächliche Bildausgabe zusätzlich präsentierte und ausgelassene Frames im Geräte-Profiler prüfen.
