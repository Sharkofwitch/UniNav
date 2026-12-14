# 11 · Abnahmevertrag für die Erweiterung

Vorrang vor [Bestandsanforderungen](01_REQUIREMENTS.md) nur bei Widerspruch. M = Muss, S = Soll, C = optional. „Offen“ gilt bis zur Prüfung auf dem benannten Zielsystem. Die frühe Existenz eines Schalters gilt nie als Nachweis.

## Personen und Risiken

Tom möchte vier Lernende zusammenbringen, nicht deren Wege archivieren. Mia entscheidet vor jeder Heimfahrt neu über eine Freigabe und muss auch bei einem Verbindungsfehler erkennen, was noch sichtbar ist. Für Kaya zählt die reproduzierbare persönliche Darstellung. Bens Ausschlüsse sind harte Grenzen, nicht versteckte Zeitstrafen. Ein Gast der Präsentation soll nach 30 Sekunden die Karte öffnen und eine Simulation von einem geprüften Ort unterscheiden können.

## Szenarien und Zuordnung

|Szenario|Vertrag und Gegenprobe|Phase|
|---|---|---|
|S9 · FR-32,33,35 M|Kaltstart über Karte, drei ertastbare Rastpunkte mit Tastatur-Äquivalent, Wechsel Hell/Dunkel ohne falsches Zwischenbild. System **oder** manueller Transparenzverzicht gewinnt vor „Hoch“. Keine lesbare Information nur durch Animation.|12/13|
|S10 · FR-43 M, 45,46 S|Bis vier unterschiedliche Linien mit Zeit, Länge, Etagen, Innenanteil, Treppen und fehlenden Daten. Interaktion über Linie und Karte. Fixture mit ≥3 echten Alternativen, identischer Verlauf nur einmal. Wunschgewichte und geordnete Via-Punkte separat prüfen.|15|
|S11 · FR-44 M, 48 S|Segment oder Bereich meiden, Typen sperren, Dauer Route/Tag/dauerhaft, Liste bearbeiten, Rückgängig. Keine Route: Grund nennen, explizite Ausnahme nur für eigene Regeln; Sperrung und Barrierefreiheit nie unbemerkt aufweichen.|15|
|S12 · FR-49,50,54 M, 53 S, 55 C|Explizit senden oder nur ansehen. Frischer Empfänger per Fragment-Link und QR. Sichtbare Zuschauerzahl, Stopp, Ablauf, Netzwechsel, falscher Schlüssel und Manipulation. Heimweg nur nach zusätzlicher Zustimmung, Push optional.|16|
|S13 · FR-51,52 M|2–8 Teilnehmende, Avatar und Name verschlüsselt, letzte Aktivität, Treffpunkt per Karte, ETA lokal. Neunte Person abweisen. „Alle da“ erst bei aktuellen, ausreichend präzisen Bestätigungen aller Sendenden.|16|
|S14 · FR-36–39,42 M, 40 S, 41 C|Standard/Luftbild/Hybrid online und offline, Tag/Nacht, stufenlose 3D-Kamera, getrennte Konturen innen/außen/Etage mit Farbe und Breite. Schnitt maskiert obere Etagen; Hülle, Schächte, Routenübergang und Panorama-Einstieg prüfen. Höhenquellen anzeigen. Gelände nur mit belastbaren Daten, Kamera optional.|14|
|S15 · FR-56,57 M, 58 S|Darstellung, Karte, Route, Live, Zugang und Daten lokal versioniert. Akzent/Glas, Dichte, Einheiten, Gehtempo, Favoriten, Zuhause, Sammlungen und Notizen nach Reload prüfen. Export, Vorschau, Migration, ungültigen Import atomar abweisen. Darstellungslink ohne private Werte.|17|
|S16 · FR-47 M|Los → aktuelles und folgendes Manöver, ETA, Zentrieren und Beenden. GPS mit Hysterese neu berechnen; innen Weiter und Etagenhinweis. Nach Beenden keine weitere Ortung für die Navigation.|15|
|S17 · FR-34 M|DE/EN-Produktseite `/`, App und PWA `/app`, alte Links und expliziter Demo-Modus bleiben. Native Scrollrichtung und Fokus, reduzierte Bewegung bei gleicher Information, CTA öffnet App. Jede Aussage hat Quelle und reproduzierbare Messung oder wird entfernt.|18|

## Nichtfunktionale Schranken

|ID|Messverfahren und Grenzwert|
|---|---|
|12|Performance-Trace über schwenkender Karte: ausgewogen ≥55 fps Referenz-Mobilgerät, hoch ≥60 Desktop. Emulation, rAF und GPU-Bildausgabe separat ausweisen.|
|13|Jede Materialvariante × Stufe × 7 Hintergründe × Tag/Nacht. Schlechtester Pixel unter normalem Text ≥4,5:1, große Schrift ≥3:1. Opaker Fallback bei fehlender Unterstützung.|
|14|Keine Klartextposition in Server, Log, Cache oder Backup. Je Sender nur letztes Chiffrat, Löschung bei bestätigtem Stopp und nach spätestens 24 Stunden.|
|15|Median von Sendung bis entschlüsselter Anzeige ≤3 s bei guter Verbindung. Netzbedingungen und Stichprobe nennen.|
|16|`/` mobil LCP ≤2,5 s, CLS ≤0,05, INP ≤200 ms, Performance ≥90, Accessibility 100, JS ≤150 KB gzip. Keine Scrollübernahme, späte Medien. `/app` separat messen.|
|17|Bis vier Alternativen im Worker inklusive Nachrichtentransfer ≤400 ms im Browser. Realgraph und alternatives Testnetz.|
|18|Kaltstart ohne Netz nach Erstbesuch. Lokale Modi samt Attribution verfügbar. Kein Cache privater Live-Daten.|
|19|Automatische Frame-Probe, Hoch/Ausgewogen/Einfach manuell, höchstens fünf aktive Backdrops, höchstens zwei Schichten. Systemschutz und fehlende Fähigkeiten haben Vorrang.|

## Klärungen vor Umsetzung

„Gemütlich“ ist keine Maximierung der Dauer. Obergrenze 1,6× der schnellsten zulässigen Verbindung, auch hier. Ein ausdrücklich stufenloses Profil hat seine eigene zulässige Vergleichsmenge. Keine erfundenen Ruhe-, Grün- oder Stufenwerte. Nur explizit getaggte Merkmale auswerten. Ein Testnetz ohne echte Verzweigungen darf keine künstlich versetzten Linien bekommen.

Ein Link ist weitergebbar. Der Leseschlüssel gehört ausschließlich ins Fragment, Schreib- und Löschrechte nicht in den Link. „Bis ich beende“ endet spätestens nach 24 Stunden. Mitternacht einmal beim Start in lokaler Zeitzone bestimmen, auf 24 Stunden begrenzen. Keine Hintergrundzusage. Letzte Außenposition mit Alter, keine angenommene Indoor-Ortung; Check-in nur manuell und verschlüsselt. Offline-Stopp unterbindet sofort die Erfassung; bis zur Serverbestätigung keine Löschbehauptung. Kein Tracking, kein Konto für Gäste.

„Real“ bedeutet Orthophoto, „Umsehen“ ein belegtes Panorama, Kamera einen separaten optionalen Modus. CSS und Material auf der Navigationsebene, dichte Inhalte opak. Keine Fremdmarken oder fremden Produktassets. Keine Partnerschaftsbehauptung. Bis zum vollständigen Nachweis bleiben S9–S17 offen.
