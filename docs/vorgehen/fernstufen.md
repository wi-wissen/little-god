# Bewegte Figuren in Spielgröße lesbar halten

Eine aufwendig gebaute Figur ist in der Spielwelt oft nur 80 Bildpunkte hoch. Welche Einzelheiten helfen dann noch, sie wiederzuerkennen? Diesen Ablauf haben wir in [Little God, Aufgabe 3](https://github.com/wi-wissen/little-god/issues/3) zuerst an Oda und danach an drei verschiedenen Körperformen ausprobiert. Er beschreibt einen Versuch. Die ersten Abschnitte halten den Stand im Spiel fest. Weiter unten folgen die Vorversuche mit Oda, Nuri, Hromm und dem Jungen.

## Im Spiel eingesetzte Modelle

Die 60 Nebenfiguren und acht Altersstufen von Mira teilen sich 62 Grundmodelle. Die sechs weiteren Kinder verwenden die Geometrie anderer Kinder mit ihren eigenen Proportionen und Farben. Mira wechselt mit 9, 11, 13, 15, 18, 21, 24 und 27 Jahren ihr Modell. Alle acht Fassungen durchlaufen dieselben Entfernungsstufen.

| Situation | Datei in `public/folk/` | Dreiecke pro Figur |
|---|---|---:|
| Aktiver benannter Sprecher in der Nahstufe und Großaufnahmen im Finale | `human-<name>.bin` | rund 47.000–70.000 |
| Unter 6 m | `human-<name>-1.bin` | 16.728–27.901 |
| 6 bis unter 17 m | `mid/human-<name>.bin` | 7.398–9.938 |
| 17 bis unter 45 m auf Hoch | `far.bin` mit `far-cloth.webp` | 1.000 |
| Ab 45 m auf Hoch | zweite Stufe in `far.bin` | 220 |

Für die Entscheidung zählt der Abstand jeder Person zur Kamera bei 40° vertikalem Blickwinkel. Beim Herauszoomen behält sie ihre Nahstufe bis 7,08 m und ihre Mittelstufe bis 20,06 m, damit kleine Kamerabewegungen keinen ständigen Wechsel auslösen. Rollen in kleinen gespielten Szenen erhalten die Mittelstufe bis 24 m. Die Obergrenzen für sichtbare Figuren können frühere Wechsel auslösen. Auf Hoch blenden die Fernstufen zwischen 40 und 45 m über, auf Mittel zwischen 29 und 34 m. Auf Niedrig folgt auf die Mittelstufe direkt die 220er-Stufe.

Für einen Sprecher bleibt die normale Fassung verfügbar, bis die Filmfassung geladen ist. Beim Sprecherwechsel dürfen zwei Filmfassungen gleichzeitig geladen sein. Nach der Überblendung wird die alte freigegeben. Bei einem Ladefehler bleibt die normale Animation sichtbar. Alle drei Fassungen verwenden dasselbe Skelett.

### Flaum und Ruß am Bildschirm

An der Hand bestimmt die kürzere Bildschirmseite die Modellhöhe. Bei 3.840 × 2.160 und einem Renderpixel pro CSS-Pixel ergeben 20 % zunächst 432 Pixel. Die sprechende Figur rückt um 10 % näher (rund 475 Pixel). Haare, Hörner, Kleid und die Perspektive können die sichtbare Höhe verändern. Auf dem Handy bleiben es bei weniger als 520 Pixeln Kantenlänge 80–110 Pixel vor diesem Zuschlag. Auf der Schulter der Kreatur gilt weiterhin der Maßstab der Spielwelt.

Für die Sichtprüfung dieselbe Sprechpose in beiden Versionen verwenden. Bei Ruß zusätzlich den Mundwinkel, die Mitte des Kinns und den Lidschluss in Ruhe, beim Grinsen und beim Blinzeln prüfen. Eine Korrektur des schiefen Lächelns soll nur den Unterkiefer stabilisieren. Die Form des Lids beim vollständigen Blinzeln bleibt erhalten.

## Eine Serie bauen und prüfen

1. **Gesichter zuerst.** Die Zahnkronen verwenden den vorhandenen Zahnbogen und die Bewegungen der Lippen und des Kiefers. Das Skript `mouths.mjs` rüstet ältere Dateien einmalig nach. Für eine erneute Änderung der Zahnform die Originale über `bake.mjs` neu erzeugen. Bei Soldaten die Lider und den Mundinnenraum aus der Filmfassung erhalten. Die Detaillierung von Waffen und Augen ist unabhängig von den Zähnen. Fünf Grundmodelle überschreiten bei offenem Mund die angestrebten 27.000 Dreiecke um bis zu 901.
2. **Mittelstufe aus der fertigen Nahstufe ableiten.** Geöffnete Lider, Lächeln und Mundformen sind Teil der Prüfung. Die Vereinfachung erhält die bewegten Lidpunkte, Wimpern, Zahnkronen, den Mundinnenraum und die Hände. Die Handvorlage blieb unverändert. `middle.mjs` verdichtet auch die Punktdaten und prüft das Ergebnis nach dem erneuten Einlesen.
3. **Fernfarben zusammenführen.** Haut, Haare, Kleidung und Schilde werden aus der aufgerichteten Figur auf eine gemeinsame Farbkarte übertragen. Die bestehende 1.000er-Geometrie bleibt die Grundlage. Bei Nuri, Hromm, dem Jungen und dem Schmied erzeugt Blender eine angepasste Kopfform. Die 220er-Stufe bleibt gleich. Die 3.000er-Probe und der separate TextureCraft-Schritt gehören zum Vorversuch.
4. **Parallelisieren.** Für jeden Namen zuerst die Nahstufe abschließen. Erst danach die zugehörige Mittelstufe erzeugen. Die Farbkarten aus den fertigen Vollmodellen lassen sich unabhängig davon vorbereiten. Nur ein Prozess schreibt die gemeinsamen Ferndateien. Die [Bauanleitung](../../scripts/people/README.md) beschreibt Werkzeuge und Eingaben.

```sh
node scripts/people/mouths.mjs
node scripts/people/middle.mjs
node scripts/people/middle.mjs --check
bash scripts/people/far-atlas.sh
node scripts/people/upper/check-motion.mjs --game
node_modules/.bin/vitest run tests/render/{mouths,middle,near,far,far-oda,soldier}.test.js
```

**Sichtkontrolle bei gleicher Spielgröße.** Die Aufnahme verwendet die Figurenauswahl des Spiels mit der Spielkamera, festem Licht und identischen Gesichtsausdrücken auf neutralem Grund. Für jede Revision denselben Aufnahmecode verwenden und die Streifen getrennt speichern. Der Vergleich fügt die Ausschnitte unvergrößert zusammen. Bei einer Bildschirmauflösung von 3.840 × 2.160 das Ergebnis im Vollbild ohne Rand ansehen.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/people/upper/game.mjs /tmp/nachher
node scripts/people/upper/compare.mjs /tmp/vorher /tmp/nachher /tmp/vergleich.jpg
CITY=1 node scripts/people/upper/game.mjs /tmp/stadt 20 10 4
```

Die Stadtmessung friert die Testkarte `city` bei Startwert 1 und Schritt 700 ein. Sie zählt den Farbpass der Figuren bei 4K auf Hoch ohne Landschaft, Schatten und Spiegelungen. Der Zoom gilt für den anvisierten Bodenpunkt. Beim Zoom auf 20 m können deshalb Personen vor diesem Punkt schon die Mittelstufe verwenden. Bildzeiten auf dem Zielgerät separat mit der vollständigen Spielszene messen.

### Messergebnis der Serie

Die Vergleichsfassung stammt aus Commit `c29ba96`. Beide Läufe verwendeten dieselben 124 Einwohner, denselben Kamerapunkt (247,209 m und 235,667 m) und dieselbe Zoomfolge. Gezählt wurden die vom Figurenrenderer an WebGL übergebenen Dreiecke.

| Zoom | Vorher | Nachher | Ersparnis | Zeichenaufrufe vorher und nachher |
|---|---:|---:|---:|---:|
| 4 m | 712.560 | 293.247 | 58,8 % | 269 |
| 10 m | 465.669 | 212.625 | 54,3 % | 281 |
| 20 m | 261.138 | 153.027 | 41,4 % | 151 |

Die neue Farbkarte der Fernstufe belegt auf Hoch und Mittel zusätzlich 1,75 MB als WebP und rund 33 MiB im Grafikspeicher inklusive verkleinerter Texturstufen. Auf Niedrig wird sie nicht angefordert. Die Geometriedateien der neuen Mittelstufe benötigen zusammen 5,97 MB. Die bisherige Mittelstufe mit den überarbeiteten Gesichtern benötigt 11,62 MB und wird jetzt im Nahbereich eingesetzt. Die Anwendung lädt die Dateien nach Bedarf.

## Vorversuche

### Mit der Kamera anfangen

1. **Eine häufige Spielsituation festlegen.** Auflösung, Sichtwinkel, Kamerahöhe und Qualitätsstufe mitschreiben. Eine Nahaufnahme als Referenz sichern. Dann für jede typische Entfernung eine Aufnahme mit den tatsächlich sichtbaren Nachbarn machen. Im Spiel zählen auch die Figuren hinter dem Altar.
2. **Größe und Last messen.** Als erste Schätzung gilt bei perspektivischer Kamera `Bildhöhe in Pixeln × Körperhöhe / (2 × Tiefe × tan(vertikaler Bildwinkel / 2))`. Körperhöhe und Tiefe brauchen dieselbe Einheit. Eine 1,70 m große Figur belegt bei 1.080 Pixeln, 40° und 20 m frontal rund 126 Pixel, bei 60 m noch 42. Neigung und Haltung verändern diese Werte. Deshalb im fertigen Bild nachmessen. Für jede Stufe die sichtbaren Personen zählen und mit dem Dreiecksbudget multiplizieren. Überblendungen, Schatten und zusätzliche Zeichenaufrufe getrennt erfassen.
3. **Den Vergleich fair halten.** Für jedes Paar dieselbe Pose, Kamera, Beleuchtung und Simulationszeit einfrieren. Erst die Stufe durch die normale Kamera bestimmen lassen, danach den Ausschnitt ohne Skalierung anzeigen. Eine Vergrößerung hilft bei der Fehlersuche. Die Entscheidung fällt in Spielgröße.
4. **Eine Sache nach der anderen ändern.** Erst die bisherige Fassung sichern. Dann bei gleichem Budget eine neue Form testen, anschließend Farbe und zuletzt Kontaktschatten ergänzen. Für jeden weiteren Sprung prüfen, ob man die Person schneller erkennt oder störende Kanten verschwinden. Varianten ohne sichtbaren Gewinn aussortieren.

### Vom Nahmodell zur Fernstufe

| Wenn das Merkmal … | Vorgehen | Beispiel |
|---|---|---|
| die Außenkontur prägt | Volumen erhalten und lokal mehr Dreiecke zulassen | Zopf, Schildrand, Ärmel |
| sich eigenständig bewegt | Gelenkzuordnung mitnehmen und den Bewegungsbereich prüfen | Hand, Schwert, Rocksaum |
| auf einer Fläche liegt | Farbe vom detaillierten Modell auf ein kleines gemeinsames Texturbild übertragen | Borte, Karomuster, Schildzeichen |
| in einer Vertiefung sitzt | Kontaktschatten vorsichtig einrechnen und unter anderem Licht prüfen | Falten und Gürtel |
| beim Sprechen sichtbar wird | Genau die im Dialog verwendete Nahstufe bearbeiten | Lippen und Zahnkonturen |

**Quelle sichern.** Das vorhandene bewegte Modell in aufrechter Grundhaltung auslesen. Positionen, Normalen, Materialgruppen, Gelenke und Farben beider Gesinnungen mitnehmen. So bleiben die Figuren erkennbar, auch wenn man einzelne Teile zusammenfasst.

**Form reduzieren.** In Blender pro Teil ein Budget setzen. Doppelte Punkte verbinden, Kanten vereinfachen und die Oberflächennormalen vom nächsten Dreieck der Vorlage übernehmen. Überlappende Haarflächen lassen sich durch eine geschlossene Kopfform annähern. Bei Stiefeln die beiden Füße getrennt behandeln. Bei jeder Überschreitung zuerst herausfinden, welches Teil so viele Dreiecke bindet.

**Farbe übertragen.** Im Versuch wird der Körper rundum wie ein Zylinder abgetastet, der Kopf kugelförmig und der Schild von der Seite. Das Bild je Figur hat 192 × 384 Pixel mit je einer Hälfte für Gut und Böse. Es bleibt beim Bewegen an den ursprünglichen Modellkoordinaten befestigt. Ränder übermalen, damit beim Verkleinern keine fremden Farben in die Nähte laufen. Eine Textur kann Muster zeigen. Eine fehlende Außenkante oder eine Lücke zwischen Arm und Hand bleibt sichtbar.

**Schattierung prüfen.** Blender erzeugt für den Versuch eine separate UV-Abwicklung. TextureCraft berechnet über seine lokale MCP-Schnittstelle die Umgebungsverdeckung (AO) am vereinfachten Modell. Pro Punkt übernehmen wir einen Mittelwert und multiplizieren die Helligkeit mit `0,68 + 0,32 × AO`. Das begrenzt die zusätzliche Abdunklung auf 32 Prozent. Bereits gemalte Schatten können sonst zu dunkel werden. Die Kleidermuster stammen aus dem Nahmodell. AO liefert nur einen Teil des Kontrasts.

### Was bei den drei Proben auffiel

| Probe | Beobachtung | Schluss für die nächste Figur |
|---|---|---|
| Junge aus Lindra | Schal, Haare und Stoff unterscheiden sich etwas besser. Der Vorteil der teureren Variante ist in Spielgröße gering. | Bei schlichten Figuren zuerst das vorhandene Budget ausnutzen. |
| Nuri | Die Schürze allein behielt nach der Reduktion 342 statt der vorgesehenen 108 Dreiecke. Auf dem Rock bleiben die Borten gut lesbar. Ein nur aufgemalter Zopf verschwand von der Seite. | Die Stickerei auf das Gewand übertragen. Für die Zöpfe eine gemeinsame, nach unten schmalere Form bauen. Weite Ärmel auch beim Gehen prüfen. |
| Hromm | Das Karomuster und das Zeichen auf dem Schild bleiben gut erkennbar. Von hinten trägt das Mantelmuster viel zur Wiedererkennung bei. | Die Schildfläche separat abbilden. Den Umriss und die Befestigung am Arm erhalten. |

Der Versuch nutzt die Qualitätsstufe Hoch und eine Kamera mit 1.920 × 1.080 Pixeln bei 40°. Die Zahlen gelten für den Farbpass der isolierten Testgruppe. Jedes Bildpaar zeigt dieselben drei Personen. Zum Prüfen der Menge gibt es einen eigenen Lauf.

| Abstand | Bisher | Versuch | Zeichenaufrufe im Versuch |
|---|---:|---:|---:|
| 20 m, drei Personen | 3.000 | 3.000 oder 9.000 Dreiecke | 1 |
| 30 m, drei Personen | 3.000 | 3.000 Dreiecke | 1 |
| 40 m, drei Personen | 3.660 | 3.660 Dreiecke beim Überblenden | 2 |
| 60 m, zwanzig Personen | 4.400 | 4.400 Dreiecke, unveränderte Stufe | 1 |

**Empfehlung für die nächste Runde.** Die texturierte Fassung mit 1.000 Dreiecken zuerst im Spiel testen. Sie zeigt bereits den Großteil der sichtbaren Verbesserungen. Bei 20 m enthält die teurere Probe sowohl 3.000 Dreiecke als auch zusätzliche AO. Aus diesem Paar allein lässt sich der Anteil beider Änderungen nicht bestimmen. Eine eigene Stufe lohnt sich erst bei reproduzierbaren Vorteilen in Bewegung und vertretbarer gemessener Bildzeit.

### Eine Serie aufteilen und freigeben

- Eine kleine Auswahl aus Kind, langem Gewand und Ausrüstung als Vergleichssatz behalten. Je Körperform ein Profil mit Projektionsgrenzen, beweglichen Teilen und Dreiecksbudgets pflegen. Beim nächsten ähnlichen Modell zuerst das Profil kopieren und die Maße prüfen.
- Pro Figur ein Arbeitsverzeichnis. Die gemeinsame Vorlagenablage einmal vorbereiten. Anschließend können mehrere Prozesse die unabhängigen Modelle reduzieren, Texturen erzeugen und prüfen. Bei parallelen Läufen jeweils nur einen Teil der CPU-Kerne vergeben. Das Zusammenführen in gemeinsame Spieldateien und die Vergabe der Plätze im Texturbild erledigt eine einzige Stelle.
- Automatisch prüfen, ob Kennung, Dreieckszahl, gültige Indizes, Gruppen und beide Farbvarianten stimmen. Bei einem Fehler nur die betroffene Figur zurückstellen. Vorher und nachher von vorn, seitlich und hinten in Spielgröße ansehen. Gehen, Tragen, Kämpfen und einen langsamen Zoom durch jede Stufengrenze prüfen. Besonders auf flackernde Nähte, durchscheinende Haut und verrutschende Waffen achten.
- Vor einer Freigabe mit der echten Landschaft, einer dichten Gruppe, Schatten, wechselndem Licht und allen Qualitätsstufen prüfen. Bildzeit, Texturspeicher und Ladevolumen auf Zielgeräten messen. Die Testszene läuft mit Software-Rendering und festem Licht. Sie belegt die Zahl der Dreiecke und Zeichenaufrufe. Der Leistungsnachweis auf Zielgeräten sowie der kontinuierliche Stufenwechsel der neuen Modelle stehen noch aus.

Die [Versuchsanleitung und Skripte](../../scripts/people/trio/README.md) erzeugen die Modelle und den interaktiven Vergleich. Für ein anderes Spiel sind vor allem die Kameraaufnahme, das getrennte Budget je Teil und die Sichtprüfung übertragbar. Dateiformat, Gelenke und Shader sind projektspezifisch.

### Nachtrag zur Nahstufe und zur Ausgabe in Originalgröße

**Für die Entscheidung zuerst ein Bild in der gewählten Spielauflösung liefern.** Je Entfernung eine vollständige Aufnahme vorher und nachher. Für eine gemeinsame Tafel nur ausschneiden und pixelgenau nebeneinandersetzen. Keine Figur an die Größe einer Spalte oder eines Fensters anpassen. Auflösung, Kameraneigung und Zoom festhalten. Bei 100 Prozent Bildansicht entspricht ein Bildpunkt einem Pixel des Spielbilds gleicher Auflösung.

Für 1.920 × 1.080 Pixel verwenden wir die reguläre CameraRig mit dem voreingestellten Winkel, Blick auf den Boden der Testszene, 10 und 20 m Zoom. So flacht der Blick wie im Spiel ab. Die Kamera hat einen festen vertikalen Bildwinkel von 40°. Bei gleicher Höhe zeigt ein breiteres Bild mehr von den Seiten. Die Kamera und die normalen Entfernungsgrenzen bestimmen die dargestellte Stufe. Die Figuren stehen vor einfarbigem Hintergrund bei festem Licht.

Im Test sank die Zahl der Dreiecke bei 10 m für die drei Figuren von 56.661 auf 24.552. Die 56 Zeichenaufrufe und die geladenen Ursprungsdaten blieben gleich. Wir haben die bestehende Mittelstufe mit dem in Three.js mitgelieferten Meshoptimizer vereinfacht und die ursprünglichen Gelenke und Materialien behalten. Bei 20 m zeichnet die Gruppe in beiden Varianten 3.000 Dreiecke mit einem Aufruf. Der neue Versuch verwendet dort die texturierte Fernstufe. Der Versuch ändert das Spiel nicht.

Reproduktion nach dem [Bau der drei Fernmodelle](../../scripts/people/trio/README.md) mit Chromium im Projektstamm.

```sh
CHROMIUM=/usr/bin/chromium node scripts/people/upper/capture.mjs scripts/people/work/upper/native native
```

Der Befehl erzeugt vier vollständige PNGs und Zähler je Entfernung. Für die spätere Leistungsprüfung dieselbe Spielszene über F3 auf dem Zielgerät messen. Auf Hoch sind die Schattenkarte größer und Wasserspiegelungen aktiv. Nur bei automatischer Grafikqualität passt das Spiel die interne Auflösung laufend an. Die Detailstufe der Figuren ist daher nur ein möglicher Faktor.

### Bewegliche Teile vor dem Stufenwechsel prüfen

Für den Jungen, Nuri und Hromm haben wir die Kamera auf 3.840 × 2.160 Pixel eingestellt. Die Werte sind Dreiecke pro Bild für alle drei zusammen in der Standpose. Jede Zeile beschreibt einen eigenen Kamerastand. Beim Sprechen und bei anderer Ausrüstung können zusätzliche Teile sichtbar sein.

| Zoom und Variante | Heute | Versuch | Ersparnis |
|---|---:|---:|---:|
| 2 und 4 m, bestehende Mittelstufe | 177.006 | 56.661 | 68 % |
| 2 m, zusätzlich feinere Hände bei allen dreien | 177.006 | 58.900 | 67 % |
| 2 m, feinere Hände und Hromms volle Gesichtsteile | 177.006 | 75.920 | 57 % |
| 6 und 10 m, vereinfachte Mittelstufe | 56.661 | 24.552 | 57 % |

1. **Gelenke vergleichen.** Vor dem Übernehmen von Teilen müssen Namen, Gelenkpositionen und Reihenfolge der Gesichtsausdrücke zusammenpassen. Für die Hände lohnt sich ein Versuch mit dem ursprünglichen Paar pro Figur. Das kostet hier zusammen 2.239 Dreiecke. Für einen neuen Handentwurf zuerst die gemeinsame Vorlage mit [fingers.mjs](../../scripts/people/fingers.mjs) in mehreren Griffhaltungen vereinfachen.
2. **Bewegte Geometrie messen.** Das Prüfskript vergleicht die vom jeweiligen Modell verwendeten Punkte beim Öffnen und Schließen relativ zum Handgelenk. Bei jedem der zehn Finger muss sich mindestens ein Punkt um mehr als 5 mm bewegen. Zusätzlich vier Gesichtsausdrücke sowie je 24 Posen beim Winken, Sprechen, Gehen, Tragen und Kämpfen prüfen. Die Stichproben an Kleidung, Haaren und Ausrüstung belegen Bewegung. Sie schließen sich durchdringende Flächen oder einen schlechten Griff nicht aus.
3. **Zwei Grenzfälle im Bild kontrollieren.** Einmal den Mund weit öffnen und einmal die Lider ganz schließen. Bei Hromm bewegt sich das vereinfachte Lid, lässt aber einen Teil des Auges frei. Auch Zähne und Mundinnenraum fehlen. Im Versuch übernehmen wir für ihn Gesicht, Wimpern, Mundinnenraum und Zähne. Die vorhandene Spiellogik schaltet mit den Zähnen auch auf detailliertere Augen und Waffen um. Insgesamt kommen so 17.020 Dreiecke zu den feineren Händen hinzu. Bei weiteren Figuren jeweils den tatsächlichen Mehrbedarf messen.
4. **Im Spiel nachprüfen.** Vor dem Serieneinsatz die drei Modelle mit langsamem Zoom, Schatten und mehreren Figuren in der Landschaft testen. Den Wechsel nahe 6 und 17 m in beiden Richtungen prüfen. Die Bildzeit in 4K auf der Zielhardware messen, bevor das restliche Budget für weitere Details verplant wird.

Der folgende Versuch benötigt Chromium, FFmpeg mit libx264 und drawtext sowie DejaVu Sans. Alle neuen Modelldateien bleiben unter `scripts/people/work/upper`. Nur die Testseite bekommt die gemischten Modelle. Die Zahlen des isolierten Modelltests können durch andere sichtbare Teile von den Spielwerten oben abweichen.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/people/upper/check-motion.mjs
for mode in detail step hybrid
do
  node scripts/people/upper/capture.mjs "scripts/people/work/upper/$mode" "$mode"
done
bash scripts/people/upper/movie.sh
```

Die beiden kurzen MP4-Dateien zeigen unskalierte Ausschnitte der Spielkamera. Die erste vergleicht die bisherige und die leichtere Stufe bei 2 und 6 m. Die zweite zeigt bei 2 m links die leichtere Stufe und rechts die Korrektur an Händen und Gesicht. Unten bleibt der Moment des Blinzelns zum Vergleich stehen. Die Clips auf einem 4K-Bildschirm im Vollbild abspielen. Vor dem Teilen Dateigröße und vollständige Wiedergabe prüfen.

## Ein Versuch mit Flaum und Ruß als Missionsfiguren

Für die Berater haben wir dieselbe Figur in drei Situationen verglichen. In einer Filmaufnahme war sie auf einem 4K-Bild 1.080 Pixel hoch, im normalen Gespräch galt die Kameraskala an der Hand. Für die dritte Aufnahme stellten wir beide neben die 18-jährige Mira in die Spielwelt. Die Spielkamera und Miras reguläre Entfernungsstufen blieben aktiv. Für die Berater haben wir im Versuchsaufbau die Kopfvergrößerung von 1,5 auf 1,13 zurückgenommen. So ließ sich prüfen, ob sie neben den Menschen der Welt noch zu erkennen sind. Für die letzte Aufnahme haben wir die Platzhalter durch zwei benannte Figuren aus der Simulation ersetzt.

| Einsatz im Versuch auf Hoch | Flaum | Ruß |
|---|---:|---:|
| Film bei halber Bildhöhe | 76.048 | 75.292 |
| Zusätzliche Dialogfassung zum Vergleich | 39.473 | 39.935 |
| Nahstufe unter 6 m, auch in Sprechgröße geprüft | 24.863 | 25.236 |
| Mittelstufe von 6 bis unter 17 m | 8.923 | 9.785 |
| Fernstufe von 17 bis unter 45 m | 768 | 908 |
| Ab 45 m | 156 | 220 |

Gezählt wurden die tatsächlich gezeichneten Dreiecke pro Figur. Bei der üblichen Sprechgröße sahen wir zwischen der zusätzlichen Dialogfassung und der Nahstufe kaum Unterschiede. Beide verwenden dasselbe Kostüm. Der Unterschied liegt vor allem in der Dichte der Netze für Gesicht und Haare. Die gesonderte Dialogfassung bot für diesen Bildausschnitt wenig zusätzlichen Nutzen.

Bei Flaum hatten wir zuerst die Gewandkanten begradigt. Damit verschwand ein Teil ihres Charakters. Für den zweiten Versuch haben wir vier unterschiedlich lange Stofflagen mit weichen, unregelmäßigen Kanten aufgebaut. Die weiten Falten waren modelliert, für die kleinen haben wir die ursprüngliche Kleidtextur und zusätzliche Schattierung genutzt. Erst in einer Bewegung mit Drehung und wechselnden Handstellungen ließ sich erkennen, wie sich die Lagen gegeneinander verschieben. Auch die frühere Fassung bewegte schon mehrere Stofflagen.

Flaum und Ruß sind zwei Gestalten derselben Person. Nachdem die Schärpe Flaums Taille verdeckt hatte, haben wir für beide die Rumpfform von Ruß verwendet und die Kleidung bei gleicher Armhaltung verglichen. Die drei Bommeln an der Schärpe bekamen danach einen matten Kern und unterschiedlich lange Fasern. Die Werte in der Tabelle schließen diese Änderung ein.

Die [Werkstattnotizen mit den Skripten für diese Aufnahmen](../../scripts/people/russ-film/README.md) halten die Varianten und die offenen Punkte fest. Die Zahlen beschreiben diesen Vergleich. Andere Figuren können schon wegen ihrer Haare oder Ausrüstung andere Stufen brauchen.

## Flaum und Ruß in einer Mission

Im `@build` einer `world.py` haben wir nach der Gründung von `home` dieselbe Funktion wie für Mira benutzt.

```python
    person("flaum", "home", (250, 260))
    person("russ", None, (248, 260))
```

Flaum gehört so zum Ort, Ruß ist Gast. Beide Namen funktionieren auch einzeln. Eine in der Mission angelegte Figur spricht dort, wo sie steht. Sie erscheint dann auch außerhalb des Bildes kein zweites Mal bei der Hand oder auf der Schulter der Kreatur. Das Skript kann die Kamera zum Sprecher führen. Ohne diese Einträge bleibt der gewohnte Beraterauftritt erhalten.

Für die Hand und die Schulter haben wir auf Hoch und Mittel die Nahstufe gewählt, auf Niedrig die Mittelstufe. In der Welt gelten die Entfernungen der Tabelle beim Heranzoomen auf Hoch. Beim Herauszoomen behalten die Figuren die ersten beiden Stufen 18 % länger, damit sie an der Grenze ruhig bleiben. Sprechende Figuren behalten die Mimik der Mittelstufe bis 24 m, beim Herauszoomen entsprechend länger. Auf Mittel beginnt die kleinste Stufe bei 34 m, auf Niedrig folgt sie direkt auf die Mittelstufe. Der Wechsel dauert 0,3 Sekunden. In der Ferne bleiben die Gesichter gemalt.

Für die Gehprobe haben wir die Schritte an den zurückgelegten Weg gekoppelt. Eine Schrittlänge entspricht hier 54 cm. Beim Sitzen auf dem Boden müssen sich die Knie nach oben richten. In der Seitenansicht sahen wir, dass der Stoff sonst durch die Beine ging. Die Säume breiten sich nun am Boden aus. Auf der Schulter hängt Flaums Kleid weiterhin über die Knie. Die beiden Posen sind gesteuerte Verformungen. Für spezielle Arbeiten und Kämpfe gibt es bei diesen beiden Rollen keine eigenen Werkzeug- oder Waffenanimationen.
