# Land 6: Der stille See (`lake`)

*Mira ist 21. Ein See, der alles spiegelt und nichts sagt.* Zieldauer 85 min. Gegner: Ioshi, dazu Boten der Asche.

## Karte

Ringförmiges Land, Radius 240, in der Mitte der See (256, 256) r 78, dahinter Schilf. Rundweg am Ufer, mindestens 40 m breit. Hügel (60, 330) 14 m und (440, 300) 16 m, im Norden ein Kamm (170, 40) – (330, 40), 26 m.
Küste sanft im Süden, steil im Norden; im Osten ein grauer Landeplatz (492, 300). Zypressen (160, 330) r 28, 35; (350, 330) r 28, 35; Eichen (70, 160) r 36, 50; (330, 90) r 34, 45. Erz: (60, 330) 12 Felsen, (440, 300) 12, (200, 60) 10.

| Ort | x, z | was |
|---|---|---|
| `town` | 256, 440 | 40 Menschen |
| `mirror` Spiegelau | 90, 250 | Ioshi, 60 Menschen, Schwelle **30 000**, 252 m |
| `moon` Mondsteg | 420, 170 | Ioshi, 60 Menschen, **45 000**, 316 m (45 360) |
| `reed` Schilfrand | 380, 370 | Dorf, 18 Menschen, **15 000** |
| `mist` Nebelfurt | 130, 400 | Dorf, 22 Menschen, **18 000** |
| `fly` Libellen | 250, 90 | Dorf, 26 Menschen, **20 000**, 350 m (20 500) |
| `Pferry1`, `Pferry2` | 256, 345 · 256, 165 | Stege Süd und Nord |
| `Pcount` | 340, 256 | Umis Zählstelle am Ostufer |
| `Pplan` | 180, 372 | Haus der Geschwister |
| `Pplan2` | 187, 373 | die untere Hälfte liegt 7 m daneben, damit man wählen kann |
| `Pash` | 492, 300 | Landeplatz der Ascheleute |

**Start:** 40 Menschen, Zentrum, Altar, Gehege, Tempel, 4 Villen, 2 Felder, Nahrung 6000, Holz 12 000, Erz 3000. Erzvorrat **20 000**. Tempel ab hier im Startpaket, damit der Wunderbau rechtzeitig kommt.

**Neu:** Wunderbauten (einer als Geschenk, q1), Überläufer, Angriffe mit Katapulten durch einen dritten Gott, Blitz (Tribut 90 000).

## Ioshi: gleiche Pracht, weniger Freude

Der See ist still, weil sie aufgehört hat zu singen. Sie sagt, es sei Absicht. Ihr Eindruck: 18 000 zu Beginn, 26 000 bei 40m, 32 000 bei 70m. Sie zieht 20 bis 30 Leute zusammen, greift aber nur an, wenn du eines ihrer Dörfer nimmst.

| Zeit | Verhalten |
|---|---|
| 15m | wirbt um Nebelfurt; bekommt es bei 35m, wenn niemand widerspricht. Ihr Löwe geht nur in Dörfer, nie in deine Stadt |
| 25m, dann alle 8m | **Boten der Asche** landen bei `Pash`: 15, 18, 21, höchstens 30 Leute, ab 41m mit einem Katapult. Gegen dich nie mehr als 38 % deiner Einwohner (mindestens 8), unter 12 Leuten ohne Katapult. Ziel wechselt zwischen dir und Mondsteg |
| 45m | Ioshi bietet drei Minuten Waffenruhe während jedes Ascheangriffs auf Mondsteg an; Annahme durch Nichtangreifen |
| 60m | bei `flag(petal)` schickt sie Mondstegs Bogenschützen einmal zu deiner Hilfe |

## Ziel (Gold) `l6.goal`

`gone(mirror) und gone(moon) und gone(reed) und gone(mist) und gone(fly)`. Belohnung 150 000.
Ein von Ioshi gewonnenes Dorf zählt, sobald es wieder bei dir oder leer ist.

- **Gut, etwa 85 min:** Dörfer ab 15m, Sirene bis 45m gebaut. Ihr Lied macht aus den Boten Nachbarn, 20 bis 30 neue Einwohner je Angriff. Mit 28 000 Eindruck und Gunst leeren sich beide Städte ab 42m nebeneinander.
- **Böse, etwa 85 min:** Erdbebenbau bis 45m; mit Opfern lädt er schneller. Er wirkt nicht im feindlichen Einfluss, aber am Rand: Der Spalt trennt Mondsteg vom Ufer und nimmt die Mauer mit. Danach je Stadt 100 Leute. Dörfer durch Furcht, der Bau selbst gibt 3000 Eindruck.

## Nebenaufträge

**q1 Zwei halbe Pläne.** Die Geschwister Anju und Rako haben das Lebenswerk ihrer Mutter geteilt: oben eine Sirene, unten ein Erdbeben, dasselbe Fundament. Sie reden nur noch über Zettel. Nimm eine Hälfte zum Altar. Beide sind erleichtert, dass jemand entscheidet.

**q2 Hauptmann Bo läuft über.** Zwölf Soldaten, die nie gewonnen haben, aber unerreicht schön marschieren. Gut: hereinwinken. Böse: abweisen und mit Schilderungen deiner Größe heimschicken. Das Marschieren hilft ihnen dabei.

**q3 Der Fährplan.** Fährfrau Nuri fährt nur, wenn jemand drüben winkt. Drüben winkt man nur, wenn sie fährt. Gut: das Boot selbst hinübersetzen. Böse: das Boot vor deinen Altar. Jetzt geht der einzige Weg nach Norden an dir vorbei, und du winkst nicht.

**q4 Umi zählt den See.** Mit dem Eimer. Er ist bei drei Millionen und einem Spatz. Gut: Wasser in den See regnen lassen, dann darf er von vorn anfangen; er strahlt. Böse: vier Felsen hinein, bis er überläuft. Was überläuft, gehört dir, sagt Ruß, das sei Seerecht.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l6.q1` | 4m | – | `spawn(relic:planA,Pplan)`, `spawn(relic:planB,Pplan2)` |
| `l6.q1.g` | | `near(relic:planA,altar,12) = 1` | `silver(40000)`, `align(+1)`, `unlock(siren)` ohne Kosten, `remove(relic:planB)` |
| `l6.q1.b` | | `near(relic:planB,altar,12) = 1` | `silver(40000)`, `align(-1)`, `unlock(earthquake)` ohne Kosten, `remove(relic:planA)` |
| `l6.q2` | 18m | – | Gruppe von 12 Soldaten aus Mondsteg wartet mit Fahne, Frist 3m |
| `l6.q2.g` | | `ev(groupJoins{id:bo}) = 1` | `silver(40000)`, `align(+2)`, `favour(moon,20)`, Bo zieht mit ein |
| `l6.q2.b` | | `ev(groupRefused{id:bo}) = 1` | `silver(40000)`, `align(-1)`, `fear(moon,30)`, die zwölf gehen heim; diese Absage erhöht die Schwelle nicht |
| `l6.q3` | 24m | – | Boot liegt an `Pferry1` |
| `l6.q3.g` | | `near(relic:boat,Pferry2,10) = 1` | `silver(40000)`, `align(+1)`, `favour(fly,30)`, `favour(mirror,10)` |
| `l6.q3.b` | | `near(relic:boat,altar,14) = 1` | `silver(40000)`, `align(-1)`, `fear(fly,30)`, `fear(mirror,10)` |
| `l6.q4` | 34m | – | Umi sitzt an `Pcount` |
| `l6.q4.g` | | `ev(miracle{type:water}) @Pcount,30 ≥ 1`; vom Einfluss aus geworfen | `silver(50000)`, `align(+1)`, `favour(moon,15)`, `favour(reed,15)` |
| `l6.q4.b` | | `ev(splash{kind:rock}) @Pcount,40 ≥ 4` | `silver(50000)`, `align(-1)`, `fear(moon,15)`, `fear(reed,15)` |

## Ereignisse

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l6.e1` | 3m | – | Kamera streift den See; kein Ton außer Schritten |
| `l6.e2` | 24m | – | Vorwarnung, `raid(Pash,town,15,sword)`; der See zittert in Ringen |
| `l6.e3g` | erste Sirene | `ev(built{building:siren}) = 1` | `bronze(100000)` (Abschnitt 12), Ioshi hört zu |
| `l6.e3b` | erstes Erdbeben | `ev(built{building:earthquake}) = 1` | `bronze(100000)`, Ioshi schaut auf ihre Vasen |
| `l6.e4` | Ioshi zeigt Risse | `gone(mirror) oder gone(moon)` | Ioshi singt eine Zeile, zum ersten Mal, etwas daneben |
| `l6.e5` | Ascheangriff auf Mondsteg abgewehrt | keine Asche mehr im Umkreis 60, eigener Zug oder Kreatur dabei | `favour(moon,25)` oder bei Gesinnung unter 0 `fear(moon,25)` |

Der Bonus für den ersten Wunderbau gilt einmal in der ganzen Kampagne.

## Versteckt

- **Steinhüpfen:** einen Felsen flach über den See werfen, sodass er drüben landet → `l6.joke1`. Bedingung: Wurf von einem Ufer, `rest` auf dem anderen Ufer mindestens 120 m entfernt.
- **Der Marsch der Zwölf:** Nach `q2.g` marschieren Bos Leute abends um den Platz, die Kreatur hinterher im falschen Takt → `l6.joke2`.
- **Kleinigkeit `k1`, fünf Hühner** (Westufer, 171, 233; das fünfte 199, 199): das fünfte zu den anderen tragen → `l6.k1.g`. Eines der vier mindestens 16 m wegsetzen → `l6.k1.b`. Je 2500 Tribut, Gesinnung ±1.
- **Kleinigkeit `k2`, zwei Laternen** (284, 191 und 315, 194): die dunkle an ihren Mast hängen → `l6.k2.g`. Die brennende mindestens 8 m wegtragen → `l6.k2.b`. Je 2500 Tribut, Gesinnung ±1. Statt mit der Hand abzudecken: Aufhängen versteht man ohne Text.

## Auftakt und Ausklang

**Auftakt** (`l6.in1` bis `in4`): Spiegelbild der Boote im Wasser, dann merkt man, dass es andere Boote sind: graue Segel. **Ausklang** gut: Ioshi singt vom Steg, der See antwortet in Ringen. Böse: Der See spiegelt nur noch deine Stadt; Ioshi hat die Rahmen bestellt.
