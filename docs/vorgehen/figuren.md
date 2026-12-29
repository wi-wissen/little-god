# Figuren: vom Bild zum bewegten Modell

Aus wenigen Zeichnungen werden Menschen und Tiere fürs Spiel, gut und böse auf demselben Netz. Alles rechnet im Repo mit Node, Python (numpy, Pillow) und Chromium: kein Bildmodell, kein 3D-Dienst.
Ausführlich, Schritt für Schritt: `scripts/people/README.md` (Menschen) und `scripts/creatures/README.md` (Tiere). Hier steht, was man vorher wissen muss.

Für kleine Figuren in der Spielwelt gibt es einen eigenen [Leitfaden zu Fernstufen und Texturen](fernstufen.md).

## Der Weg
1. **Vorlagen prüfen,** bevor gebaut wird: vorn, Seite, hinten, Kopf groß, gut und böse, dieselbe Haltung, nichts abgeschnitten. Was fehlt, jetzt zeichnen lassen. Raten kostet mehr als ein Bild.
2. **Messen.** `grid.py` legt ein Raster über die Zeichnung. Alle Maße einer Figur stehen in **einer** Datei: `scripts/people/<name>.mjs` oder `scripts/creatures/species/<art>.mjs`.
3. **Form.** Mensch: Grundkörper unter CC0-Lizenz wird auf die gemessenen Linien gezogen. Tier: Kugeln an den Gelenken werden zu einem Netz und an die gezeichneten Umrisse gezogen.
   **Erst weiter, wenn Zeichnung und Modell übereinandergelegt eine Figur ergeben** (Tiere: im Mittel unter 5 Pixel daneben). Alles Spätere wird durch diese Form hindurch gemalt.
4. **Farbe aus der Zeichnung,** nicht erfunden: Jeder Punkt der Textur nimmt die Ansicht, die ihn am geradesten sieht. Verwischte Stellen bekommen ein sauberes Stück desselben Stoffs aus derselben Zeichnung.
5. **Haar und Fell:** zuerst ein Volumen, das den Umriss trägt, darauf geschwungene Strähnen mit den gezeichneten Strichen. Kurzes Fell in dünnen Lagen.
6. **Bewegung:** ein Skelett für alle Menschen, eins für alle Tiere. Augen hinter echten Lidern, Mund mit Zähnen und Zunge, Gesichtszüge an den Punkten, an denen auch die Zeichnung faltet.
7. **Böse Seite** auf demselben Netz: Menschen durch zweite Kleidung, Tiere durch Farbe, Haltung und wenige Zusätze wie Hörner, Tropfen, Risse. Der Übergang ist stufenlos.
8. **Ansehen,** vergrößert neben der Vorlage: vorn, schräg, seitlich, hinten, gut und böse, jede Bewegung, jede Entfernung. Dann noch einmal **im laufenden Spiel**, dort sind Licht, Gras und Nachbarn anders.
9. **Tests** für Dreiecke, Dateigröße, Gelenke und Hände. Reicht die Grenze nicht, wird die Figur dünner, nie der Test weiter.

## Fertig ist eine Figur, wenn
- man sie ohne Beschriftung der Zeichnung zuordnet, auch von hinten und als kleines Bild;
- gut und böse schon aus Spielentfernung zu unterscheiden sind und trotzdem dieselbe Person zeigen;
- kein Stoff reißt und keine Haut durchscheint, wenn sie sich bückt, trägt, sitzt und trinkt;
- Schwächen, die bleiben, aufgeschrieben sind.

## Kennzahlen aus Little God
| | nah | mittel | fern | Dateien |
|---|---|---|---|---|
| Mensch | Grenze je Person, 47 000 bis 72 000 Dreiecke | bei den letzten drei 21 000 bis 26 000 | eigene Figuren der Menge | rund 0,55 MB Form je Person, beide Stufen zusammen, dazu Bilder |
| Tier | höchstens 90 000 | 45 000 | 15 000 | rund 2,3 MB je Art, höchstens 8 |

Rechenzeit: Mensch rund 2 Minuten, Tier rund 70 Sekunden für alle Schritte, nach kleinen Änderungen 12 bis 20 Sekunden. Das ist die Zeit der Programme, nicht die Arbeit an den Maßen.
Tempo ist nur ohne Grafikkarte verglichen: Der neue Wolf braucht dort weniger als die Hälfte der Zeit des alten Modells. Auf echten Geräten ist es noch zu messen.

## Regeln, die Umwege sparen
- **Ein Muster ganz fertig machen,** dann erst die übrigen. Der Löwe gab Werkzeug und Maßstab vor, die anderen vier entstanden danach gleichzeitig.
- **Eine Art, eine eigene Datei.** Neues im gemeinsamen Werkzeug ist immer ein Schalter, der aus ist. Beweis: die anderen Arten neu rechnen, die Dateien müssen Byte für Byte gleich bleiben.
- **Merkmale schlagen Einzelheiten.** Zuerst Umriss, Augen, Brauen und Mund, danach Fell und Falten. Stimmt der Umriss nicht, hilft keine Textur.
- **Lächeln nachmessen.** Ein paar Pixel tiefere Mundwinkel machen aus Wärme Strenge. Bei Bösen genauso: gerissen und stolz, nie traurig.
- **Graue Formbilder ohne Farbe** zeigen Fehler der Form, die die Malerei verdeckt.
- **Kleider bewegen, bevor man sie abnimmt.** Risse zeigen sich erst beim Bücken und wenn Hände den Stoff greifen.
- **Abnehmen darf nicht, wer gebaut hat.** Ein Agent baut und nennt Schwächen, ein anderer vergleicht mit der Vorlage und gibt höchstens fünf Punkte zurück, der wichtigste zuerst.
- **Böse Farben im Spiel abstimmen,** neben den Nachbarn. Im Studio sah die Haut richtig aus, im bösen Licht des Dorfs war sie orange.
- **Eine Tabelle, wer wer ist** (`src/render/near/speakers.js`). Dorf, Gesprächsbild und Personenkarte lesen dieselbe Zeile, sonst sieht derselbe Mensch dreimal verschieden aus.
- **Vor dem Bauen nach neuen Vorlagen sehen.** Sonst baut man nach einem alten Bild.
- **Zwischenstände committen.** Verloren geht nur Ungesichertes.

## Gesprächsbilder aus den Modellen
`node scripts/people/portraits.mjs [ids|all] [calm,happy,worried|all]`, über `browser.sh`: Kopf und Schultern im Licht eines kleinen Studios (`portrait-scene.js`), 512 × 512, rund 30 KB. 33 Köpfe in drei Stimmungen sind 3,1 MB.
Auch bei 34 Pixeln ansehen, so klein zeigt sie die Bedienung.

## Unverändert mitnehmen
`scripts/people/` ohne die Dateien der einzelnen Personen, `scripts/creatures/` ohne `species/`, dazu `src/render/models/folk/scene/`, `src/render/models/creature/hero/` und `src/render/near/` (wer aus der Nähe fein wird, Gesten,
kleine Szenen). `heavy.sh` und `browser.sh` reihen schwere Läufe ein, damit mehrere Agenten eine Maschine teilen.
