# 006 · Admin-Abnahme und Vertrauensgrenzen

Gegeben ein Betreiberkonto aus lokaler Konfiguration, wenn Origin oder Sitzung fehlen, dann keine Schreiboperation. Argon2id und zufällige Sitzung, Ablauf 8 h, serverseitig widerrufbar. Fehlerquote für Login begrenzen. Viewer dürfen nur lesen. Editor zunächst nur für Raumtexte bereits zugeordneter Räume, keine Änderung an IDs, Zuordnung, Verifikation, Graph, Medien oder Freigabestatus. Diese Einschränkung schützt insbesondere vor indirekter Änderung über Elternreferenzen. Admin verantwortet die Geometrie.

Gegeben zwei offene Bearbeitungen, wenn eine speichert, dann erhält die zweite 409 und verliert ihre Eingaben nicht stillschweigend. Import und visuelle Bearbeitung erzeugen dieselbe ungespeicherte Arbeitskopie. Veröffentlichen und Zurücksetzen erfordern erneute Prüfung im Serverprozess. Ein Rollback erhält die alte Revision und erfasst die neue Aktion im Audit.

Upload nur durch Admin. JPEG/PNG unter begrenzter Bytegröße, dekodierte Pixel begrenzen, WebP neu kodieren. Grundriss nur im geschützten Editor. Medien-ID allein ist kein Leserecht; öffentliche Auslieferung nur für ein publiziertes Panorama. Bei Überschreitung der Limits Bearbeitung ohne Datenverlust fortsetzen.
