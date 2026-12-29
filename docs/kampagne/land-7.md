# Land 7: Schwarzer Strand (`black`)

> **Heimkehr 2.0 (28.12.2026) geht allem hier unten vor.** Maßgeblich sind [Drehbuch](heimkehr/v2/drehbuch.md) und `src/sim/lands/black/mission.py`.
> - **q1:** der fünfte Schacht zählt nur, solange Glutwacht Tezca gehört und sein Tor steht. +5 / −12.
> - **q2:** beide Ausgänge neutral. Zur Wache: 3 Minuten Waffenruhe, schon angekündigte Angriffe rücken so weit nach hinten. Behalten: nur die eigenen Leute erholen sich.
> - **q3, q4:** nur noch gut (+5). Schale und Topf lassen sich nicht mehr greifen. Pok bekommt Brot aus dem eigenen Lager, zweimal 300, jede Hälfte zählt.
> - **q5 Der letzte Platz** (neu, nur böse, −15): Boot am Anleger von Kalte Esse (`Pboat`), da ab Minute 15, Auftrag ab 17, legt nach 6 Minuten ab. Truhe auf die Bank: das Paar bleibt am Kai, der Karren bringt 3.000 Erz (`delivered`).
> - **Rufe:** `e3` nur nach 20 Minuten mit beiden Städten offen, `early` bei einem frühen Stadtgewinn, sonst keiner.
> - **Abschied:** Zur Stimme vom Berg bricht die Landzunge (`Pcape`) in die Fahrrinne (`render/views/story.js`).

*Mira ist 24. Der Boden ist warm, der Empfang nicht.* Zieldauer 80 min. Gegner: Tezca, der sich nicht blicken lässt.

## Karte

Schwarze Insel, Radius 235, in der Mitte der Vulkan (265, 215) r 95, 48 m hoch, der Krater glüht. Flache Lavastrände im Süden und Westen, Klippen im Osten. Wald nur am Rand: Kiefern (70, 330) r 36, 55; (70, 240) r 30, 40; kahle Stämme (halbes Holz) (300, 440) r 34, 30.
Erz überall: 50 Felsen, vor allem (180, 300), (340, 300), (200, 120). Zwischen dir und dem Feind liegt offenes Aschefeld.
Feste Lavabahnen: Ost (300, 250) – (345, 330), Nord (300, 170) – (370, 140), West (215, 225) – (190, 235); keine erreicht deinen Bauplatz.

| Ort | x, z | was |
|---|---|---|
| `town` | 120, 400 | 46 Menschen, Wall schon begonnen |
| `slag` Schlacke | 330, 370 | Tezca, 50 Menschen, Schwelle **30 000**, 212 m |
| `ember` Glutwacht | 390, 170 | Tezca, 70 Menschen, **45 000**, 355 m (46 125), befestigt |
| `cold` Kalte Esse | 130, 180 | Dorf, das nicht mehr kämpfen will, 20 Menschen, **20 000**, 220 m |
| `Pcamp` | 262, 385 | Feldlager mit Feldküche |
| `Pvent1–5` | 200, 260 · 210, 180 · 255, 312 · 300, 290 · 335, 215 | Dampflöcher |
| `Pbox` | 225, 350 | Kissenkiste im Niemandsland |
| `Pgarden` | 160, 210 | Sefas Tomatenbeet (Feld) |

**Start:** 46 Menschen, Zentrum, Altar, Gehege, Tempel, Waffenhaus, 5 Villen, 3 Felder, 60 m Mauer mit Tor, ein Zug von 15 Bogenschützen. Nahrung 8000, Holz 12 000, Erz 6000. Erzvorrat **30 000**.

**Neu:** Vulkan, Asche und Lava (R9), Dauerangriff, Wildwuchs (Tribut 150 000), Vulkanbau im Laden.

## Tezca: listig, abwesend

Er spricht freundlich und immer durch andere: Boten, General Kolm, einmal durch eine Speisekarte. Er lügt nicht, er lässt weg. Sein Wolf Später kommt meistens früher.

| Zeit | Verhalten |
|---|---|
| 3m, dann alle 4m bis 20m | Angriffswellen aus Pcamp: 15, 20, 20, 25, 30, ab der dritten mit Katapult. Die Leute kommen von weit her: Schlacke verliert niemanden, wer überlebt, geht dorthin zurück. Nie mehr als 33 % der Einwohner deiner Stadt (mindestens 8), unter 15 ohne Katapult. Gleichzeitig bebt der Berg (Hinweis) |
| 20m | „Genug für heute“: Wellen nur noch alle 9m, 12 bis 24 Leute (gleiche Grenze) |
| 28m | Finte: Vorwarnung im Norden, Angriff im Osten; Ixa oder Ruß verrät es |
| bei jedem Angriff | 40 % Aussicht auf einen Lavastrom auf einer festen Bahn, 90s, mit Wasser kühlbar |
| ab 40m | Später streift allein um deine Herden, flieht vor deiner Kreatur |

## Ziel (Gold) `l7.goal`

Zwei Teile. `l7.hold`: 20m halten, eigenes Zentrum steht (`bronze(20000)`). Danach `gone(slag) und gone(ember)`. Belohnung 200 000.
Wer schon in den ersten 20m eine Stadt gewinnt, hat das Halten sofort erfüllt.

- **Gut, etwa 80 min:** Schild und Mauer, Verwundete heilen. Die Sirene (falls gewählt oder gekauft) wandelt Angreifer um; ohne sie tun es Kalte Esse als frühes Dorf und das Regenwunder gegen die Asche. Ab 32m leeren sich Schlacke und Glutwacht gleichzeitig: Eindruck 30 000 plus Gunst.
- **Böse, etwa 80 min:** Die Wellen sind Übung: Züge steigen auf Stufe 4 bis 5. Ab 20m Gegenschlag, Schlacke bis 40m, dann 180 Leute, drei Katapulte und Wildwuchs gegen Glutwacht. Erdbeben oder Vulkanbau verkürzt die Belagerung um etwa 10 min.

## Nebenaufträge

*Texte und Szenen: [heimkehr/land-7.md](heimkehr/land-7.md). Die Aufträge heißen dort „Die vier offenen Schächte“, „Die Nachtschicht“, „Saatgut“ und „Poks Feldküche“. Regeln, Zahlen und Zeiten hier gelten weiter. Neu: Pfropfen und Kiste stehen nur zur Wahl, solange Tezca Glutwacht hält; Ixa meldet sich nur, wenn alle vier ersten Wellen ein Beben hatten; bei der Herde stehen ab Minute 36 zwei verirrte Schafe, die der Wolf zurücktreibt; Kolms Botschaft kommt mit dem Fall von Schlacke, notfalls vor dem Abschied.*

**q1 Fünf Pfropfen.** Wächterin Ixa zählt Beben und schläft in Schichten von neun Minuten. Vier Löcher zischen, das fünfte bei Glutwacht ist seit Jahren zugestopft. Gut: auch auf die vier je einen Felsen, dann ist Ruhe. Böse: den alten Pfropfen bei Glutwacht herausziehen. Dampf sucht sich seinen Weg, du hast ihm nur einen empfohlen.

**q2 Vierhundert Kissen.** General Kolm wollte Pfeile bestellen und hat das falsche Kästchen angekreuzt. Gut: die Kiste nach Glutwacht bringen; drei Minuten schläft die ganze Festung. Böse: behalten. Deine Leute ruhen, seine zählen Sterne.

**q3 Die einzige Tomate.** In der Asche wächst alles besser, sagt Gärtnerin Sefa, und bisher ist es genau eine Tomate. Gut: gießen, und es werden viele. Böse: die Ernte zum Altar. Eine ganze Prozession trägt eine Tomate. Es ist überraschend feierlich.

**q4 Das Geheimnis der Feldküche.** Warum greifen sie so oft an? Weil Pok kocht, und wer angreift, muss nicht aufessen. Gut: ordentliches Essen ins Lager schütten. Böse: den Topf entführen. Danach haben sie Hunger und niemanden, den sie loben können.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l7.q1` | 8m | – | Ixa steht bei `Pvent1`, zählt laut; auf `Pvent5` liegt von Beginn an ein Felsen |
| `l7.q1.g` | | an allen fünf `near(rock,PventN,5) ≥ 1` | `silver(50000)`, `align(+1)`, 15m keine Lava, `favour(ember,15)`, `favour(cold,15)` |
| `l7.q1.b` | | `near(rock,Pvent5,5) = 0 for 10s` | `silver(50000)`, `align(-1)`, Lava auf der Nordbahn, `fear(ember,30)`, Mauer von Glutwacht −30 % Leben |
| `l7.q2` | 14m, nach einer Welle | – | `spawn(relic:pillows,Pbox)` |
| `l7.q2.g` | | `near(relic:pillows,ember,50) = 1` | `silver(50000)`, `align(+1)`, `truce(tezca,3m)`, `favour(ember,20)` |
| `l7.q2.b` | | `near(relic:pillows,town,22) = 1` | `silver(50000)`, `align(-1)`, eigene Truppen +20 % Leben für 10m, `fear(ember,15)` |
| `l7.q3` | 22m oder erste Gruppe aus Kalter Esse, Kalte Esse bewohnt | – | Sefa steht am Beet |
| `l7.q3.g` | | `ev(miracle{type:water}) @Pgarden,15 ≥ 1` oder `ev(watered) @Pgarden,15 ≥ 1` | `silver(50000)`, `align(+1)`, `favour(cold,30)`, Felder in diesem Land +25 % |
| `l7.q3.b` | | Nahrung von `Pgarden`, `near(food,altar,10) ≥ 60` | `silver(50000)`, `align(-1)`, `fear(cold,30)`, 5000 Mana |
| `l7.q4` | 30m | – | Rauch über `Pcamp`, grünlich; Topf wird greifbar |
| `l7.q4.g` | | `near(food,Pcamp,12) ≥ 600` | `silver(50000)`, `align(+1)`, `delay(tezca,9m)`, `favour(slag,30)` |
| `l7.q4.b` | | `near(relic:pot,altar,14) = 1` | `silver(50000)`, `align(-1)`, die nächsten zwei Wellen −40 % Leute, `fear(slag,30)` |

## Ereignisse

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l7.e1` | 2m | – | Vorwarnung, erste Welle; Ixas Zahl erscheint klein am Rand |
| `l7.e2` | erste Lava | – | Zeile, Blick zum Krater, Wasser blinkt in der Leiste |
| `l7.e3` | `l7.hold` | – | Zeile, Tor wird geschmückt oder beflaggt |
| `l7.e4` | 28m | – | Finte, siehe oben |
| `l7.e5` | nach vier Wellen | – | Ixa: Der Berg bebt nur, wenn er angreift (Hinweis) |
| `l7.e6` | `gone(slag)` | – | Tezca spricht zum ersten Mal selbst |
| `l7.e7` | Ascheregen 2m am Stück | – | Zeile, einmal |

## Versteckt

- **Früher:** Trifft der Wolf Später vor der angekündigten Zeit ein → `l7.joke1`.
- **Kraterkino:** Die Kreatur sitzt nachts 30s am Kraterrand (`near(creature,(265,215),30) for 30s`) → `l7.joke2`, sie wärmt sich die Pfoten; danach haben auch die Leute Decken dabei.
- **Kleinigkeit `k1`, Soldat mit Katze** (Südstrand, 212, 477): den Fisch zur Katze legen → `l7.k1.g`. Die Katze auf das Zelt setzen → `l7.k1.b`. Je 2500 Tribut, Gesinnung ±1.
- **Kleinigkeit `k2`, Teekessel** (Weststrand, 54, 304): zwei Sekunden über die Lava halten → `l7.k2.g`. Hineinfallen lassen → `l7.k2.b`. Je 2500 Tribut, Gesinnung ±1.

## Auftakt und Ausklang

**Auftakt** (`l7.in1` bis `in5`): Schwarzer Sand, der Tisch wird aufgestellt und wackelt, weil der Boden wackelt. **Ausklang** gut: Ascheleute und Lindrer fegen gemeinsam, es wird nicht sauber, aber lustig. Böse: Der Krater brennt blau, Glutwachts Trommeln schlagen für dich, und auf der anderen Seite des Wassers sieht man es.
