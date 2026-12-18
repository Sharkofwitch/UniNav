# UniNav · Produktseite

`/` wählt DE/EN nach Browsersprache, `/?lang=en` bzw. `/?lang=de` überschreibt die Wahl. `/app` startet die Karte, `/?demo` führt zur Simulation. Die Orts-, Panorama- und Routenlinks behalten ihren Pfad. Die Seite verwendet natives Scrollen; die optionale Bewegung der Abbildungen entfällt bei reduzierter Bewegung.

Für neue Aufnahmen einen lokalen Produktionsbuild mit `npm start -- --hostname 127.0.0.1 --port 3223` starten, dann `npx tsx scripts/capture-marketing.ts` und erneut bauen. Das Skript öffnet die Hybridkarte, die simulierte Route und den fiktiven Raum in zwei Sprachen. Keine Nutzerdaten einspeisen. Bildquellen: OSM und [Geobasis NRW](adr/008-orthophoto.md), Demo-Panorama siehe `/info`.

`npm run test:e2e -- product offline personal` prüft Navigation, externe Anfragen, Bilddekodierung, mobile axe-Prüfung, Offline-Links und Einstellungen. [Aufnahmen](quality/product) bei 390, 820 und 1440 px. [Mobiler Labortest](quality/product.json): LCP von 2783 auf 2185 ms nach Verkleinerung der Hybridaufnahme von 160 auf 67 KiB. [Browserprüfung](../tests/e2e/product.spec.ts) komprimiert alle initial abgerufenen Skripte einzeln mit gzip (141335 Bytes in Chromium, Grenzwert 150000). Sie prüft zusätzlich die Tastaturreaktion im Labor. Kein Feld-INP. [App separat](quality/lighthouse.json): Ladeansicht, keine Messung der Kartenbereitschaft.
