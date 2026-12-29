# Land 8: Lindra (`lindra`)

> **Heimkehr 2.0 (28.12.2026) geht allem hier unten vor.** Maßgeblich sind [Drehbuch](heimkehr/v2/drehbuch.md) und `src/sim/lands/lindra/mission.py`.
> - **Einstieg:** drei Winter an der Fahrrinne (`src/game/winters.js`), je 2,7 s vor dem ersten Takt. Jede Berührung überspringt sie.
> - **Tür mit drei Riegeln** im Fels neben der Mole (`Pgate8`). Jede gewonnene Stadt löst einen.
> - **q1, q3, q4:** nur noch gut (+5). Sockel am Altar, Leiter an der Mauer und Säulen entfallen.
> - **q2:** +6 / −15. Böse nur, solange Hohe Esse Tezca gehört und das Tor steht. Entlastet ruht der Berg 5 Minuten, nicht für immer.
> - **q5 Wer zuerst kommt** (neu, nur böse, −10): Schreiber am Altar (`office`, `line`, `till`) nach der ersten Stadt. Schatulle auf die Bank setzt das Merkmal `kasse`. Ohne Eingriff liest er die Tafeln der Reihe nach.
> - **Tezcas Angebot** gilt einmal. Wer seine Leute oder Städte verletzt, beendet es (`breach`).
> - **Gesinnung fürs Ende:** `record` hält sie fest, wenn die Tür aufgeht, `verdict` setzt sie vor dem Ende wieder ein.
> - **Enden:** neutral mit `end.n10` und `end.n11`, danach stehen gemauerte Stützen am Stein. Böse steht als Vierte die Frau mit der Tafel, falls `kasse`.

*Mira ist 27 und war noch nie zu Hause.* Zieldauer 100 min. Gegner: Tezca.

## Karte

Großes Land, Radius 240, nach Norden ansteigend. Im Süden der alte Hafen (250, 478) mit Resten einer Mole. Quer durch die Mitte ein Felsriegel (40, 290) – (215, 300) und (285, 300) – (470, 280), 22 m hoch; die Lücke dazwischen schließt Rußtor. Eine zweite, schmale Lücke im Westen (70, 292) führt nach Aschgrund.
Im Nordosten der Berg (415, 85) r 90, 50 m. Alte Olivenhaine der Lindrer (150, 420) r 36, 40; (350, 420) r 36, 40; Eichen (90, 360) r 34, 50; (180, 150) r 30, 35. Erz: (420, 380) 15 Felsen, (60, 180) 15, (240, 110) 20.
Unter den schwarzen Stufenbauten sieht man noch Ziegeldächer.

| Ort | x, z | was |
|---|---|---|
| `town` | 250, 440 | 50 Menschen am alten Hafen |
| `gate` Rußtor | 250, 300 | 50 Menschen, Schwelle **25 000**, 140 m, Tor im Riegel |
| `ash` Aschgrund | 110, 220 | 60 Menschen, **35 000**, 261 m |
| `forge` Hohe Esse | 300, 130 | Hauptstadt auf dem alten Lindra, 120 Menschen, **80 000**, 314 m (80 400), befestigt |
| `Pmarket` | 205, 215 | alter Marktplatz unter sechs Felsen |
| `Pkey` | 372, 140 | Schlussstein am Fuß des Bergs |
| `Phouse` | 150, 236 | Odas Haus am Rand von Aschgrund |
| `Pladder` | 95, 250 | Teos Schuppen |

**Start:** 50 Menschen, Zentrum, Altar, Gehege, Tempel, Waffenhaus, 6 Villen, 3 Felder, zwei Züge zu 20. Nahrung 10 000, Holz 15 000, Erz 8000. Erzvorrat **30 000**.
Hilfe je nach Vorgeschichte, gleich stark: `flag(friend)` 30 Fjellinge ziehen als Einwohner zu; `flag(vassal)` 30 Schwerter der Stufe 4. `flag(petal)` Ioshi verdoppelt 20m lang den Schmuckwert deiner Bauten; sonst stellt sie 20 Bogenschützen, damit niemand sagt, sie habe gefehlt.

**Neu:** nichts Einzelnes, alles zugleich. Und der Schlussstein.

## Tezca: müde und besser vorbereitet als du

| Zeit | Verhalten |
|---|---|
| 0–8m | Schweigen. Es ist keine Falle: Er hofft, dass ihr wieder umkehrt |
| 10m, dann alle 7m | erst 20, dann 12 bis 24 eigene Leute aus Rußtor, solange es steht, danach aus Aschgrund, zuletzt aus Hohe Esse. Nie mehr als ein Drittel deiner Einwohner (mindestens 8), jeder dritte Zug mit einem Katapult. Sie brennen ein Haus nieder und gehen heim |
| 30m | bietet die Südhälfte des Landes an (`l8.e3`); Annehmen heißt 5m Waffenruhe, das Ziel bleibt |
| nach dem Verlust von zwei Städten | Angriffe aus Hohe Esse, bis auch sie gewonnen ist; der Wolf Später bleibt dort, der Berg bebt alle 5m |
| q2 | Während er vom Stein abgelöst ist, schläft er. Es ist das erste Mal seit fast sechzig Jahren |

Zieht dein Heer zum Berg, fleht er nicht und droht nicht, er bittet dich, leise aufzutreten.

## Ziel (Gold) `l8.goal`

`gone(gate) und gone(ash) und gone(forge)`, danach die Schlussszene. Belohnung 500 000 und 150 000 je Stadt.

**So werden 80 000 erreichbar:** eine Stadt um 38 000, zwei gewonnene Städte halb gezählt (R6) mit zusammen 10 000, Schwelle mit Gunst oder Furcht 100 auf 48 000.

- **Gut, etwa 100 min:** Rußtor bis 25m überstrahlen (halb Lindrer, die Leute wissen es nur nicht mehr), Aschgrund bis 55m. Alle vier Aufträge bringen Gunst 95 in Hohe Esse. Ab 48m ziehen Gruppen über den Marktplatz zu dir, etwa 50 min lang. Sirene und Schild ersparen den Krieg.
- **Böse, etwa 100 min:** Rußtor bis 25m stürmen, Aschgrund bis 50m. Der Schlussstein hilft: Zieht man ihn, läuft Lava auf die Mauer zu. Dann 250 bis 300 Leute, vier Katapulte, ein großes Wunder am Rand des Einflusses. Hohe Esse ergibt sich, wenn das Zentrum 120s gehalten ist.

## Nebenaufträge

**q1 Der alte Markt.** Unter sechs Felsen liegt der Platz, an dem die Lindrer zusammen aßen. Gut: freiräumen, die Pflastersteine zeigen noch, wo der Tisch stand. Böse: die Felsen zum Altar, als Sockel für etwas, das man von überall sieht.

**q2 Der Schlussstein.** Zum ersten Mal sieht man, was Tezca tut: Eine Hand liegt auf einem Stein, seit fast sechzig Jahren. Gut: selbst drücken und ihn schlafen lassen. Böse: den Stein lockern. Der Berg gehorcht nur einem, und das könnte man ändern.

**q3 Die geliehene Leiter.** Nachbar Teo hat vor fast sechzig Jahren Odas Leiter ausgeliehen und bei der Rückgabe das letzte Boot verpasst. Gut: Leiter und Teo zu Oda bringen. Sie ist zehn Sekunden lang sehr streng. Böse: die Leiter an die Mauer von Hohe Esse; sie ist hoch genug, dafür war sie teuer.

**q4 Odas Haus.** Es wohnt jemand darin: eine Familie, die gut auf die Türgriffe geachtet hat. Gut: ein zweites Haus daneben, Oda will ohnehin nur den Ofen. Böse: zwei Säulen davor. Das Haus wird Heiligtum, die Familie wird Torwache und trägt jetzt Umhänge.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l8.q1` | 12m | – | 6 Felsen liegen auf `Pmarket` |
| `l8.q1.g` | | `near(rock,Pmarket,14) = 0` und nicht `.b` | `silver(50000)`, `align(+1)`, `favour(gate,20)`, `favour(forge,20)` |
| `l8.q1.b` | | `near(rock,altar,12) ≥ 5` | `silver(50000)`, `align(-1)`, `fear(gate,20)`, `fear(forge,20)`, Altar +1500 Eindruck |
| `l8.q2` | `gone(gate)` | – | `look(Pkey)`, Stein bebt; das Fundstück `keystone` ragt 1 m heraus |
| `l8.q2.g` | | Hand ruht auf dem Stein, `held(relic:keystone) for 20s` näher als 3 m an `Pkey` | `silver(50000)`, `align(+2)`, `truce(tezca,5m)`, kein Beben mehr, `favour(forge,35)` |
| `l8.q2.b` | | `near(relic:keystone,Pkey,15) = 0` | `silver(50000)`, `align(-2)`, Lava 90s auf die Mauer von Hohe Esse (−50 % Leben), `fear(forge,35)`; der Stein kehrt danach zurück |
| `l8.q3` | 35m | – | Teo versteckt sich hinter der Leiter |
| `l8.q3.g` | | `near(relic:ladder,who:oda,10) = 1` und `near(who:teo,who:oda,12) = 1` | `silver(50000)`, `align(+1)`, `favour(ash,25)`, `favour(forge,20)` |
| `l8.q3.b` | | `near(relic:ladder,forge,50) = 1` | `silver(50000)`, `align(-1)`, `fear(ash,25)`, `fear(forge,20)`; Fußtruppen steigen dort 5m lang über die Mauer |
| `l8.q4` | `gone(ash)` | – | Oda steht vor der Tür und klopft an ihr eigenes Haus |
| `l8.q4.g` | | ein eigenes Wohnhaus bei `Phouse,30`, neu gebaut oder schon da | `silver(50000)`, `align(+1)`, `favour(forge,20)` |
| `l8.q4.b` | | `built(*,column)@Phouse,12 ≥ 2` | `silver(50000)`, `align(-1)`, `fear(forge,20)` |

Bleibt Aschgrund leer statt erobert, muss dein Einfluss bis `Phouse` reichen; sonst gründet dort das Ereignis `l8.e4` einen Vorposten (Kreis mit 40 m). Fällt er, solange `q4` offen ist, steht nach einer Minute ein neuer da (`l8.store`). In den ersten zehn Minuten wirft Tezca nicht über die Grenze.
Übersteigen Fußtruppen Mauern mit der Leiter, ist das eine Ausnahme von Abschnitt 10; zu aufwendig? Dann stattdessen: Mauerstück im Umkreis 15 fällt.

## Ereignisse

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l8.e1` | 1m | – | Mira geht als Erste an Land; niemand spricht 5s |
| `l8.e2` | 9m | – | Vorwarnung, `raid(gate,town,20,sword)` |
| `l8.e3` | 30m | – | Tezcas Angebot; `truce(tezca,5m)`, wenn du 60s nicht angreifst |
| `l8.e4` | `gone(ash)` | – | Vorposten bei `Phouse` |
| `l8.shaken` | ab 45m: Rußtor und Aschgrund gewonnen, mindestens eine davon mit dem Schwert | – | Schwelle der Hohen Esse sinkt auf 70 % (hilft dem bösen Weg) |
| `l8.e5` | zwei Städte gewonnen | – | Berg bebt alle 5m, die Angriffe kommen nun aus Hohe Esse |
| `l8.e6` | `gone(gate)` | – | Ruß erklärt, das Tor sei nach ihm benannt |
| `l8.e7` | `gone(forge)` | – | Kamera fährt zum Berg: Schlussszene |

## Versteckt

- **Letzter Stein:** Ist `l3.q3` gelöst, steht Grit am Riegel und nickt fachlich → `l8.joke1`.
- **Butterblume auf dem Markt:** bei `friend` oder `vassal` frisst sie die Hafendekoration → `l8.joke2`.
- **Kleinigkeit `k1`, alte Schaukel** (322, 463): anfassen und gleich loslassen → `l8.k1.g`. Werfen → `l8.k1.b`. Je 2500 Tribut, Gesinnung ±1.
- **Kleinigkeit `k2`, Boot mit zwei Beinen** (180, 362): Boot abnehmen und mindestens 5 m daneben ablegen → `l8.k2.g`. Anheben und wieder aufsetzen → `l8.k2.b`. Je 2500 Tribut, Gesinnung ±1. Ersetzt den fehlenden Stuhl am langen Tisch: In allen drei Enden geht es um einen Stuhl, das hätte vorgegriffen.

## Auftakt

(`l8.in1` bis `in5`) Die Boote gleiten in den alten Hafen. Oda erkennt nichts wieder und dann einen einzelnen Poller, an dem sie sich als Kind gestoßen hat. Der Poller steht noch.

---

# Die drei Enden

Drehbuch: [heimkehr/land-8.md](heimkehr/land-8.md), ab „Hinter dem letzten Tor“. Hier steht, wie es gebaut ist.

**Der Raum.** Sind alle drei Städte gewonnen (`room`), sitzt der Schlussstein in seiner Fuge, laufende Lava versiegt, und der Tisch vom ersten Strand steht am Eingang (`Pentry8`). Tezcas ganze Hand liegt am Stein. Nach der Szene `end.0` leuchtet die freie Stelle neben ihm (`Ptable8`).
**Die letzte Tat** (`last`): Der Spieler greift den Tisch und setzt ihn bis 3 m um `Ptable8` ab. Durchtragen, Werfen, Ablegen am Eingang und andere Dinge zählen nicht. Zeit ist beliebig, nach einer Minute zeigt die Kamera Tisch und Stelle. Fällt der Tisch ins Meer, kommt er dorthin zurück, wo er zuletzt stand. Alte Spielstände mit dem Löffel: Er verschwindet, der Tisch steht einmalig wieder am Eingang.

Die Gesinnung entscheidet, ab 35 % gut, ab −35 % böse, sonst die Mitte. Die Hand des Spielers sieht dort niemand; was er am Stein tut, zeigt ein leuchtendes Zeichen, ebenso bei Hromm (Berg) und Ioshi (Blüte).

| | am Stein | danach |
|---|---|---|
| Gut (`end.g1` bis `g9`) | Zeichen des Spielers, dann Hromms (als Freund mit Schwung, sonst spät und leise: `g4v`), dann Ioshis. Tezcas Hand lässt los und bekommt die Schüssel. | `g7` Dienstplan am Markt, `g8` und `g9` lange Tafel, Mira ruft von einer Stufe |
| Böse (`end.b1` bis `b9`) | Das Zeichen erscheint, Tezca zieht die Hand weg, es wird still. | Treppe am Meer. Der Tisch ist Miras Ratstisch vor dem hohen Stuhl, unten warten sechs Leute, drei dürfen hinauf (`after.b`). Das Zeichen steht am Berg. |
| Mitte (`end.n1` bis `n9`) | Mira sieht die Streben unter dem Tisch, dann Querbalken, beim dritten Schlag die Keile. Tezca lässt los, der Balken hält. `n7` Oda lädt zum Essen. | Morgen auf dem Markt, die Kreatur neben Mira. Sie klopft mit der Stirn an den Tisch. |

Bilder: `src/render/ending/plan.js` (wer, wo, Kamera), `sets.js` (Dinge), `poses.js` (Haltungen).

## Danach

Abspann über dem ruhigen Lindra, dann freies Weiterspielen. `after.g`, `after.b`, `after.n` sprechen Flaum und Ruß einmal nach dem Abspann. Zeile der Kreatur im Abspann: „Suppe gegessen: 1 142“ (Zählung echter Mahlzeiten: `ev(creatureDeed{deed:eat.food})` über alle Länder).
