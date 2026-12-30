# Ruß in Nahaufnahme

Die Filmversion ist ein lokaler Prototyp für schwebende Dialogposen. Sie wird nur beim expliziten Laden auf der höchsten Detailstufe von Ruß gebaut. Das Spiel lädt den zusätzlichen Körper im normalen Betrieb nicht.

```js
const [film, baked] = await Promise.all([import('./russFilm.js'), load('russ-film')]);
const model = createAdvisor('russ', parts, pictures, { film: { ...film, baked } });
```

`load` stammt aus `folk/scene/pack.js`. Die Augen, Haare und Gesichtsmimik bleiben erhalten. Die Finger haben die bisherigen Gelenknamen, aber neue Ruhelängen. Die Korrektur der Handposition am Gürtel wird beim Wechsel in eine andere Geste ausgeblendet. Die Sprechbewegung aller Varianten enthält die Kieferkorrektur.

## Vorgehen für weitere Figuren

1. Zwei bis vier kritische Gesten wählen. Die Handfläche lokal aus Handgelenk und Fingeransätzen ausrichten. Erst die Position der Gelenke in der Ruhehaltung korrigieren, dann die Geometrie an diese Gelenke binden. Für Ruß ist der Mittelfinger am längsten. Ringfinger und Zeigefinger sind etwas kürzer. Der Daumen setzt tiefer an und liegt näher am Handballen.
2. Passende Ausschnitte der ursprünglichen Bemalung auswählen. Bei Ruß liefert die Rückseite des Kleides Gewebestruktur. Das Material benutzt die Koordinaten vor der Skelettverformung. So bleibt die Textur bei Bewegung auf der Oberfläche. Auf den Armen und Beinen wirkten die wiederholten Sommersprossen von Stirn und Wangen fleckig. Die aktuelle Variante verwendet den Hautton des ersten Modells mit sanften örtlichen Rötungen an Gelenken und Fingerspitzen.
3. Flügelspitzen und Stoffsaum im Modell markieren. Die markierten Stellen erhalten im Shader eine unregelmäßige Glühkante mit dunkler Kruste, hellen Rissen und flackerndem Kern. Transparente Flächen für Lichtschein und Funken folgen denselben Gelenken. Das Licht wird im Material simuliert und beleuchtet keine anderen Objekte.
4. Nur den neuen Körper in Blender reduzieren. Finger, Gelenke, Metallteile, Kragen und wichtige Außenkanten schützen. Die Hautgewichte den stärksten vier Gelenken zuordnen und normieren. Nahe Abschattungen in der Ruhepose pro Vertex berechnen. Bei beidseitigen Stofflagen die hellere Seite wählen. Das funktioniert auch bei mehrfach verwendeten Texturkoordinaten, die beim Backen einer gemeinsamen Schattenkarte überlappen würden.
5. Die Originalgröße am Zielbildschirm prüfen. Besonders auf Finger, Armreifen, Übergänge an Handgelenken, Hals und Kragen, Schlüssel vor dem Rock und die Kontur der gebeugten Knie achten. Ein Standbild zeigt keine Fehler beim Wechsel der Geste. Die Sitzposen und Leistung auf Zielgeräten vor einer Integration gesondert prüfen.

## Modell neu erzeugen

Die Datei `public/folk/russ-film.bin` enthält den vereinfachten Körper samt Glutflächen. Ohne diese Datei liefert der Generator die ausführliche Variante ohne vorberechnete Abschattung. Bei Änderungen der Bindepose oder der Geometrie die Datei neu erzeugen. Getestet mit Blender 4.3.2.

```sh
node scripts/people/russ-film/mesh.mjs
blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/people/russ-film/reduce.py
node scripts/people/russ-film/mesh.mjs pack
```

Der Blender-Faktor 0,54 gilt nur für den Körper. Die frühere Filmfassung hatte 110.883 Dreiecke, das überarbeitete Ausgangsmodell mit Funken 111.603. Die reduzierte Variante hat 75.292 einschließlich Kopf und Haaren. Bei Faktor 0,46 gingen an den Armreifen und Flügelspitzen sichtbare Details verloren. Die niedrigere Dreieckszahl allein erlaubt keine Aussage zur Bildrate, da die neuen Materialien zusätzliche Berechnungen benötigen.

## Reproduzierbarer Vergleich

Im Projektverzeichnis mit installierten Abhängigkeiten und Playwright Chromium ausführen. Für ein abweichendes Chromium kann die Umgebungsvariable `CHROMIUM` den absoluten Programmpfad enthalten.

```sh
node scripts/people/russ-film/body.mjs /tmp/russ 1 4 5 6
node scripts/people/russ-film/board.mjs /tmp/russ /tmp/russ/vergleich.jpg
npx vitest run tests/render/advisors.test.js tests/render/russFilm.test.js
```

Serie 1 vergleicht die bisherige Spielfigur und das reduzierte Filmmodell in denselben beiden Posen. Serie 4 enthält nur die reduzierte Filmversion. Serie 5 prüft die ausgestreckte Hand und den besorgten Ausdruck. Serie 6 zeigt die neue Filmgeometrie vor der Reduktion. Die erste Filmversion zum Vergleich der Materialien liegt im Commit `0391654`.

Die Kamera rendert Ausschnitte eines Bildes mit 3840 × 2160 Pixeln. Der Abstand wird vor dem Rendern anhand der sichtbaren Höhe eingestellt. Das Vergleichsbild übernimmt die Pixel unverändert und prüft bei jedem Modell, dass es genau 1080 Pixel hoch ist.
