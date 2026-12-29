# Land 2: Kleine Bucht (`cove`)

*Mira ist 11. Zwei Dörfer teilen sich eine Treppe und sind sich über die Richtung nicht einig.* Zieldauer 45 min. Kein Gegner.

## Karte

Insel um (256, 256), Radius 215, mit einer tiefen Bucht im Südwesten (105, 425). Hügel bis 9 m, im Nordosten eine Hochfläche auf 18 m mit einer Felskante nach Süden.
Im Osten ein flacher Strand mit Salzgärten, ganz außen ein Kap (446, 252), von dem man Osten und Westen sieht.
Wald: (90, 250) r 40, 60 Bäume; (246, 236) r 36, 50; (300, 330) r 28, 30; Kiefern (240, 90) r 30, 30. Erz: acht Felsen bei (268, 118) und (196, 196).

| Ort | x, z | was |
|---|---|---|
| `town` | 170, 330 | deine Siedlung, 24 Menschen |
| `salt` Salzhaken | 395, 380 | Dorf, 16 Menschen, Schwelle **4500**, 226 m entfernt |
| `over` Obendrüber | 330, 140 | Dorf, 26 Menschen, Schwelle **8500**, 248 m entfernt |
| `Pstair` | 362, 260 | Mitte der alten Treppe zwischen beiden |
| `Pspeech` | 330, 158 | Rednerstein am Dorfplatz oben |
| `Pcape` | 446, 252 | Kap |
| `Pbench` | 372, 362 | hier steht die Bank anfangs, mit Blick auf eine Mauer |
| `Psmoke` | 405, 392 | Räucherhaus (Bau vom Typ `storehouse` mit dem Namen `smokehouse`) |

**Start:** 24 Menschen, Zentrum, Altar, 3 Villen, 1 Feld, dazu Trampelpfade zum Nachziehen. Nahrung 2500, Holz 4000, Erz 500. Erzvorrat **5000**.

**Neu:** Eindruck und Einfluss (Zahl am Umriss), Straßen, Tribut und Laden, fremde Dörfer mit Schwelle, wartende Gruppen mit Fahne, Wasserwunder. Gunst und Furcht (R3) erklären sich über zwei Zeilen.

## Ziel (Gold) `l2.goal`

`gone(salt) und gone(over)`. Belohnung 60 000. Die Dörfer greifen nie an und bauen langsam weiter; ihre Schwelle bleibt.

- **Gut, etwa 45 min:** Altar, Gehege, Märkte und ein Dutzend Villen an Straßen, Bäume daneben. Salzhaken ab etwa Minute 18, Obendrüber ab 28. Nahrung bringen, Kreatur tanzen lassen, Gruppen sofort hereinwinken.
- **Böse, etwa 45 min:** früh Furcht statt Schönheit: Felsen dicht neben die Dorfplätze, Kreatur als Soldat vor das Tor, Strafpfähle für Tempo daheim. Bei Furcht 80 sinken die Schwellen um ein Drittel. Man zieht zu dir, weil es neben dir am sichersten ist.

## Nebenaufträge

**q1 Auf oder ab?** Unten heißt die Treppe „Aufgang“, oben „Abstieg“. Seit dreißig Jahren spricht man nicht miteinander. Gut: das Schild in die Mitte stellen (9 m genügen); dort stimmt beides. Böse: die Treppe mit Felsen schließen. Nun gehen alle außen herum, an dir vorbei.

**q2 Pims Rede.** Bürgermeister Pim hat eine Begrüßungsrede vorbereitet, aber nie kam ein Gast. Gut: die Kreatur hört 40 s zu. Böse: ein Fels neben dem Rednerstein kürzt den Vortrag auf ein Wort.

**q3 Die Bank.** Lotte will Sonnenaufgang, Hein will Sonnenuntergang, die Bank blickt auf eine Mauer. Gut: ans Kap, dort sieht man beides. Böse: vor deinen Altar. Seitdem ist es die beliebteste Bank der Insel, denn wer dort sitzt, blinzelt nicht.

**q4 Es raucht wie immer.** Das Räucherhaus brennt. Salzhaken bemerkt es nicht, denn es raucht dort immer. Gut: löschen. Böse: zusehen, bis es weg ist, und die frierenden Räucherer an deiner Grenze begrüßen.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l2.q1` | 4m | – | `spawn(relic:sign,Pstair+30)`, `look(Psign)` |
| `l2.q1.g` | | `near(relic:sign,Pstair,9) = 1` | `silver(15000)`, `align(+1)`, `favour(salt,15)`, `favour(over,15)` |
| `l2.q1.b` | | `near(rock,Pstair,8) ≥ 4` | `silver(15000)`, `align(-1)`, `fear(salt,15)`, `fear(over,15)`, die Treppe ist gesperrt |
| `l2.q2` | 9m | – | Pim steht an `Pspeech` und räuspert sich |
| `l2.q2.g` | | `near(creature,Pspeech,10) = 1 for 40s`, in dieser Zeit niemand verletzt | `silver(10000)`, `align(+1)`, `favour(over,20)` |
| `l2.q2.b` | | `ev(impact{kind:rock}) @Pspeech,12 ≥ 1` | `silver(10000)`, `align(-1)`, `fear(over,20)` |
| `l2.q3` | 14m | – | Lotte und Hein streiten leise |
| `l2.q3.g` | | `near(relic:bench,Pcape,10) = 1` | `silver(10000)`, `align(+1)`, `favour(salt,20)` |
| `l2.q3.b` | | `near(relic:bench,altar,10) = 1` | `silver(10000)`, `align(-1)`, `fear(salt,20)`, +1 Zufluss Mana je s |
| `l2.q4` | 20m oder erste Gruppe aus Salzhaken, noch bewohnt | – | `spawn(fire,Psmoke)` |
| `l2.q4.g` | | Feuer aus und Gebäude steht, `ev(fireOut) ≥ 1` | `silver(15000)`, `align(+1)`, `favour(salt,25)` |
| `l2.q4.b` | | `ev(destroyed{id:smokehouse}) = 1` | `silver(15000)`, `align(-1)`, eine Gruppe von 5 aus Salzhaken bittet sofort um Aufnahme |

## Ereignisse

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l2.e1` | 1m | – | `look(salt)`, dann `look(over)`: die Zahlen über den Zentren blinken |
| `l2.e2` | erste Gruppe | `ev(groupComes) = 1` | Fahne leuchtet |
| `l2.e3` | Gruppe wartet 60s | – | Zeile, einmal |
| `l2.e4` | Wasser bereit | `mana ≥ 750` | `bronze(5000)`, sobald das erste Wasserwunder gewirkt ist |
| `l2.e5` | Laden offen | Tribut ≥ 20 000 | Zeile, Laden blinkt |
| `l2.e6` | erstes Dorf | `gone(salt) oder gone(over)` | Zeile |
| `l2.e7` | ab Minute 3 | `impress(town) < 3000` | nur Zeile: was Eindruck macht |

## Versteckt

- **Der Stau:** Mira, Pim und die Kreatur zugleich auf der Treppe (alle drei `near(…,Pstair,8)`) → `l2.joke1`.
- **Gesalzen:** die Kreatur frisst in Salzhaken (`ev(creatureDeed{deed:eat.food}) @salt,30`) → `l2.joke2`; sie trinkt danach zwei Minuten lang Meer und bereut es.
- **Kleinigkeit `k1`, Hemd im Baum** (Wiese nördlich der Stadt, 164, 264): Baum ausreißen oder das Hemd selbst herunterholen und beim Frierenden ablegen → `l2.k1.g`. An den leeren Fahnenmast daneben legen → `l2.k1.b`, es weht oben. Je 1000 Tribut, Gesinnung ±1.
- **Kleinigkeit `k2`, Angler** (Bach südöstlich der Stadt, 206, 386): Einen Felsen neben den Schwimmer ins Wasser → `l2.k2.g`, drei Fische springen an Land. Den Felsen auf den Eimer → `l2.k2.b`. Ein Felsen liegt bereit. Je 1000 Tribut, Gesinnung ±1.

## Auftakt und Ausklang

**Auftakt** (`l2.in1` bis `in4`): Zwei Dörfer winken, jedes in eine andere Richtung. **Ausklang** gut: Auf der Treppe wird ein Fest gefeiert, Tische auf jeder dritten Stufe. Böse: Beide Dörfer stehen auf der Treppe Spalier, die Köpfe gesenkt, zum ersten Mal auf gleicher Höhe.
