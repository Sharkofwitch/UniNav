# Phase 13 · Kartenoberfläche

Arbeitsstand: Start, Suchsheet und Kartentasten. Das [Glas-Labor](12_GLASS_SYSTEM.md) bleibt separat, bis der Mittelklasse-Nachweis vorliegt. Die Bilder zeigen die bisherige Materialtechnik mit zusätzlichem opakem Modus.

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

## Kartensteuerung

Eine schmalere Tastengruppe mit geraden Trennlinien, 44 px großen Zielen und einem 3D-Schalter ohne doppeltes Symbol. Die Übersicht bietet nach Verschiebung oder Zoom eine Zentriertaste. Die Detailkarte zeigt den Nordpfeil erst bei Drehung. „Transparenz reduzieren“ wirkt auf die bisherigen Navigationsflächen und bleibt lokal gespeichert. Das System kann Transparenz ebenfalls unterbinden.

## Offene Abnahme

S9 teilweise belegt. Ausstehend sind unter anderem die Integration der drei Materialstufen, die visuelle Prüfung des Themenwechsels auf Flackern, Kartenvorschau bei Trefferfokus, finale Entdecken-Kacheln, Detail-, Routen-, Navigations-, Einstellungs- und Teilen-Ansichten sowie die vollständige Fidelity-Matrix. Die neue Suchoberfläche ist keine Abnahme dieser Folgeansichten.
