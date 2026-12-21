# Datenvertrag

WGS84 `[Länge,Breite]`, Längen in Metern, Zeiten in Sekunden. Fachobjekte haben stabile ID, `provenance` (osm, official, manual, demo), `verified` und Änderungszeit. Demo nie verifiziert. Import-IDs mit Quellpräfix, sonst UUIDv7. Gelöschtes bleibt in alten Revisionen. Keine personenbezogenen Daten in öffentlichen Dokumenten.

|Objekt|Schlüssel und Invarianten|Beispiel (Demo)|
|---|---|---|
|Campus|ID, Zentrum innerhalb Bounds, Zoom, Name|Testcampus|
|Building|Campus, Code, DE/EN, geschlossener einfacher Ring, Höhe, Eingänge, Adresse, Zeiten, Hinweise|O|
|Level|Gebäude + Ordinal eindeutig, Titel, Plan mit ≥3 nicht kollinearen Punktpaaren|O/2|
|Room|Ebene, eindeutiger Campuscode, Typ, Titel, Aliasse, Ring, Tür, Kapazität, Ausstattung, buchbar, Breite, stufenlos|O2.267|
|POI|Kategorie, Punkt, optionale Ebene, Zeiten|Haltestelle|
|PathNode|Punkt, Ebene oder draußen, Art|Tür|
|PathEdge|gültige Enden, Richtung, Länge, Art, Zusatzzeit, Breite, überdacht, innen, stufenlos|Aufzug|
|Panorama|Punkt, Ebene, Medium, Nordoffset, Höhe, Links mit Ziel, yaw, pitch, Text|Eingang|
|Media|ID, Typ, Varianten, Rechte, Zuordnung|Plan|
|User / Session|Login eindeutig, Hash, Rolle, Gebäudemenge / Tokenhash, Ablauf|Editor O|
|Revision / AuditLog|aufsteigende Version, Inhalt / Akteur, Zeitpunkt, Aktion und Bezug|Publish 2|
|Setting|Campus und Schlüssel eindeutig|Wartezeit 25|

Arbeitsdokument und Revisionen speichern die zusammengehörigen Fachobjekte als validiertes JSON statt separater räumlicher Tabellen. ID- und Adjazenzindizes beim Einlesen bilden. Vor Veröffentlichung Duplikate, Referenzen, Selbstschnitte, gerichtete Erreichbarkeit vom Eingang und Verbindungen der Ebenen prüfen. Öffentlicher Export enthält keine Konten, Sitzungstoken oder internen Pläne.

Getrennte Namensräume: ein Demo-Dokument mit beiden Testgebäuden, ein reales Dokument. Beim Umschalten Auswahl und Route verwerfen. Ein Demo-Link muss den Modus explizit enthalten. Reale Standorte dürfen nie in das Testnetz einrasten. Bei echten Daten sind unbekannte und ungeprüfte Zugänglichkeitsmerkmale ein Ausschlussgrund im stufenlosen Profil. Im Testnetz ist die Simulation an jedem Ergebnis zu kennzeichnen.

## Ausgelieferte Abbildung

`src/db/004.sql` ersetzt den globalen Anmeldezähler aus Migration 003 durch `attempts(bucket, account, count)` mit zusammengesetztem Primärschlüssel. Erfolgreiche Anmeldungen geben ihren Platz wieder frei. Es werden keine IP-Adressen gespeichert.

`src/db/005.sql` legt `feedback(campus, category, count)` an. Nur freiwillige Einzelaktionen erhöhen einen der maximal zwölf Zähler. Die Datenbank enthält weder Einzeldatensätze noch Zeitpunkte, Freitext, Orts-, Sitzungs- oder Gerätekennungen zu den Meldungen. Die Summen bleiben in der Datenbank und in Backups. Das Abschalten blendet die Funktion aus und unterbindet weitere Schreibvorgänge. Der Dienst akzeptiert pro Prozess maximal 60 Meldungen pro Minute; Mehrfachabgaben sind möglich. Auf Vercel bleibt er abgeschaltet.

Bei der ersten redaktionellen Änderung einer importierten OSM-Zeile wechselt `provenance` zu `manual`. `originalProvenance` hält die ursprüngliche Herkunft fest, sofern sie abweicht. Der Server leitet diesen Wert für Objekte aus dem vorherigen Entwurf ab. Eine Wiederherstellung übernimmt die historischen Felder der Revision. Bereits vor dieser Änderung bearbeitete Datensätze werden nicht nachträglich umetikettiert.

`src/lib/model.ts` ist das ausführbare Schema. `data/upb.json` und `scripts/demo.ts` sind vollständige Beispiele. Die SQL-Migrationen `src/db/001.sql` bis `003.sql` legen `drafts` (Campus-PK, Version), `revisions` (Index campus/id), `search_index` (Revision-PK), `users`, `sessions`, `audit`, `attempts` und `media` an. Medien sind WebP-BLOBs in zwei Größen mit Zuordnung zu Campus, Art und Autor. Der Grundriss verweist auf drei Paare aus normierter Bildecke und geografischer Position. Fachobjekte im JSON tragen Provenienz; Systemtabellen nutzen stattdessen Akteur und Zeitpunkt bzw. technische Schlüssel. Neue Editor-IDs sind UUIDv4, nicht v7. Keine Historie einzelner unveröffentlichter Entwürfe. Der Detailvertrag oben ist Zielbild; insbesondere Bounds, Buchbarkeit, Hausadresse, getrennte Türattribute und explizite Löschzeitpunkte sind nicht vollständig modelliert.
