# Flaum und Ruß in Nahaufnahme

Die neuen Körper sind lokale Prototypen für schwebende Dialogposen. Das Spiel lädt sie erst nach expliziter Auswahl. Die bisherigen Spielmodelle bleiben erhalten. Für Flaum im Beispiel beide Vorkommen von `russ` in den Dateinamen und den Figurennamen durch `flaum` ersetzen.

```js
const [film, baked] = await Promise.all([import('./russFilm.js'), load('russ-film')]);
const model = createAdvisor('russ', parts, pictures, { film: { ...film, baked } });
```

`load` stammt aus `folk/scene/pack.js`. Die Augen, Haare und Gesichtsmimik bleiben erhalten. Die Finger haben die bisherigen Gelenknamen, aber neue Ruhelängen. Bei Ruß greift die Korrektur der Handposition am Gürtel nur in der entsprechenden Haltung. Sie wird beim Wechsel in eine andere Geste ausgeblendet. Die Sprechbewegung aller Varianten enthält die Kieferkorrektur.

## Vorgehen für weitere Figuren

1. Zwei bis vier kritische Gesten wählen. Die Handfläche lokal aus Handgelenk und Fingeransätzen ausrichten. Erst die Position der Gelenke in der Ruhehaltung korrigieren, dann die Geometrie an diese Gelenke binden. Für Ruß ist der Mittelfinger am längsten. Ringfinger und Zeigefinger sind etwas kürzer. Der Daumen setzt tiefer an und liegt näher am Handballen.
2. Passende Ausschnitte der ursprünglichen Bemalung auswählen. Bei Ruß liefert die Rückseite des Kleides Gewebestruktur. Das Material benutzt die Koordinaten vor der Skelettverformung. So bleibt die Textur bei Bewegung auf der Oberfläche. Auf den Armen und Beinen wirkten die wiederholten Sommersprossen von Stirn und Wangen fleckig. Die aktuelle Variante verwendet den Hautton des ersten Modells mit sanften örtlichen Rötungen an Gelenken und Fingerspitzen.
3. Flügelspitzen und Stoffsaum im Modell markieren. Die markierten Stellen erhalten im Shader eine unregelmäßige Glühkante mit dunkler Kruste, hellen Rissen und flackerndem Kern. Transparente Flächen für Lichtschein und Funken folgen denselben Gelenken. Das Licht wird im Material simuliert und beleuchtet keine anderen Objekte.
4. Nur den neuen Körper in Blender reduzieren. Finger, Gelenke, Metallteile, Kragen und wichtige Außenkanten schützen. Die Hautgewichte den stärksten vier Gelenken zuordnen und normieren. Nahe Abschattungen in der Ruhepose pro Vertex berechnen. Bei beidseitigen Stofflagen die hellere Seite wählen. Das funktioniert auch bei mehrfach verwendeten Texturkoordinaten, die beim Backen einer gemeinsamen Schattenkarte überlappen würden.
5. Die Originalgröße am Zielbildschirm prüfen. Besonders auf Finger, Armreifen, Übergänge an Handgelenken, Hals und Kragen, Schlüssel vor dem Rock und die Kontur der gebeugten Knie achten. Ein Standbild zeigt keine Fehler beim Wechsel der Geste. Die Sitzposen und Leistung auf Zielgeräten vor einer Integration gesondert prüfen.

## Besonderheiten bei Flaum

Kopf, Mimik und Locken stammen aus dem Spielmodell. Der gemeinsame Handaufbau in `advisorHands.js` arbeitet im lokalen Koordinatensystem der jeweiligen Hand. Die Ärmel haben ein enges Futter und eine äußere Lage, die nach der Armbewegung nach unten fällt. So klappt der Saum bei erhobenen Händen nicht über den Unterarm. Die drei Rocklagen öffnen sich unterschiedlich weit. Die Taille muss in den Bewegungen unter der Schärpe bleiben. Der Stoff übernimmt Helligkeitsunterschiede aus Flaums vorhandener Kleidtextur. Die feinen Härchen an den Samen und Bommeln entstehen im Material.

## Modell neu erzeugen

Die Dateien `public/folk/russ-film.bin` und `public/folk/flaum-film.bin` enthalten jeweils den vereinfachten Körper samt transparenten Flächen. Ohne Angabe von `ADVISOR` wird Ruß gebaut. Für Flaum vor den Aufrufen `export ADVISOR=flaum` setzen. Ohne diese Datei liefert der Generator die ausführliche Variante ohne vorberechnete Abschattung. Bei Änderungen der Bindepose oder der Geometrie die Datei neu erzeugen. Getestet mit Blender 4.3.2.

```sh
node scripts/people/russ-film/mesh.mjs
blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/people/russ-film/reduce.py
node scripts/people/russ-film/mesh.mjs pack
```

Der Blender-Faktor 0,54 gilt nur für den Körper. Die frühere Filmfassung hatte 110.883 Dreiecke, das überarbeitete Ausgangsmodell mit Funken 111.603. Die reduzierte Variante hat 75.292 einschließlich Kopf und Haaren. Flaum kommt von 115.907 auf 77.984 Dreiecke. Bei Faktor 0,46 gingen an den Armreifen und Flügelspitzen sichtbare Details verloren. Die niedrigere Dreieckszahl allein erlaubt keine Aussage zur Bildrate, da die neuen Materialien zusätzliche Berechnungen benötigen.

## Reproduzierbarer Vergleich

Im Projektverzeichnis mit installierten Abhängigkeiten und Playwright Chromium ausführen. Für ein abweichendes Chromium kann die Umgebungsvariable `CHROMIUM` den absoluten Programmpfad enthalten.

```sh
node scripts/people/russ-film/body.mjs /tmp/russ 1 4 5 6
node scripts/people/russ-film/board.mjs /tmp/russ /tmp/russ/vergleich.jpg
npx vitest run tests/render/advisors.test.js tests/render/russFilm.test.js
```

Serie 1 vergleicht die bisherige Spielfigur und das reduzierte Filmmodell in denselben beiden Posen. Serie 4 enthält nur die reduzierte Filmversion. Serie 5 prüft die ausgestreckte Hand und den besorgten Ausdruck. Serie 6 zeigt die neue Filmgeometrie vor der Reduktion. Die erste Filmversion zum Vergleich der Materialien liegt im Commit `0391654`.

Die Kamera rendert Ausschnitte eines Bildes mit 3840 × 2160 Pixeln. Der Abstand wird vor dem Rendern anhand der sichtbaren Höhe eingestellt. Das Vergleichsbild übernimmt die Pixel unverändert und prüft bei jedem Modell, dass es genau 1080 Pixel hoch ist.

## Spielmodelle ableiten und vergleichen

Für Hoch und Mittel verwendet das Spiel dieselbe Geometrie, für Niedrig eigene Kopfmodelle und Texturen. Beide Stufen haben bei jeder Figur dieselben Gelenke in derselben Reihenfolge. Das ist die Voraussetzung, um die Kleidung zu übertragen. Die neuen Körper werden für jede Stufe direkt aus dem parametrischen Ausgangsmodell erzeugt. Eine weitere Reduktion der bereits für den Film vereinfachten Geometrie würde die regelmäßigen Flächen und damit die Kontrolle über Details wie Schnürsenkel verlieren.

1. In `lod.mjs` die Abtastung für jedes Stoffstück und jede Kontur festlegen. Das Skript erkennt die von `Shape.sheet` angelegten Gitter an den Indizes. Bei Änderungen der Segmentzahlen im Generator die Zuordnungen für Ärmel, Zierränder, Flügel und Stiefel überprüfen.
2. Positionen, Normalen, Materialdaten und Gelenkgewichte gemeinsam übernehmen. Bei Flaum darf das verdeckte Stück Oberarm unter dem Ärmel entfallen. Sichtbare Finger, Schnürsenkel, Schleife und leuchtende Außenkanten bevorzugen. Blender berechnet für diese Stufen nur die Abschattung neu.
3. Die Varianten unter `scripts/people/work` ablegen. Die Spieldateien bleiben unverändert. Von der Projektwurzel aus ausführen, nachdem beide Filmdateien vorliegen.

```sh
(
  set -e
  for ADVISOR in flaum russ
  do
    for TIER in high low
    do
      export ADVISOR TIER
      node scripts/people/russ-film/mesh.mjs
      blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/people/russ-film/reduce.py
      node scripts/people/russ-film/mesh.mjs pack
    done
  done
  node scripts/people/russ-film/body.mjs /tmp/vergleich game
)
```

`/tmp/vergleich/spiel.jpg` zeigt alle drei Varianten mit gleicher Kameraskala und ruhiger Sprechgeste. Für die Filmreferenz werden in beiden Zeilen Kopf und Texturen der höchsten Stufe geladen. Der Renderer verwendet bei 3840 × 2160 die Funktion `tall` und den Sprechzuschlag `NEARER`. Die nominelle Höhe von 475,2 Pixeln bezieht sich auf den Modellmaßstab. Haare, Hörner und Pose beeinflussen die sichtbare Höhe. Die Figuren werden vor neutralem Hintergrund zentriert und ohne nachträgliche Skalierung übernommen. Partikelsystem, Hintergrund und dynamische Auflösung sind für diesen Vergleich ausgeschaltet.

Vor dem Austausch im Spiel beide Figuren auf der Kreatur testen. Die bisherige Sitzverformung des Rocks erkennt die neuen Stoffmaterialien an Flaum noch nicht. Auch die Kosten der Materialien und transparenten Flächen auf schwächerer Hardware messen.

### Dreiecke pro kompletter Figur

| Figur | Hoch und Mittel bisher | Hoch und Mittel neu | Niedrig bisher | Niedrig neu | Film |
|---|---:|---:|---:|---:|---:|
| Flaum | 39.172 | 39.915 | 11.140 | 11.567 | 77.984 |
| Ruß | 39.097 | 39.935 | 10.757 | 11.907 | 75.292 |

Bei der Sichtprüfung auch auf die Verbindung von Fingern und Handgelenk achten. Handfläche und Schulterkugel haben bei beiden Modellen dieselbe Gittergröße. Die Reduktion unterscheidet sie am Pol der Kugel. Der Test prüft deshalb zusätzlich, ob zwischen Handgelenk und Fingeransatz weiterhin Punkte der Handfläche liegen.
