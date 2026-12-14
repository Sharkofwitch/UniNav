# UniNav · Abnahmevertrag

Ziel: Ein Gast findet ein publiziertes Ziel ohne Konto innerhalb von zehn Sekunden. „Kein geprüfter Weg“ ist ein korrektes Ergebnis, eine geschätzte Verbindung durch eine Wand nicht. Nur zur Orientierung, keine Fluchtwegführung. Ausgeschlossen: BLE/WLAN-Ortung, Belegung, Studierendenkonten und Verkehr.

## Annahmen und Fachregeln

Ein selbst gehosteter Node-24-Prozess, Docker, persistentes lokales SQLite-Volume, Drizzle, keine kostenpflichtigen Dienste. OSM/ODbL für draußen; zwei getrennt aktivierbare Demo-Gebäude als **gemeinsames** Testnetz ohne Verbindung zum echten Netz. Reale Innenpläne und Bilder bedürfen der Freigabe. Startpunkt ungefähr 8.771 E, 51.708 N, Warburger Straße 100. DE als Rückfall, EN nach Browser oder Auswahl. Standard 1,3 m/s, stufenlos 1 m/s, 25 s Aufzugwartezeit, 90 cm lichte Mindestbreite als Planungsannahme, keine Zusicherung der Betriebsbereitschaft.

[Raumangaben der UPB](https://www.uni-paderborn.de/en/university/how-to-get-here-campus-map): W1.101 bezeichnet Gebäude W, Etage 1, Raum 101; ME0.203 hat zwei Buchstaben; A1 ist ein Hörsaal, G und AM stehen allein. P4.3.02 bedeutet P4, Etage 3, Raum 02. Etagen nie aus Suchtext ableiten. O2.267 ist ein Testfall, kein Lagebeleg. Exakter Code vor toleranten Schlüsseln, mehrdeutige Resultate zur Auswahl.

## Akzeptanzfälle (gegeben → wenn → dann)

OSM-Stichprobe 13.12.2026: im Ausschnitt 8.763/51.703–8.781/51.711 liegen ME (Way 461392072) und C (Way 461534297) unmittelbar am angenommenen Zentrum. Dieses ist ein Kartenausschnitt, kein Eingang. Getrennt aktivierbar bedeutet hier: **ein** Demo-Modus für beide Gebäude, getrennt vom realen Campus.

1. **S1 Lena**: Demo aktiv → O2.267, o2 267 oder O 2.267 eintippen und Enter → unter 100 ms Treffer, Karte mit Demo, Gebäude O, Ebene 2, Route.
2. **S2 Lena**: Haltestelle im Testnetz → Ziel oben auswählen → über Eingang und vertikale Kante, Linien je Etage, verständliche Schritte, Summe von Länge und Zeit.
3. **S3 Jonas**: alternative Treppe → stufenlos wählen → nur ausreichend breite, explizit stufenlose Kanten; ohne Aufzug eindeutige Absage, kein stiller Profilwechsel.
4. **S4 Dr. Weber**: englische Ansicht, zwei verlinkte Standpunkte → schwenken und Hotspot aktivieren → Position und Blickkegel aktualisieren sich, Fokus kehrt zurück.
5. **S5 Lena**: erfolgreicher Erstbesuch und Offline-Bereitschaft → Netzwerk trennen, neu laden → Karte, Suche und S2 aus derselben Revision nutzbar.
6. **S6 Aylin**: Ziel gewählt → QR drucken und dekodieren → öffnet genau diesen Ort im neuen Browser ohne Standortübertragung.
7. **S7 Sandra und Marc**: Editor mit einem Gebäude → Plan mit drei Passpunkten verankern, Raum zeichnen und Tür anschließen → nur intern sichtbar; nach Graphprüfung durch Admin veröffentlichen, extern prüfen, Revision zurückrollen; fremdes Gebäude und Viewer-Schreiben abweisen.
8. **S8 Alle**: Ortung verweigert/ungenau, unbekannter Code, Netzlücke oder fehlendes Bild → Aktion versuchen → konkrete Ursache und manueller Ausweg, Suche bleibt nutzbar.

## Rückverfolgbarkeit (Soll, Nachweisstand siehe Prüfprotokoll)

|FR|Priorität|Prüfbarer Vertrag|Test|
|---|---|---|---|
|01|M|Zoomen, drehen, 3D kippen, Norden und Standort setzen|S8|
|02|M|Beschriftete Flächen extrudieren, per Tipp öffnen|S1|
|03|M|Ebene wechseln, nur zugehörige Räume, Türen, WC, Treppe, Lift und Eingänge zeigen|S2|
|04|M|Tippfehler, Umlaute, Codes, POI, Verlauf und Tastatur finden Ziel|S1|
|05|M|Standort, Suchziel oder Kartenpunkt als Start, Linie, Text und Summen|S2|
|06|M|Unbekannte Breiten sperren, Absage begründen|S3|
|07|S|Überdacht und einfach gewichten|S2|
|08|M|Details inkl. Typ, Kapazität, Ausstattung, Zeiten, Medien oder fehlende Angaben, Teilen, Route|S1,S8|
|09|M|/r/code, /b/id und /route?from=&to=&profile= auflösen, QR|S6|
|10|S|Favoriten und Verlauf lokal wiederherstellen|S1|
|11|S|Einrichtungen nach Kategorie filtern|S1|
|12|C|Route mit QR übertragen|S6|
|13|M|2:1-Bild mit Touch, Maus, Tasten, Gyro und Vollbild|S4|
|14|M|Hotspotwechsel synchronisiert Minimap|S4|
|15|S|Vorschau am Wegpunkt|S4|
|16|M|Fehlendes Bild benennen|S8|
|17|M|Server prüft Identität, Rolle und Objektbereich bei jedem Zugriff|S7|
|18|M|Campus, Gebäude, Ebenen, Räume, POI anlegen, lesen, ändern, löschen; Schemafehler lokalisieren|S7|
|19|M|Plan ausrichten und Polygone nachzeichnen und korrigieren|S7|
|20|M|Knoten/Kanten samt Breite ändern, Inseln, fehlende Ebenen und unerreichbare Türen blockieren|S7|
|21|M|Panorama prüfen, skalieren, platzieren, einnorden und verknüpfen|S4,S7|
|22|M|Undo/Redo, Entwurf, Diff, Publish, Rollback mit Akteur und Zeitpunkt|S7|
|23|M|JSON, GeoJSON und Raum-CSV mit Fehlerbericht vor Übernahme in beide Richtungen|S7|
|24|S|Anzahl fehlender Geometrien, Medien und Prüfungen|S7|
|25|S|Medienreferenzen auflisten|S7|
|26|C|Fehlermeldung im Admin lesen|S8|
|27|M|Installieren, offline kalt starten|S5|
|28|M|DE/EN erkennen und umstellen|S4|
|29|M|Hell, dunkel und System wechseln|Visuell|
|30|M|Drei mobile Rastpunkte, schwebende Desktopspalte|Visuell|
|31|S|Nur anonyme optionale Statistik|Datenschutz|

NFR 01–11 sind verbindliche Freigabeschranken gemäß [Testplan](05_TEST_PLAN.md).

Abgleich mit dem tatsächlich umgesetzten Stand: [Nachweismatrix](quality/TRACE.md).
