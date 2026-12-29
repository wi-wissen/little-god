# Land 4: Hoher Fjell (`highfjell`)

*Mira ist 15. Der Kriegsgott hat eine Kuh, und sie heißt Butterblume.* Zieldauer 80 min. Gegner: Hromm.

## Karte

Hochland, Radius 235, Süden flach, nach Norden in drei Stufen auf 12, 20 und 30 m. Gipfel (200, 80) mit 45 m und (395, 95) mit 38 m. Hohe Kanten zwischen den Stufen, je zwei breite Rampen: (190, 330) und (330, 330) unten, (220, 190) und (350, 185) oben.
Nur im Süden ein Strand (256, 490). Kiefern (140, 390) r 42, 60; (370, 410) r 40, 55; (420, 220) r 30, 35. Erz: (300, 380) 6 Felsen, (90, 330) 8, (395, 150) 9.

| Ort | x, z | was |
|---|---|---|
| `town` | 256, 430 | 36 Menschen |
| `thun` Donnerstett | 120, 250 | Hromms Vorposten auf 20 m, 45 Menschen, Schwelle **12 000**, 226 m |
| `high` Hohenhromm | 300, 110 | Hauptstadt auf 30 m, 70 Menschen, **30 000**, 323 m (30 350), befestigte Mauer |
| `steam` Dampfloch | 410, 290 | Dorf an der heißen Quelle, 20 Menschen, **6000**, 208 m |
| `Pduel` | 240, 270 | flacher Ringplatz, Radius 25 |
| `Pspring` | 398, 268 | Quelle |
| `Paltar` | 318, 104 | Hromms Altar |

**Start:** 36 Menschen, Zentrum, Altar, Gehege, 4 Villen, 2 Felder, Nahrung 4000, Holz 6000, Erz 2000. Erzvorrat **14 000**. Ein Haus der Fjellinge gibt es bei Murrdal-Freunden dazu (`flag` aus Land 3: +4 Menschen, wenn Murrdal zu dir kam).

**Neu:** Belagerungswerk, Katapulte, befestigte Mauern, feindliche Kreatur, Bündnis (R7), Schild (Tribut 30 000).

## Hromm: stolz und unter Beobachtung seiner Kuh

| Zeit | Verhalten |
|---|---|
| 0–10m | schickt Botschaften, baut die Mauer fertig |
| 11m | Herausforderung zum Ringkampf der Kreaturen (`q1`) |
| 16m, dann alle 8m | Angriffe von Donnerstett: 15 bis 30 Leute, abwechselnd West- und Ostrampe, immer angesagt |
| 35m | Butterblume begleitet jeden dritten Zug; allein geht sie Gras fressen |
| 50m | aus Hohenhromm 40 Leute, zwei Katapulte |
| Donnerstett verloren | 3m Ruhe („Moment. Ich muss kurz laut nachdenken.“), dann ein Versuch der Rückeroberung |

**Freund oder Gefolgsmann.** Nach dem Verlust von Donnerstett macht Hromm ein Angebot (`l4.e4`). Mit guter Lösung von q1 und Gesinnung ab 0 wird er **Freund**, mit böser Lösung und Gesinnung unter 0 **Gefolgsmann**. Beides beendet seine Angriffe und halbiert Schwelle und Besatzung von Hohenhromm. Wer q1 auslässt, kämpft weiter wie bisher.

## Ziel (Gold) `l4.goal`

`gone(thun) und gone(high)`. Belohnung 120 000.

- **Gut, etwa 80 min:** Dampfloch früh, Donnerstett ab 25m überstrahlen und bis 60m leeren. Als Freund öffnet Hromm seine Schwelle (rund 15 000): Hohenhromm leert sich gleichzeitig ab etwa 40m in rund 45 min. Schutz durch Schild, Mauer an den Rampen, Heilung.
- **Böse, etwa 80 min:** Donnerstett bis 40m mit 60 Schwertern und einem Katapult nehmen, dann kniet Hromm. Mit halber Besatzung (30 statt 60) fällt Hohenhromm bis 80m an zwei Katapulte und 100 Leute. Ohne Kniefall braucht man rund 150.

## Nebenaufträge

**q1 Ringkampf mit Ansage.** Deine Kreatur gegen Butterblume, ohne Wunder, ohne Truppen. Verlieren ist keine Schande, Hromm achtet, wer kommt. Gut: nach dem Kampf den Unterlegenen heilen oder streicheln. Böse: das eigene Tier noch einmal zur besiegten Kuh schicken und sie festhalten, bis Hromm „bitte“ sagt. Wer nichts tut, bekommt keine Antwort; der Auftrag bleibt offen, und sie ringen wieder. Mira sagt nach dem Kampf, was geht (`l4.won`, `l4.lost`).

**q2 Der Brief nach oben.** Botin Jorun trägt seit drei Jahren einen Brief „an den da oben“. Zurzeit gibt es zwei. Gut: sie zu Hromms Altar setzen; es ist eine Einladung zum Essen, von seiner Mutter. Böse: zu deinem Altar. Auf der Rückseite steht, welches Mauerstück wackelt.

**q3 Das gleiche Handtuch.** In der heißen Quelle trägt niemand Rang, deshalb enden dort alle Kriege. Jetzt ist sie verstopft. Gut: die Steine weg, vier Minuten baden beide Heere. Böse: noch mehr Steine; Hohenhromm bekommt nur noch kaltes Wasser.

**q4 Brot über die Mauer.** Ennas Katapult trifft alles, nur nicht das Ziel, und in Hohenhromm ist die Bäckerei zu. Gut: Nahrung über die Mauer werfen. Böse: Felsen mit höflichem Zettel.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l4.q1` | 11m | – | Butterblume geht zu `Pduel`, `truce(hromm,4m)`; beginnt, wenn deine Kreatur dort steht |
| `l4.q1.g` | Kampf vorbei, `ev(creatureFaint) ≥ 1` @Pduel,40 | innerhalb 60s Heilungswunder auf die Ohnmächtige oder `sum(ev(lesson),amount) ≥ 40` an der eigenen; kein Wunder im Kampf | `silver(40000)`, `align(+2)`, `favour(high,20)`, `flag(hrommGood)` |
| `l4.q1.b` | wie oben, Butterblume liegt | nach dem Kampf zur Kuh geschickt (`deed("held")`), dann `near(creature,Butterblume,10) for 50s` | `silver(40000)`, `align(-2)`, `fear(high,20)`, `flag(hrommBad)` |
| `l4.q2` | 20m | – | Jorun wartet an der Westrampe (190, 330) |
| `l4.q2.g` | | `near(who:jorun,Paltar,14) = 1` nach `setDown` | `silver(40000)`, `align(+1)`, `favour(high,20)`, `favour(thun,10)` |
| `l4.q2.b` | | `near(who:jorun,altar,10) = 1` nach `setDown` | `silver(40000)`, `align(-1)`, ein Mauerstück von Hohenhromm leuchtet und hat 25 % Leben |
| `l4.q3` | 28m | – | 4 Felsen liegen von Beginn an auf `Pspring` |
| `l4.q3.g` | | `near(rock,Pspring,8) = 0` | `silver(40000)`, `align(+1)`, `truce(hromm,4m)`, `favour(steam,25)`, `favour(high,10)` |
| `l4.q3.b` | | `near(rock,Pspring,8) ≥ 7` | `silver(40000)`, `align(-1)`, `fear(steam,25)`, `fear(high,20)` |
| `l4.q4` | 40m oder erste Gruppe aus Hohenhromm, Hohenhromm feindlich | – | Enna winkt mit einem Laib |
| `l4.q4.g` | | `ev(rest{kind:pile,res:food,min:100}) @high,35 ≥ 2`, sanft abgesetzt zählt auch | `silver(40000)`, `align(+2)`, `favour(high,30)` |
| `l4.q4.b` | | `ev(impact{kind:rock}) @high,35 ≥ 5` | `silver(40000)`, `align(-1)`, `fear(high,30)` |

Zwei der Aufträge brauchen gezielte Würfe. Geworfenes darf über die Grenze fliegen, deshalb sind sie ohne Einfluss vor Ort lösbar.

## Ereignisse

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l4.e1` | 2m | – | `look(high)`, Butterblume kaut |
| `l4.e2` | 15m | – | Vorwarnung, `raid(thun,town,15,sword)` |
| `l4.e3` | erstes eigenes Katapult | `ev(built{building:siegeworks}) ≥ 1` | Zeile |
| `l4.e4g` | `gone(thun)` | `flag(hrommGood) und align ≥ 0` | Hromm wird `friend`, `flag(friend)` |
| `l4.e4b` | `gone(thun)` | `flag(hrommBad) und align < 0` | Hromm wird `vassal`, `flag(vassal)` |
| `l4.e4n` | `gone(thun)` | sonst | Hromm kämpft weiter, Angriffe alle 7m |

## Versteckt

- **Butterblumes Pause:** Einen Getreidehaufen vor sie werfen (`near(food,Butterblume,8) ≥ 100` während eines Angriffs) → `l4.joke1`, sie bleibt 90s stehen und frisst.
- **Gipfelbuch:** Bero auf den Gipfel (200, 80) setzen → `l4.joke2`, passend zu Land 1.
- **Kleinigkeit `k1`, Schaf auf dem Dach** (Hirtenhütte mit Grasdach zwischen den beiden Wegen, 256, 345): Das Schaf mindestens 5 m daneben absetzen → `l4.k1.g`. Eines der beiden anderen dazustellen → `l4.k1.b`. Je 2000 Tribut, Gesinnung ±1. Geht das Schaf verloren, steht bald das nächste oben.
- **Kleinigkeit `k2`, Baum zwischen zwei Nachbarn** (176, 428): einen zweiten Baum höchstens 9 m daneben pflanzen → `l4.k2.g`. Den Baum mindestens 14 m wegtragen → `l4.k2.b`. Je 2000 Tribut, Gesinnung ±1. Geht der Baum verloren, steht nach 20 s ein neuer da.

## Auftakt und Ausklang

**Auftakt** (`l4.in1` bis `in5`): Hromm brüllt vom höchsten Punkt, hinter ihm muht es. **Ausklang** gut: Hromms Leute tragen den Tisch über den Pass und streiten, wer hinten geht. Böse: Hohenhromm steht in Reihen, blaue Feuer auf jeder Zinne; Hromm kniet, und das Echo kniet hörbar mit.
