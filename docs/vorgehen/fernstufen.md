# Bewegte Figuren in Spielgröße lesbar halten

Eine aufwendig gebaute Figur ist in der Spielwelt oft nur 80 Bildpunkte hoch. Welche Einzelheiten helfen dann noch, sie wiederzuerkennen? Diesen Ablauf haben wir in [Little God, Aufgabe 3](https://github.com/wi-wissen/little-god/issues/3) zuerst an Oda und danach an drei verschiedenen Körperformen ausprobiert. Er beschreibt einen Versuch. Die neuen Modelle werden bisher nur in der Testszene geladen.

## Mit der Kamera anfangen

1. **Eine häufige Spielsituation festlegen.** Auflösung, Sichtwinkel, Kamerahöhe und Qualitätsstufe mitschreiben. Eine Nahaufnahme als Referenz sichern. Dann für jede typische Entfernung eine Aufnahme mit den tatsächlich sichtbaren Nachbarn machen. Im Spiel zählen auch die Figuren hinter dem Altar.
2. **Größe und Last messen.** Als erste Schätzung gilt bei perspektivischer Kamera `Bildhöhe in Pixeln × Körperhöhe / (2 × Tiefe × tan(vertikaler Bildwinkel / 2))`. Körperhöhe und Tiefe brauchen dieselbe Einheit. Eine 1,70 m große Figur belegt bei 1.080 Pixeln, 40° und 20 m frontal rund 126 Pixel, bei 60 m noch 42. Neigung und Haltung verändern diese Werte. Deshalb im fertigen Bild nachmessen. Für jede Stufe die sichtbaren Personen zählen und mit dem Dreiecksbudget multiplizieren. Überblendungen, Schatten und zusätzliche Zeichenaufrufe getrennt erfassen.
3. **Den Vergleich fair halten.** Für jedes Paar dieselbe Pose, Kamera, Beleuchtung und Simulationszeit einfrieren. Erst die Stufe durch die normale Kamera bestimmen lassen, danach den Ausschnitt ohne Skalierung anzeigen. Eine Vergrößerung hilft bei der Fehlersuche. Die Entscheidung fällt in Spielgröße.
4. **Eine Sache nach der anderen ändern.** Erst die bisherige Fassung sichern. Dann bei gleichem Budget eine neue Form testen, anschließend Farbe und zuletzt Kontaktschatten ergänzen. Für jeden weiteren Sprung prüfen, ob man die Person schneller erkennt oder störende Kanten verschwinden. Varianten ohne sichtbaren Gewinn aussortieren.

## Vom Nahmodell zur Fernstufe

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

## Was bei den drei Proben auffiel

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

## Eine Serie aufteilen und freigeben

- Eine kleine Auswahl aus Kind, langem Gewand und Ausrüstung als Vergleichssatz behalten. Je Körperform ein Profil mit Projektionsgrenzen, beweglichen Teilen und Dreiecksbudgets pflegen. Beim nächsten ähnlichen Modell zuerst das Profil kopieren und die Maße prüfen.
- Pro Figur ein Arbeitsverzeichnis. Die gemeinsame Vorlagenablage einmal vorbereiten. Anschließend können mehrere Prozesse die unabhängigen Modelle reduzieren, Texturen erzeugen und prüfen. Bei parallelen Läufen jeweils nur einen Teil der CPU-Kerne vergeben. Das Zusammenführen in gemeinsame Spieldateien und die Vergabe der Plätze im Texturbild erledigt eine einzige Stelle.
- Automatisch prüfen, ob Kennung, Dreieckszahl, gültige Indizes, Gruppen und beide Farbvarianten stimmen. Bei einem Fehler nur die betroffene Figur zurückstellen. Vorher und nachher von vorn, seitlich und hinten in Spielgröße ansehen. Gehen, Tragen, Kämpfen und einen langsamen Zoom durch jede Stufengrenze prüfen. Besonders auf flackernde Nähte, durchscheinende Haut und verrutschende Waffen achten.
- Vor einer Freigabe mit der echten Landschaft, einer dichten Gruppe, Schatten, wechselndem Licht und allen Qualitätsstufen prüfen. Bildzeit, Texturspeicher und Ladevolumen auf Zielgeräten messen. Die Testszene läuft mit Software-Rendering und festem Licht. Sie belegt die Zahl der Dreiecke und Zeichenaufrufe. Der Leistungsnachweis auf Zielgeräten sowie der kontinuierliche Stufenwechsel der neuen Modelle stehen noch aus.

Die [Versuchsanleitung und Skripte](../../scripts/people/trio/README.md) erzeugen die Modelle und den interaktiven Vergleich. Für ein anderes Spiel sind vor allem die Kameraaufnahme, das getrennte Budget je Teil und die Sichtprüfung übertragbar. Dateiformat, Gelenke und Shader sind projektspezifisch.

## Nachtrag zur Nahstufe und zur Ausgabe in Originalgröße

**Für die Entscheidung zuerst PNGs in der gewählten Spielauflösung liefern.** Je Entfernung eine vollständige Aufnahme vorher und nachher. Für eine gemeinsame Tafel nur ausschneiden und pixelgenau nebeneinandersetzen. Keine Figur an die Größe einer Spalte oder eines Fensters anpassen. Auflösung, Kameraneigung und Zoom festhalten. Bei 100 Prozent Bildansicht entspricht ein Bildpunkt einem Pixel des Spielbilds gleicher Auflösung.

Für 1.920 × 1.080 Pixel verwenden wir die reguläre CameraRig mit dem voreingestellten Winkel, Blick auf den Boden der Testszene, 10 und 20 m Zoom. So flacht der Blick wie im Spiel ab. Die Kamera hat einen festen vertikalen Bildwinkel von 40°. Bei gleicher Höhe zeigt ein breiteres Bild mehr von den Seiten. Die Kamera und die normalen Entfernungsgrenzen bestimmen die dargestellte Stufe. Die Figuren stehen vor einfarbigem Hintergrund bei festem Licht.

Im Test sank die Zahl der Dreiecke bei 10 m für die drei Figuren von 56.661 auf 24.552. Die 56 Zeichenaufrufe und die geladenen Ursprungsdaten blieben gleich. Wir haben die bestehende Mittelstufe mit dem in Three.js mitgelieferten Meshoptimizer vereinfacht und die ursprünglichen Gelenke und Materialien behalten. Bei 20 m zeichnet die Gruppe in beiden Varianten 3.000 Dreiecke mit einem Aufruf. Der neue Versuch verwendet dort die texturierte Fernstufe. Der Versuch ändert das Spiel nicht.

Reproduktion nach dem [Bau der drei Fernmodelle](../../scripts/people/trio/README.md) mit Chromium im Projektstamm.

```sh
CHROMIUM=/usr/bin/chromium node scripts/people/upper/capture.mjs scripts/people/work/upper/native native
```

Der Befehl erzeugt vier vollständige PNGs und Zähler je Entfernung. Für die spätere Leistungsprüfung dieselbe Spielszene über F3 auf dem Zielgerät messen. Auf Hoch sind die Schattenkarte größer und Wasserspiegelungen aktiv. Nur bei automatischer Grafikqualität passt das Spiel die interne Auflösung laufend an. Die Detailstufe der Figuren ist daher nur ein möglicher Faktor.
