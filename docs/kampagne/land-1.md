# Land 1: Der Strand (`beach`)

*Mira ist 9. Du kommst zu spät zum Essen.* Zieldauer 25 min auf beiden Wegen. Kein Gegner, Verlieren ist nicht möglich.

> Seit Heimkehr erzählt das Land nach dem [neuen Drehbuch](heimkehr/land-1.md); maßgeblich ist `src/sim/lands/beach/mission.py`. Aufgaben, Belohnungen und beide Reiseziele unten gelten weiter. Neu:
> - Mira ist allein am Tisch, die Kreatur schläft hinter der Düne (`Pdune` 304, 352) und folgt Mira vom ersten Griff an. Vor dem Tisch spricht sonst niemand, und niemand landet.
> - Zwei Stapel Brennholz (je 200) vor den Häusern. Einlagern: zwei Minuten kaltes Haus, einmal −1, sonst +1. Letzte Feldkraft auf die Baustelle: −1, sonst +1. Werte: `src/sim/data/lands/beach.js`.
> - Das Ziel steht erst nach dem Ruf zur Heimkehr im Buch (erster Beter, oder ein Reiseziel ist schon erreicht). t5 verlangt zwei Leute zugleich.
> - Die Übungen kommen nacheinander, nie nach der Uhr (Abschnitt „Reihenfolge und Hilfe“). Vor Miras Gebet steht eine kurze Bewegungsübung.
> - Der Topf ist ein Korb neben dem Tisch und verlässt das Lager nur einmal. Die Flasche liegt nach dem Ruf bei den Booten; Merkmale `letterSafe` und `bottle` für Land 5 und 8.
> - `e2` (sprechender Baum) gibt es nicht mehr.

## Karte

Rundliche Insel um (256, 250), wie schon in `src/sim/lands/beach/world.py`. Im Süden eine breite Sandbucht (254, 464), dahinter der Bauplatz auf 4 m Höhe.
Westlich der See (142, 246), ein Bach kommt vom Berg (236, 128, 26 m hoch) herunter. Eichenwälder in West und Ost, Kiefern am Hang, im Osten die
Landzunge der Kreatur. Steile Klippen im Norden, damit niemand dort das Ziel sucht. Rund 40 Felsen, die meisten am Berg.

| Ort | x, z | was |
|---|---|---|
| `town` | 252, 298 | Zentrum, 20 Menschen |
| `Ptable` | 252, 342 | Tisch im Sand, noch im eigenen Einfluss |
| `Psquare` | 252, 314 | Dorfplatz: freie Fläche vor dem Zentrum, Radius 9 m. Hierhin gehört der Tisch |
| `Pbeach` | 253, 382 | Landeplatz der Boote |
| `Poven` | 222, 306 | Odas Villa, der Ofen steht an der Wand zum Strand |
| `Phill` | 330, 352 | Hügel im Osten: hoch genug für Beros Aussicht, dorthin zeigt der Pfeil, sobald Bero in der Hand ist |
| `Pcrea` | 368, 390 | Schlafplatz der Kreatur |
| `Ppeak` | 236, 128 | Gipfel |

**Start:** 20 Menschen (Mira, Oda, Bero, sonst 14 Erwachsene, 3 Kinder), Zentrum, Altar, 2 Villen, 1 Feld halb reif. Nahrung 1200, Holz 1200, Erz 0.
Tribut 0, Gesinnung 0. Felsen wie in der Datei (rund 26 000 Erz, wird hier nicht gebraucht).

**Neu:** Hand, Kamera, Tragen, Sammeln, Bauen, Kreatur, Jünger. Alles andere bleibt im Menü verborgen.

## Lernen durch Tun

Jeder Schritt hat einen Satz und **kein** Fenster. Der Tipp (`.tip`) kommt erst, wenn 40 s nichts geschah, und nennt die Geste passend zu Maus oder Finger.
Wer einen Schritt vorher erledigt, hört nur das Lob (`.ok`) und wird nicht mehr darum gebeten.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l1.t01` Ziehen | Beginn | `steered(move) ≥ 15` m | Flaum. Maus, Finger oder Tasten; kein Tribut |
| `l1.t02` Drehen | t01 | `steered(turn) ≥ 30` Grad | Ruß, vorher stellt er sich vor (`in4`) |
| `l1.t03` Heran | t01, t02 | `steered(zoom) ≥ 30` Prozent | Flaum. Danach betet Mira (`in1`) |
| `l1.t1` Tisch | Miras Gebet, oder der Tisch wird angehoben | `near(relic:table,Psquare,9) = 1`, und Mira ist bei Oda oder er steht 5 s: genau die helle Fläche | `bronze(1000)`; Der Napf erscheint und Oda deckt den Tisch. Übt Kamera, Greifen, Absetzen |
| `l1.t2` Holz | t1, 6 s nach dem Gespräch der Familie | `sum(ev(stored{god:0,res:wood}),amount) ≥ 400` | `bronze(1000)`. Baum ausreißen und am Zentrum fallen lassen, oder saugen |
| `l1.t3` Villa | t1 bis t2 | `ev(built{building:villa}) ≥ 1` | `bronze(2000)`; beim Setzen leuchten zwei gute Plätze |
| `l1.t4` Streicheln | t1 bis t3, dann sitzt die Kreatur neben Mira (höchstens 25 s) | `sum(ev(stroked{god:0}),amount) ≥ 60`, jedes Streicheln zählt | `bronze(2000)`. Die Kreatur kommt von `Pcrea` selbst zum Tisch und schnuppert am Napf |
| `l1.t5` Jünger | t1 bis t4 | `ev(disciple{job:farmer}) ≥ 1` und `ev(disciple{job:forester}) ≥ 1` | `bronze(2000)` |
| `l1.t6` Beter | t1 bis t5 | `ev(disciple{job:worshipper}) ≥ 1` | `bronze(2000)`; Ziel wird im Auftragsbuch gezeigt |

**Reihenfolge und Hilfe.** Ein Schritt beginnt erst, wenn alle vor ihm geschafft sind. Wer nichts tut, bleibt beim ersten, auch nach zwanzig Minuten. Statt der nächsten Aufgabe kommt Hilfe:
der Tipp nach 40 s; nach 25 s ohne Holz der Hinweis auf das Brennholz; steht der Tisch 20 s außerhalb der hellen Fläche, sagt Ruß es (`l1.astray`, höchstens alle 90 s).
Die Bewegungsübung (t01 bis t03) lässt sich mit einem Druck überspringen, auf der Karte und im Auftragsbuch. Wer gleich den Tisch nimmt, überspringt sie auch.

**Was gemeint ist und wohin es soll** (`guides` in `src/sim/lands/beach/index.js`): Zu jeder offenen Aufgabe stehen Marken über den Dingen und ein Lichtstrahl über dem Ziel, schon bevor etwas in der Hand ist.
Das Ziel ist als helle Fläche am Boden zu sehen, bis die Aufgabe erfüllt ist. Alles, was darin losgelassen wird, zählt. Liegt etwas außerhalb des Bildes, zeigt am Rand ein Schild mit Pfeil dorthin.
Radien: Tisch 9 m · Holz am Zentrum 9,5 m · Feld 8 m · Wald 6 m · Altar 2,5 m (neben der Ecke zum Strand: davor beginnt das Zentrum, und wer über der Schale hängt, wird geopfert) · Baustelle bis 3 m vor die Wand · Odas Ofen und Kreatur 8 m. Früher zählte der Tisch schon 22 m um die Dorfmitte, also auch zwischen Altar, Villa und Feld.

**Gespräche:** höchstens drei Zeilen am Stück, der Rest wartet auf eine Pause oder die nächste Tat. Nur der Abschied ist länger, dort steht das Spiel still.

Ein Baum gibt 200 bis 600 Holz: Ein großer genügt oft für t2, zwei genügen immer.

## Ziel (Gold) `l1.goal`

`people(town) ≥ 31 und mood(town) ≥ 60` **oder** `people(town) ≥ 26 und stock(town,food) ≥ 1200 und stock(town,wood) ≥ 4000 und mana ≥ 8000`.
Beide Fassungen stehen nebeneinander im Buch: „Ein voller Tisch“ und „Ein voller Speicher“. Belohnung 20 000.

- **Gut, etwa 25 min:** zwei weitere Villen, ein zweites Feld, Familiengründer, Kreatur unterhält auf dem Platz. Das Boot (e1) bringt vier Leute.
- **Böse, etwa 25 min:** alle Hände an die Arbeit, zehn Beter am Altar, ganze Wälder ins Lager. Weniger Menschen, dafür Überfluss, der niemandem gehört außer dir.

## Nebenaufträge

**q1 Bero und das Dach.** Bero deckt Dächer und hat Höhenangst; er steht seit Tagen unten und lobt die Balken.
Gut: heb ihn hoch hinaus und setz ihn sanft ab. Er findet die Aussicht großartig. Böse: wirf ihn ins flache Meer. Höhe ist danach seine kleinste Sorge.

**q2 Ein Stein für Oda.** Odas Ofen braucht eine heiße Platte. Gut: einen Felsen zu ihr stellen. Böse: denselben Felsen als Sockel vor den Altar. Es gibt dann eben kaltes Brot und eine sehr schöne Hand aus Stein.

**q3 Wer isst die Suppe?** Jeden Abend ist der Napf leer. Gut: der Kreatur selbst etwas hinlegen, dann lässt sie ihn stehen. Böse: ein Festmahl am Altar aufhäufen, von dem nur ihr zwei esst.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l1.q1` | 40 s nach t4 | – | Bero wartet an der Baustelle |
| `l1.q1.g` | | `held(who:bero) höher als 15 m for 5s`, danach `ev(setDown{who:bero})` | `silver(3000)`, `align(+1)`, Bero arbeitet als Baumeister |
| `l1.q1.b` | | `ev(thrown{who:bero})`, danach `ev(splash{who:bero})` | `silver(3000)`, `align(-1)`, Bero arbeitet als Baumeister, sehr zügig |
| `l1.q2` | 4 min nach t1 | – | Oda klopft an den Ofen |
| `l1.q2.g` | | `near(rock,Poven,8) ≥ 1` | `silver(2000)`, `align(+1)`, `give(town,food,300)` |
| `l1.q2.b` | | `near(rock,altar,7) ≥ 1` | `silver(2000)`, `align(-1)`, 500 Mana |
| `l1.q3` | 20 s nach t4 und Nacht | – | Napf leer, Krümel im Fell |
| `l1.q3.g` | | `ev(creatureDeed{deed:eat.food}) ≥ 1` an einem Haufen, den die Hand ablegte | `silver(5000)`, `align(+1)`, Napf bleibt abends voll |
| `l1.q3.b` | | `near(food,altar,8) ≥ 400` | `silver(5000)`, `align(-1)`, Kreatur satt und deutlich größer (`grow +10`) |

## Ereignisse

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l1.e1` | 5 min nach t1 | – | `join(town,4,Pbeach)`: Vettern, die dem Suppengeruch nachgesegelt sind |
| `l1.e2` | erster Baum | `ev(grabbed{kind:tree}) = 1` | nur Zeile |
| `l1.e3` | Nahrung unter 200 | `stock(town,food) < 200` | nur Zeile, einmal; Pfeil auf das Feld |
| `l1.e4` | 60 s nach t6 noch höchstens drei Häuser | `people(town) ≥ 22 und built(town,home) ≤ 3` | nur Zeile: Betten fehlen fürs Ziel |
| `l1.e5` | 90 s nach t6 Laune unter 60 | `mood(town) < 60 und since(t6) ≥ 90 s` | nur Zeile: erklärt den Tribut |

## Versteckt

- **Angeln für Götter:** drei Bäume ins Meer werfen (`ev(splash{kind:tree}) ≥ 3`) → `l1.joke1`, danach springt dort alle paar Minuten ein Fisch.
- **Miras Ausguck:** Mira sanft auf den Gipfel setzen (`near(who:mira,Ppeak,10) = 1`) → `l1.joke2`. Sie geht zu Fuß zurück und erzählt es allen.
- **Kleinigkeit `k1`, Verstecken** (Wiese im Westen, 209, 345): Ein Kind sucht, hinter einem raschelnden Busch schaut ein anderes hervor. Busch anheben → `l1.k1.g`, alle rennen los und sitzen später zusammen. Das suchende Kind mindestens 45 m wegsetzen → `l1.k1.b`, es sucht dort weiter. Je 1000 Tribut, Gesinnung ±1.
- **Kleinigkeit `k2`, Flaschenpost** (flaches Wasser westlich der Boote, 220, 405): Zu den Leuten oder an den Tisch tragen → `l1.k2.g`. Zurück ins Meer werfen → `l1.k2.b`, sie taucht in Land 5 wieder auf. Je 1000 Tribut, Gesinnung ±1.

## Auftakt und Ausklang

**Über dem Strand** (`l1.in2` bis `l1.in4`, dann `l1.in1`). Flaum und Ruß sprechen nur mit dir und zeigen dir, wie du dich über die Insel bewegst. Danach ruft Mira von unten und bittet dich, den Tisch auf den Dorfplatz zu tragen.

**Am Tisch** (`l1.return1`, `l1.return3`). Erst wenn der Tisch steht, erkennt Oda ihren Gott wieder. Nach einer Pause braucht Bero Holz. Kurz nach t6 ruft Oda zur Heimkehr (`home1`, `home2`), nach einer Pause fragt Mira nach (`home3`, `home4`).
**Ausklang:** Der Tisch wird in die Boote gehoben. Gut: Alle tragen, auch die Kreatur, falsch herum. Böse: Alle tragen, im Gleichschritt, und niemand setzt ab, bevor du es erlaubst.
