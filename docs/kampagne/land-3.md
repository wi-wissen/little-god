# Land 3: Fjell (`fjell`)

*Mira ist 13. Hromm schreit sein Echo an, und es antwortet nicht mehr.* Zieldauer 65 min. Gegner: Hromm.

## Karte

Große Insel, Radius 230, Küste rundum steil, nur im Südwesten eine Bucht (90, 440). Zwei Bergketten lassen in der Mitte ein Tal offen:
Kette A (200, 60) – (235, 150), 34 m hoch; Kette B (270, 250) – (330, 250) – (440, 240), 28 m. Dazwischen das **Echotal**. Schnee ab 14 m, zugefrorener See (112, 192) r 22 (Wasser, nur weiß gezeichnet).
Kiefern: (90, 300) r 40, 60; (210, 330) r 40, 55; (420, 330) r 34, 45; (300, 170) r 26, 30. Erz: sechs Felsen bei (60, 350), sechs am Fuß von B (300, 285).

| Ort | x, z | was |
|---|---|---|
| `town` | 130, 380 | 30 Menschen |
| `grim` Grimholt | 370, 130 | Hromms Stadt auf 16 m, 40 Menschen, Schwelle **14 000**, 347 m (mit Entfernung 14 350), Mauer mit Tor nach Süden |
| `ice` Eisnase | 150, 150 | Dorf, 18 Menschen, **7000** |
| `murr` Murrdal | 350, 340 | Dorf, 24 Menschen, **10 000** |
| `Pecho` | 250, 200 | Echotal; einziger Weg für Hromms Heer |
| `Pmayor` | 150, 164 | Amtssitz des Schneemanns |
| `Pwall` | 372, 356 | Grits Mauer, 60 m, ein Stein fehlt |
| `Ppeak` | 224, 124 | kalter Gipfel, 64 m, die höchste Stelle der Kette mit einer ebenen Kuppe |

**Start:** 30 Menschen, Zentrum, Altar, 3 Villen, 2 Felder, Nahrung 3000, Holz 5000, Erz 1000. Erzvorrat **7000**, Hromm 4000 eigene.

**Neu:** Waffenhaus und Bogenhaus im Laden, Züge, Mauern, Heilung (Tribut 20 000), feindlicher Einfluss, Feindzüge.

## Hromm: kriegerisch, ehrlich

Er greift nie ohne Ansage an, nie nachts, und nie ein Dorf, in dem gerade gefeiert wird. Er hält jedes Wort und rechnet nicht damit, dass andere es brechen.

| Zeit | Verhalten |
|---|---|
| 0–14m | baut, schimpft mit dem Tal |
| 15m | erste Herausforderung (`l3.e1`), 10 Schwerter ziehen durch das Echotal |
| danach alle 9m | 10, 12, 15, 20 Leute; höchstens 24 im Land 3, dazu ab 40m Bogenschützen |
| 25m | wirbt um Murrdal, wenn du dort unter 50 % der Schwelle stehst; Murrdal fällt ihm frühestens 45m zu |
| Grimholt | 20 Mann bleiben immer hinter der Mauer |

## Ziel (Gold) `l3.goal`

`gone(grim)`. Belohnung 100 000. Die Dörfer sind freiwillig, helfen aber mit Menschen und Erz.

- **Gut, etwa 65 min:** Mauer und zwei Züge Bogenschützen halten das Tal. Eisnase und Murrdal kommen ab 20m, ein Tempel und die schöne Hanglage bringen 14 000 bis etwa 38m. Grimholt leert sich danach in rund 24 bis 28 min, Verwundete beider Seiten heilen zählt als Gunst.
- **Böse, etwa 65 min:** Waffenhaus früh, Folterhöhle oder Pfähle für Tempo, 50 Schwerter und ein Zug Bogen bis 45m. Kreatur oder Felsen öffnen die Mauer, 20 min Kampf um Tor, Rückeroberungsversuch und Zentrum. Opfer am Altar bezahlen die Heilung.

## Nebenaufträge

**q1 Das Echo.** Felsen haben das Tal verschüttet, Hromm bekommt keine Antwort. Er würde es nie zugeben. Gut: Felsen wegräumen. Böse: die Kreatur ins Tal stellen; ab jetzt widerspricht das Echo.

**q2 Der Bürgermeister schmilzt.** Eisnase hat einen Schneemann gewählt, er war der einzige Kandidat ohne Feinde. Jetzt wird es warm. Gut: ihn auf den Gipfel tragen, die Leute besuchen ihn sonntags. Böse: einen großen Felsen auf seinen Platz. Der neue Bürgermeister ist härter.

**q3 Der letzte Stein.** Maurerin Grit arbeitet seit dreißig Jahren an ihrer Mauer und fürchtet sich vor dem Feierabend. Gut: den letzten Stein bringen; sie bekommt eine neue Mauer bei dir. Böse: ihre Mauer einwerfen. Sie flucht, krempelt die Ärmel hoch und ist zwanzig Jahre jünger.

**q4 Die Schlaftrommel.** Trommler Ulf kann nur einen Rhythmus, und der ist ein Schlaflied. Hromms Zug ist im Gehen eingeschlafen, die Trommel liegt im Tal. Gut: auf deinen Dorfplatz. Böse: nachts vor Grimholts Mauer.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l3.q1` | 5m | – | `spawn(rock×5,Pecho)` liegt von Beginn an dort |
| `l3.q1.g` | | `near(rock,Pecho,18) = 0` | `silver(20000)`, `align(+1)`, `favour(grim,20)`, `flag(echo)` |
| `l3.q1.b` | | `near(creature,Pecho,12) = 1 for 60s` | `silver(20000)`, `align(-1)`, `fear(grim,20)`, `delay(hromm,4m)` |
| `l3.q2` | 10m oder erste Gruppe aus Eisnase, noch bewohnt | – | `spawn(relic:snowman,Pmayor)` |
| `l3.q2.g` | | `near(relic:snowman,Ppeak,18) = 1` | `silver(20000)`, `align(+1)`, `favour(ice,30)` |
| `l3.q2.b` | | `near(rock,Pmayor,5) ≥ 1` mit `size ≥ 1200` | `silver(20000)`, `align(-1)`, `fear(ice,30)` |
| `l3.q3` | 13m oder erste Gruppe aus Murrdal, Murrdal nicht bei Hromm | – | Grit steht an der Lücke |
| `l3.q3.g` | | `near(rock,Pwall,6) ≥ 1`, danach `ev(built{god:0,building:wall}) ≥ 1` | `silver(20000)`, `align(+1)`, `favour(murr,25)`, Mauern kosten hier 25 % weniger Erz |
| `l3.q3.b` | | `ev(destroyed{building:wall}) @Pwall,35 ≥ 1` | `silver(20000)`, `align(-1)`, `fear(murr,25)`, Mauern kosten hier 25 % weniger Erz |
| `l3.q4` | zweiter Angriff vorbei | – | `spawn(relic:drum,Pecho)` |
| `l3.q4.g` | | `near(relic:drum,town,22) = 1`: „auf dem Platz“ wie beim Tisch in Land 1 | `silver(20000)`, `align(+1)`, Schlaf und Vergnügen der Stadt je +100 (von 1000), Ulf zieht zu dir |
| `l3.q4.b` | | `night und near(relic:drum,grim,45) = 1` | `silver(20000)`, `align(-1)`, `fear(grim,15)`, `delay(hromm,5m)`, Wachen auf der Mauer schlafen 120s |

## Ereignisse

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l3.e1` | 14m | – | Hromms Horn, Vorwarnung 60s, `raid(grim,town,10,sword)` |
| `l3.e2` | erster Angriff abgewehrt | keine Feinde im Einfluss, nichts zerstört (sonst `l3.e7`, gleicher Tribut) | `bronze(5000)`, Hromm lobt |
| `l3.e3` | Mauer oder Zug fertig | `ev(built{building:armoury}) ≥ 1` | Zeile |
| `l3.e4` | Schwelle überschritten | `impress(town) > Schwelle(grim)` | Zeile, Tor geht auf |
| `l3.e5` | Tor zerstört | `ev(destroyed{building:gate}) ≥ 1` | Zeile |
| `l3.e6` | ab Minute 2 | `built(town,wall\|armoury) = 0` | nur Zeile: wo man anfängt |

## Versteckt

- **Echo mit Meinung:** Nach q1 (gut) ruft das Echo bei jeder Ansage Hromms das letzte Wort leicht falsch zurück → `l3.joke1`.
- **Doppelte Amtszeit:** Schneemann **und** Fels auf dem Amtssitz (`near(relic:snowman,Pmayor,5) = 1 und near(rock,Pmayor,5) ≥ 1`, vor der Lösung) → `l3.joke2`. Eisnase nennt es Koalition; der Auftrag bleibt offen, bis einer umzieht.
- **Kleinigkeit `k1`, schlafende Wache** (im Schnee am Rand von Grimholt, 399, 167): Ans Lagerfeuer setzen → `l3.k1.g`. Vor die Mauer setzen → `l3.k1.b`. Je 1500 Tribut, Gesinnung ±1.
- **Kleinigkeit `k2`, Schneemann ohne Kopf** (am Hang westlich vom Echotal, 211, 194; der Kopf liegt oben, 221, 171): Kopf hinuntertragen und beim Schneemann absetzen → `l3.k2.g`. Oben auf dem Hang loslassen, er rollt hinunter und wird riesig → `l3.k2.b`. Je 1500 Tribut, Gesinnung ±1.

## Auftakt und Ausklang

**Auftakt** (`l3.in1` bis `in5`): Schneefall, Hromms Stimme zwischen den Bergen, dann Stille. Er wartet auf eine Antwort. **Ausklang** gut: Hromm steht am Tor, zählt seine leeren Häuser und lädt zur Revanche ein. Böse: Schwarze Banner auf Grimholts Mauer, das Tal schweigt, weil es gehört hat, wer jetzt spricht.
