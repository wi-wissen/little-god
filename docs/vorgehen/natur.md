# Natur, Wetter, Skripte, Welteneditor

Für jemanden, der Little God nicht kennt. Nur was sich bewährt hat, mit Datei, Befehl und Kennzahl.

## Reihenfolge
1. **Wetter in die Regeln, nicht nur ins Bild.** Die Simulation entscheidet Art, Stärke, Wind und Blitze (`src/sim/systems/weather.js`), das Bild folgt. Nur so passt
   Regen zum Wachstum und bei allen Mitspielern fällt derselbe Blitz.
2. **Skriptsprache einbauen, ein Land umstellen,** dann erst die übrigen Länder und den Editor. Die alte Schreibweise danach sofort löschen.
3. **Editor:** erst Gelände und Setzen, dann Geschichte (Bausteine und Code), zuletzt Teilen.
4. **Natur:** Pflanzen und Wind, Wasser, Licht. Jede Stufe mit Vorher, Nachher und Kosten.

## Länder umstellen, ohne sie zu verändern
- **Vor dem Umbau Partien aufzeichnen,** danach nachspielen: `node scripts/same.mjs record <ordner> land1 …`, dann `check`. Verglichen wird der Hash alle 1000 Takte,
  ab der Mitte auch mit einer gespeicherten und geladenen Kopie. Fertig ist es, wenn überall „same“ steht.
- Ändert sich eine Regel mit Absicht: neu aufzeichnen und dazuschreiben, warum.
- Beim Umschreiben fallen alte Fehler auf (eine Belohnung kam vor der Leistung). Erst gleich umstellen, dann einzeln berichtigen, mit einem Test, der am alten Stand durchfällt.

## Skripte
- **Eigene kleine Python-Maschine** (`src/script/`, ohne Bezug zum Spiel): läuft in Schritten mit Budget je Takt, lässt sich mitten im Satz speichern, Fehler nennen Zeile und
  Vorschlag. Kosten im größten Land im Schnitt 0,03 ms je Takt (`scripts/script-cost.mjs`).
- **Einzelne Kostenspitzen** erst glauben, wenn sie in jeder Wiederholung beim selben Takt auftreten. Fast alle kamen vom geteilten Rechner.
- **Persönliches für jeden Spieler, Weltveränderndes einmal.** Diese eine Regel beantwortet fast jede Frage zum gemeinsamen Spiel. Den Gott von Anfang an als
  Parameter führen, nie Spieler 0 annehmen, auch nicht in der Darstellung.
- **Geänderte Texte** dürfen Spielstände nicht ungültig machen, geänderte Handlung läuft mit Meldung weiter (`src/sim/scripting/update.js`).
- **Zwei Rechner, ein Spiel:** `node scripts/twins.mjs banks table browser` lässt zwei Prozesse und Chromium 30 Spielminuten nachspielen. Fehlertexte der JS-Maschine dürfen nie
  in den Hash, sie unterscheiden sich je Browser.

## Editor
- **Eine Wahrheit:** Bausteine sind nur eine Ansicht des Skripttexts. Beim Ändern wird nur die berührte Stelle ersetzt, Unbekanntes bleibt als Codeblock stehen. Test: alle eigenen
  Länder zerlegen und zeichengleich wieder zusammensetzen.
- **Bausteine aus Tabellen** (`storyParts.js`), dazu ein Test, der jeden einmal zeichnet. Er fand den Fehler, als ein Befehl eine neue Zahlenart bekam.
- **Unsere Länder im eigenen Editor öffnen** ist die beste Prüfung, ob er genug kann.
- **Probewelten** nie speichern und nie als Fortschritt zählen. Laden erst bei Bedarf, das Hauptmenü bleibt klein.
- **Fremde Dateien sind feindlich:** Größen vor dem Auspacken prüfen, Prüfsumme neu rechnen, Unbekanntes ablehnen, jede Menge begrenzen, Namen wie `constructor` abfangen, Text nie als HTML
  zeigen. Danach einen Agenten beauftragen, der es kaputt machen will: Er fand Skripte, die das Spiel eine Minute lang anhielten.

## Natur
- **Eine Formel für Boden und Gras** (`src/render/nature/meadow.js`): Der Boden rechnet je Bildpunkt, das Gras je Halmstreifen, beide mit denselben Zeilen. Darum gibt es keinen Rand, wo das Gras aufhört.
- **Bilder liefern nur das Muster:** Jedes Grasbild wird durch seine Durchschnittsfarbe geteilt (`MEANS` in `material.js`), die Farbe kommt vom Boden. Die Halme bekommen die Normale des Geländes, sonst wirkt die Wiese unruhig.
- **Breite, geneigte Streifen statt Büschel** schließen die Fläche: gleich viele Dreiecke, viel mehr Deckung.
- **Ein Wind für alles** (`nature/wind.js`): Gras, Bäume, Fahnen, Wäsche, Rauch, Wellen und Regen lesen dieselben Werte.
- **Dichtes Gras nur nah an der Kamera,** nach außen in den Boden auslaufen lassen.
- **Flimmernde Blattränder** kamen vom Nachbarbild auf derselben Textur. Randproben innerhalb der eigenen Karte halten und ferne Blätter etwas größer werden lassen.
- **Wasser lebt am Rand:** auslaufende Wellen, nasser Sand, klares flaches Wasser. Ein gleichmäßiges Schaumnetz oder helle Flecken mit harten Kanten sehen sofort falsch aus.
- **Licht deutlich machen:** Eine Änderung, die man nur im Vergleich sieht, lohnt die Kosten nicht. Warme Sonne gegen kühlen Schatten wirkt am meisten.
- **Tafel zur Abnahme:** Orte als Zeilen, Wetter als Spalten, gut und böse (`scripts/look/weather.mjs`). Erst nebeneinander fallen falscher Himmel im Nebel und zu dunkle Nächte auf.
- **Kosten messen:** alter und neuer Stand abwechselnd im selben Lauf, Verhältnis statt Millisekunden. Ergebnis hier: „Mittel“ höchstens +12 %, „Niedrig“ gleich, ohne Grafikkarte gemessen.

## Prüfen
- **Zeittests** Prozessorzeit messen lassen und vorher aufwärmen, sonst misst man das Übersetzen des Codes.
- **Zwei Playwright-Läufe** brauchen zwei Ordner mit eigenem `node_modules`: Vite sperrt den zweiten Vorschauserver.
- **„Bestanden“ nur glauben, wenn die Anzahl stimmt.** Ein Lauf, der gar nicht startet, meldet auch keinen Fehler im Spiel.
- **Zusammenführen vor der großen Prüfung,** nicht danach, sonst läuft alles zweimal.

## Unverändert mitnehmen
`src/script/` · `scripts/same.mjs` und `scripts/twins.mjs` als Muster · `src/sim/editor/pack.js`, `sha256.js` (sichere Dateien) · `src/ui/script/` (Codefenster mit Hilfe und Tastenleiste)
· `src/render/nature/wind.js`, `press.js`, `mips.js`.
