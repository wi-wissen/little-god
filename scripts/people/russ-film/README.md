# Flaum und Ruß in Nahaufnahme

Die Filmfassung für Nahaufnahmen wird ausdrücklich ausgewählt. Für Hand, Schulter und [Missionsrollen](../../../docs/vorgehen/fernstufen.md#flaum-und-ruß-in-einer-mission) lädt das Spiel automatisch die unten beschriebenen leichteren Fassungen. Die bisherigen Spielmodelle dienen als Rückfall bei fehlenden Dateien. Für Flaum im Beispiel beide Vorkommen von `russ` in den Dateinamen und den Figurennamen durch `flaum` ersetzen.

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

Kopf, Mimik und Locken stammen aus dem Spielmodell. Der gemeinsame Handaufbau in `advisorHands.js` arbeitet im lokalen Koordinatensystem der jeweiligen Hand. Die Ärmel haben ein enges Futter und eine äußere Lage, die nach der Armbewegung nach unten fällt. So klappt der Saum bei erhobenen Händen nicht über den Unterarm. Die vier Rocklagen öffnen sich unterschiedlich weit. Die Taille muss in den Bewegungen unter der Schärpe bleiben. Der Stoff übernimmt Helligkeitsunterschiede aus Flaums vorhandener Kleidtextur. Die feinen Härchen an den Samen und Bommeln entstehen im Material.

## Modell neu erzeugen

Die Dateien `public/folk/russ-film.bin` und `public/folk/flaum-film.bin` enthalten jeweils den vereinfachten Körper samt transparenten Flächen. Ohne Angabe von `ADVISOR` wird Ruß gebaut. Für Flaum vor den Aufrufen `export ADVISOR=flaum` setzen. Ohne diese Datei liefert der Generator die ausführliche Variante ohne vorberechnete Abschattung. Bei Änderungen der Bindepose oder der Geometrie die Datei neu erzeugen. Getestet mit Blender 4.3.2.

```sh
node scripts/people/russ-film/mesh.mjs
blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/people/russ-film/reduce.py
node scripts/people/russ-film/mesh.mjs pack
```

Der Blender-Faktor 0,54 gilt nur für den Körper. Die frühere Filmfassung hatte 110.883 Dreiecke, das überarbeitete Ausgangsmodell mit Funken 111.603. Die reduzierte Variante hat 75.292 einschließlich Kopf und Haaren. Flaum kommt von 112.811 auf 76.048 Dreiecke. Bei Faktor 0,46 gingen an den Armreifen und Flügelspitzen sichtbare Details verloren. Die niedrigere Dreieckszahl allein erlaubt keine Aussage zur Bildrate, da die neuen Materialien zusätzliche Berechnungen benötigen.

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

Der folgende Vergleich entstand vor der Entscheidung für das Nahmodell an der Hand. Die vier Spielstufen stehen in den [Notizen zur Fernansicht](../../../docs/vorgehen/fernstufen.md).

### Dreiecke pro Figur im ersten Dialogvergleich

| Figur | Hoch und Mittel bisher | Hoch und Mittel neu | Niedrig bisher | Niedrig neu | Film |
|---|---:|---:|---:|---:|---:|
| Flaum | 39.172 | 39.473 | 11.140 | 11.047 | 76.048 |
| Ruß | 39.097 | 39.935 | 10.757 | 11.907 | 75.292 |

Bei der Sichtprüfung auch auf die Verbindung von Fingern und Handgelenk achten. Handfläche und Schulterkugel haben bei beiden Modellen dieselbe Gittergröße. Die Reduktion unterscheidet sie am Pol der Kugel. Der Test prüft deshalb zusätzlich, ob zwischen Handgelenk und Fingeransatz weiterhin Punkte der Handfläche liegen.

## Versuch mit vier Rocklagen und Figuren in der Welt

Im ersten Entwurf wirkten die glatten Goldkanten und der weite, ruhige Faltenwurf sehr ordentlich. Flaums verspielter Umriss ging dabei verloren. Der nächste Entwurf erhielt vier gegeneinander versetzte, an der Taille zusammengeraffte Lagen. Die großen Falten und die Form der Säume liegen im Netz. Für die feinen Fältchen haben wir die Struktur der ursprünglichen Bemalung mit längs verlaufenden Licht- und Schattenstreifen kombiniert. Jede Lage hat eigene Texturkoordinaten, die Blender beim Vereinfachen erhält. Der Wind bewegt die Säume mit unterschiedlicher Verzögerung und Stärke. Auch das ursprüngliche Kleid hatte drei bewegte Lagen. Beide Fassungen verwenden gesteuerte Verformungen ohne Stoffsimulation.

Die folgenden Aufnahmen entstanden mit den zuvor erzeugten Körperdateien und den beiden Filmdateien. `world.mjs` verwendet dieselbe Vereinfachung für Gesicht und Haare wie bei Mira. Die bereits reduzierten Körper werden wiederverwendet. `advisorRoles.js` setzt die Kopfskalierung der Berater in der Welt auf 1,13, im Dialog bleibt sie bei 1,5. Die beiden vereinfachten Fernmodelle erhalten die Farben von Kopf und Rumpf aus Vorder- und Rückansichten der Mittelstufe. Arme und bei Ruß auch Beine bewegen sich über das Beraterskelett. Die gemalten Gesichtszüge der Fernstufen bleiben fest.

```sh
node scripts/people/russ-film/world.mjs
node scripts/people/russ-film/publish.mjs
node scripts/people/russ-film/body.mjs /tmp/vergleich world
node scripts/people/russ-film/body.mjs /tmp/vergleich cloth
ffmpeg -framerate 20 -i /tmp/vergleich/cloth-%d.jpg \
  -vf 'pad=3840:2160:(ow-iw)/2:(oh-ih)/2:color=0xb8c3a8,format=yuv420p' \
  -c:v libx264 -preset veryfast -crf 18 -movflags +faststart /tmp/vergleich/kleid.mp4
```

- `world.jpg` zeigt die Kamerastufen auf Hoch bei 4, 10, 26 und 50 m. Alle drei Figuren durchlaufen die Spielansicht `createPeople` mit der Spielkamera. 26 m liegt außerhalb der verlängerten Mittelstufe beim Herauszoomen.
- `actions.jpg` zeigt Gehen und Sitzen bei 5 m. Die Simulation liefert die Positionen, das Testskript steuert die Bewegungsfolge.
- `dialogue.jpg` vergleicht dieselben Gesichter in drei Auflösungen. Der Bildausschnitt und der Sprechmaßstab sind fest.
- `kleid.mp4` zeigt bei gleicher Bewegung links das bisherige Spielmodell und rechts die neue Dialogprobe mit 39.473 Dreiecken. Der Hintergrund füllt das 4K-Bild ohne Vergrößerung der gerenderten Pixel.
- Für den Vergleich mit einer früheren Filmfassung haben wir deren Serie 1 in einem eigenen Ordner gesichert und im aktuellen Stand Serie 4 berechnet. Mit `ADVISOR=flaum node scripts/people/russ-film/board.mjs /tmp/neu /tmp/vergleich/kleid.jpg /tmp/alt` entstehen die drei Ansichten nebeneinander.

`publish.mjs` schreibt für jede Figur zwei Köpfe, zwei Körper und eine gemeinsame Datei für die beiden Fernstufen unter `public/folk` sowie eine WebP-Textur unter `public/textures/advisors`. Es nutzt Chromium aus Playwright oder den Pfad aus `CHROMIUM`. Die Kameraaufnahmen laden danach diese Spieldateien. Beide Fernmodelle nutzen das Skelett der Mittelstufe, die beiden näheren Modelle erhalten beim Überblenden dieselbe Pose. Die gemessenen Dreieckszahlen allein sagen wenig über Speicherverbrauch und Bildrate aus.

Für die Wiederholung der Bewegungsprobe haben wir zusätzlich `npx vitest run tests/render/advisorRoles.test.js tests/render/care.test.js tests/sim/scripting/world.test.js` verwendet. Darin prüfen wir auch den Mischfall mit nur einer Figur in der Welt und der anderen auf der Schulter.

### Zwei Gestalten derselben Person

Beim zweiten Kleidentwurf haben die breite Schärpe und der geschlossene Schulterumhang Flaums Taille und Ausschnitt verdeckt. Für den nächsten Vergleich haben wir Ruß’ Rumpfprofil in die gemeinsame Funktion `torso` in `advisorHands.js` verschoben. Die Stoffzugabe bleibt je nach Kleidungsstück unterschiedlich. Bei Flaum laufen die vier Rocklagen unter der schmaleren Schärpe zusammen. Der Umhang ist vorne offen und die beiden Ketten liegen im V des Wickeloberteils. Die Ärmel fallen weiter außen, damit sie beim Gestikulieren den Umriss der Taille freigeben.

Für den Vergleich haben wir vor der Änderung Serie 1 von Flaum aus `e525f25` in einem separaten Verzeichnis gesichert. Für Ruß verwendet Serie 7 dieselbe Armhaltung wie Flaum. Mimik, Beine und Wind bleiben für jede Figur individuell. Die Bildhöhe schließt bei Ruß die Hörner ein. Den Sitz der Kleidung konnten wir zusätzlich in der neutralen Haltung am Modell messen. Der Test in `russFilm.test.js` vergleicht dazu die seitliche Ausdehnung auf Taillenhöhe ohne Schleife und Schlüssel.

```sh
ADVISOR=flaum node scripts/people/russ-film/body.mjs /tmp/neu 4 5
ADVISOR=russ node scripts/people/russ-film/body.mjs /tmp/referenz 7
node scripts/people/russ-film/board.mjs /tmp/neu /tmp/taille.jpg /tmp/alt /tmp/referenz
```

### Wollbommeln an Flaums Schärpe

Die glänzenden Kerne und der helle Rand ließen die drei Bommeln wie Lichtkugeln aussehen. Wir haben die Ohrringe separat gelassen und nur an den drei Schnüren einen matten Kern mit fünf überlappenden Flächen für die Wolle kombiniert. Auf jeder Fläche erzeugt der Shader unterschiedlich lange Büschel mit feineren Fasern. Die Muster bleiben in den lokalen Texturkoordinaten der Flächen und folgen so der Bewegung der Schnur. Für die Beurteilung haben wir die drei Bommeln in Sprechgröße und bei halber Bildhöhe mit der alten Bemalung verglichen.
