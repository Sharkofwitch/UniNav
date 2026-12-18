# 006 · Admin-Abnahme und Vertrauensgrenzen

Gegeben ein Betreiberkonto aus lokaler Konfiguration, wenn Origin oder Sitzung fehlen, dann keine Schreiboperation. Argon2id und zufällige Sitzung, Ablauf 8 h, serverseitig widerrufbar. Fehlerquote für Login begrenzen. Viewer dürfen nur lesen. Editor zunächst nur für Raumtexte bereits zugeordneter Räume, keine Änderung an IDs, Zuordnung, Verifikation, Graph, Medien oder Freigabestatus. Diese Einschränkung schützt insbesondere vor indirekter Änderung über Elternreferenzen. Admin verantwortet die Geometrie.

Gegeben zwei offene Bearbeitungen, wenn eine speichert, dann erhält die zweite 409 und verliert ihre Eingaben nicht stillschweigend. Import und visuelle Bearbeitung erzeugen dieselbe ungespeicherte Arbeitskopie. Veröffentlichen und Zurücksetzen erfordern erneute Prüfung im Serverprozess. Ein Rollback erhält die alte Revision und erfasst die neue Aktion im Audit.

JPEG/PNG unter begrenzter Bytegröße, dekodierte Pixel begrenzen, WebP neu kodieren. Grundriss nur im geschützten Editor. Medien-ID allein ist kein Leserecht; öffentliche Auslieferung nur für ein publiziertes Panorama. Bei Überschreitung der Limits Bearbeitung ohne Datenverlust fortsetzen.

## Erweiterung Phase 2

Für die Simulation ersetzt die folgende Regel die ursprüngliche Beschränkung auf Raumtexte. Redaktion darf eigene Pläne im zugewiesenen Gebäude hochladen und lesen, Räume und Türen zeichnen und interne Wegpunkte und Verbindungen ergänzen. Die API vergleicht den vollständigen Entwurf mit der autorisierten Änderung am vorherigen Stand. Die beiden konvexen Demo-Grundflächen begrenzen Raumkonturen, Punkte, Kanten und alle vier Ecken des aus drei Passpunkten berechneten Plans. Die Geometrieprüfung ist auf diese Demo-Geometrien ausgelegt. Vor einer Erweiterung auf konkave Grundrisse oder Innenhöfe ist eine eigene Flächenprüfung erforderlich. Bestehende Verbindungen, Freigaben, Sperren, fremde Pläne und Panorama-Uploads bleiben der Administration vorbehalten.
