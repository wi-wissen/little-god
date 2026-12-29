# Architektur

```
site/                     Website (de, en) um das Spiel herum, statisch: site/README.md
site/play.html, src/main.js   Einstieg ins Spiel unter /play/ und /spielen/
src/
  brand.js      Spielname, Untertitel (einzige Stelle)
  sim/          Regeln: reines JS, deterministisch
    sim.js      Welt, Takt, Befehle, Ereignisse     fixed.js rng.js hash.js serialize.js
    terrain.js  Höhenkarte, Wasser, Hang            nav.js   Begehbarkeit, Wegsuche, Straßen (avoid.js: einander ausweichen)
    data/       buildings, resources, people, miracles, wonders, creature, units, alignment, tribute, balance
    systems/    physics, people, needs, gather, build, influence, impress, migration, miracles, creature,
                army, siege, alignment, tribute, disasters, victory
    lands/      je Land eine Datei: Gelände (Seed + Formen), Startzustand, Ziele, Aufträge
  ai/           gegnerische Götter und Völker – erzeugen nur Befehle
  render/       Three.js: World, CameraRig, sky, terrain, water, nature, buildings/, people, creature/, hand, effects, kit/
  game/         Engine (Schleife, Auswahl, Bauvorschau), Input (Maus, Tastatur, Touch), gestures (Wunder zeichnen)
  ui/           Vue: Menüs, Leiste, Bauen, Kreatur, Aufträge, Tribut, Dialoge
  audio/        lokale Web-Audio-Ausgabe für Ereignisse, Kamera und Umgebung (AUDIO.md)
  i18n/ save/
scripts/        balance-run.mjs (Partien ohne Bild), shots.mjs (Screenshots aller Ansichten)
tests/ e2e/
```

## Leitregeln

1. **Befehle sind der einzige Eingang**, für Spieler, KI und später Netzwerk: `{ type, god, … }`. Die Sim prüft jeden Befehl
   und antwortet bei Ablehnung mit einem Code `err.*`.
2. **Determinismus.** Takt 100 ms. Längen in mm (1000 = 1 m), Winkel in 1/4096 Umdrehung mit Tabelle, Anteile in Promille.
   Entities werden nach ID durchlaufen. Test: gleicher Seed und gleiche Befehle ergeben je Takt denselben Hash, auch nach
   Speichern und Laden. Diese Regel schützt auch Fehlersuche und Balance-Läufe; bitte nicht aufweichen.
3. **Sim kennt keine Grafik.** Der Renderer interpoliert zwischen zwei Takten und ordnet Typen Modellen zu.
4. **Alle Götter sind gleich.** Spieler und Gegner nutzen dieselben Befehle, Kosten und Grenzen. Schwierigkeit ändert nur
   Reaktionszeit und Planungstiefe der KI, nie Regeln.
5. **Vue fasst keine Three-Objekte an.** Es bekommt wenige Male pro Sekunde einen kleinen reaktiven Ausschnitt.

## Hand und Physik (der heikle Teil)

Die Hand wirkt auf die Regeln, muss also in die Sim – aber nicht jede Mausbewegung:

- `grab { target }` nimmt auf, `release { x, z, y, vx, vz, vy }` lässt los. Dazwischen gehört das Objekt der Hand; der Renderer
  zeigt es sofort an der Maus, die Sim kennt nur `heldBy`. Einmal je Takt meldet `hand { x, z }` die Lage (für Reaktionen von
  Volk und Kreatur). Die Hand reagiert dadurch ohne Verzögerung, die Regeln bleiben reproduzierbar.
- Wem ein Loslassen gilt, sagt allein `src/game/aim.js` (Zeiger und Blicklinie durch das Getragene, zuerst die Schale des eigenen Altars);
  daraus folgen der Ort im `release` und das Leuchten der Schale (`hand.altar`, `render/views/bowl.js`).
- Wo die Hand gezeichnet wird, sagt `src/game/handPlace.js`: Die freie Hand liegt immer auf der Blicklinie durch den Zeiger, im selben Bild.
  Weicht sie dem Boden aus, rückt sie auf dieser Linie zur Kamera, am Bildschirm bleibt sie stehen. Gemeint ist immer der Boden unter dem Zeiger (`hand.mark`).
  Ein getragenes Ding schwebt über seinem Ablageort, der genau unter dem Zeiger liegt. Am Bildrand wird die leere Hand kleiner und gibt an den
  Systemzeiger ab (`hand.fit`). Boden frei hält `views/hand.js` mit Punkten auf der Haut in jeder Haltung; eine greifende Hand hebt dafür den Arm.
- Was die Hand hält, hängt unter ihr, sinkt beim Absetzen aber nie ein (`src/render/hang.js`).
- Flug: Wurfparabel in Ganzzahlen (Position in mm, Geschwindigkeit in mm/Takt, feste Schwerkraft), Aufprall gegen
  Höhenkarte, Kreise und gedrehte Rechtecke, höchstens zwei Abpraller, dann Rollen am Hang bis zum Stillstand.
- Kein allgemeiner Physikmotor. Trümmer, Funken und Tücher sind nur Darstellung.

## Welt

- Land 512×512 m, Höhenkarte 257×257 bei 2 m Raster, aus Seed und Formen je Land erzeugt; Bauen ebnet die Grundfläche ein.
- Gebäude stehen **frei gedreht** (kein Bauraster), Grundfläche als gedrehtes Rechteck. Beim Platzieren wird die passende
  Zelle des Wegerasters (1 m) gesperrt, die Türzelle bleibt frei.
- Wege: A* auf dem Raster mit Gebieten (Erreichbarkeit zuerst prüfen). Für Heere und beliebte Ziele Flussfelder, die sich
  viele Figuren teilen. Straßen senken Wegkosten.
- Einfluss ist eine Rasterkarte (2 m) je Gott, neu berechnet, wenn sich Quellen ändern.

## Natur, Wasser und Licht (Darstellung)
Alles liest nur die Sim. Ein Wind für alles: `nature/wind.js` (Richtung, Tempo, Böen); Wege wiederholen sich nach 512 m, darum haben
Muster ganze Wellen auf dieser Strecke. Reine Logik liegt in `src/render/nature/`, was zeichnet in `src/render/views/`.
- **Wasser:** `nature/sea.js` Takt von Wellen und Auflauf, geteilt von `views/water.js` und `views/terrain.js` (Schaum, nasser Streifen) ·
  `nature/shore.js` Ufer als Höhenrand in acht Richtungen (dunkles Spiegelbild), Brandung · `nature/rings.js` Ringe, für alle über
  `world.rings.add()` · `nature/waterlife.js` und `views/waterside.js` Enten, Fische, Stege mit Booten, Gischt, Dampf, Nebel.
- **Licht:** `dayTime.js` Tagesfarben, `views/sky.js` macht daraus Lampen, Himmel und `world.mood` (`glint`, `haze`, `shafts`, `dew`) ·
  `nature/glow.js` und `views/glow.js` Lichtschächte, nachts Licht vor bewohnten Häusern · Himmelsschatten unter Bäumen und an Wänden im
  Alpha von `nature/ways.js`.
- **Wetter:** `views/weatherLook.js` ergibt `world.weather` · `nature/cover.js` Schnee auf Dächern und Pflanzen, eine Zeile je Material ·
  `nature/drips.js` und `views/drips.js` Tropfen von der Traufe · `flashes.js` Schalter für Blitze (Einstellung; ruhige Darstellung schaltet sie aus).
- **Stufen:** niedrig nur Grundfarben und Ringe; mittel Schaum, Uferschatten, Tiere, 12 Lichtschächte; hoch dazu Spiegelung aus dem Bild und 36 Lichtschächte.

## Flüssigkeit und Entwickleransicht

- **Stufe:** `src/render/quality.js` beginnt am Rechner mit Mittel, auf Handys und ohne Grafikkarte mit Niedrig; Hoch wählt nur der Spieler.
  Bilder und Shader gehören zur geladenen Seite (`loadedTier`). Wer die Stufe im Spiel wechselt, bekommt die Seite neu geladen und spielt an derselben Stelle weiter (`loadAnew` in `App.vue`).
- **Auflösung:** `src/game/pace.js` misst die Bildzeit und zeichnet bei weniger als 48 Bildern je Sekunde mit weniger Bildpunkten (bis 55 % je Richtung), nur bei automatischer Stufe.
  Hilft auch das nicht, bietet das Spiel eine einfachere Grafik an.
- **Entwickleransicht:** F3 oder Einstellungen. `src/game/meter.js` sammelt die Zeiten, `report()` macht daraus den Text zum Kopieren: Bildzeit, Anteile, langsamste Ansichten,
  Zeit der Grafikkarte (nur wo der Browser sie verrät), Maus bis Bild, Auflösung, Kamera.
- **Feste Plätze:** Eine offene Karte liegt neben den Knöpfen am rechten Rand, kein Knopf weicht aus (`e2e/smooth.spec.js`).

## Größenordnung

Ziel: 4 Städte, 800 Menschen, 300 Soldaten, 250 Gebäude, 2 Kreaturen. Budget Sim ≤ 8 ms je Takt am Desktop.
Bedürfnisse und Berufswahl laufen gestaffelt (jede Figur alle 10 Takte), Bewegung jeden Takt.

## Speichern

Format `{ version, land, seed, tick, state }`, komprimiert, in IndexedDB, dazu Export als Datei. Jede Formatänderung erhöht
`version` und bringt eine Migration mit. Kreatur, Tribut und Freischaltungen wandern als eigener Block von Land zu Land.

## Die Enden der Kampagne

Die drei Enden spielen in der laufenden Welt (`src/render/ending/`, gerufen von `src/game/finale.js`): `plan.js` nennt je Zeile ein Bild
(Ort, Kamera, Leute, Hände, Licht), rein und getestet; `sets.js` baut Tezcas Raum, die Markttafel und die schwarze Treppe. `World.stage()`
leiht die Welt solange aus: eigene Tageszeit, Gesinnung und Wetter, alles vom Spiel ausgeblendet. Die Sim steht still und wird nur gelesen.
Sobald das letzte Land gewonnen ist und nur noch die letzte Tat fehlt, bereitet `finale.js` das Ende im Hintergrund vor (`ahead`: Figuren, Orte, Texturen
und Shader, etwa 5 ms je Bild); wechselt die Gesinnung noch, beginnt es neu. Hinter geschlossenem Vorhang wird nichts gezeichnet.
Solange die Zeile `last` (der Löffel) offen ist, kommt nach dem Sieg kein Endbildschirm und keine Pause (`src/game/epilogue.js`); die Wahl steht nach dem Ende.

## Aus Kronland

Das Repo `wi-wissen/kronland` ist öffentlich und vom selben Autor. Übernehmen und anpassen statt neu erfinden:

| Datei dort | Nutzen hier |
|---|---|
| `src/sim/fixed.js`, `rng.js`, `hash.js`, `dirs.js` | Zahlen, Zufall, Hash (Kachel → mm) |
| `src/sim/serialize.js`, `src/save/` | Speicherformat, Plätze, Migration |
| `src/game/loop.js`, `gestures.js`, `longPress.js`, `wheelKind.js` | Schleife und Eingabe |
| `src/render/CameraRig.js`, `quality.js`, `lod.js` | Kamera, Grafikstufen, Detailstufen |
| `src/i18n/` (Gerüst), `src/ui/plugin.js`, `tooltip.js` | Texte, Hinweise |
| `tests/sim/rules.test.js`, `determinism.test.js`, `integers.test.js`, `fuzz.test.js` | Wächter der Leitregeln |

Python-Skripte und Welteneditor kommen dazu.

Nicht übernehmen: Modelle, Audio, Nebel des Krieges, Missionen, Arbeiter- und Steuerlogik.

## Prüfung

Nur lokal, keine GitHub Actions. `npm test` (Vitest), `npm run test:e2e` (Playwright), `npm run balance` (Partien ohne Bild),
`npm run check` (alles, was vor einem Commit grün sein muss). CI kommt erst, wenn das Repo öffentlich wird.
