# Land 5: Blütenküste (`blossom`)

*Mira ist 18. Alles hier ist wunderschön, solange man von vorne schaut.* Zieldauer 80 min. Gegner: Ioshi.

## Karte

Langgestreckte Küste von West nach Ost, Land um (256, 260), Radius 230, Süden zerlappt mit drei Buchten (170, 450), (290, 480), (400, 440). Sanfte Hügel bis 10 m, im Norden ein Höhenzug (180, 60) – (340, 70), 24 m.
Lichte Haine statt Wald: Kirschen (Eichenart, rosa Laub) (190, 200) r 34, 30; (250, 170) r 26, 24; (330, 320) r 30, 30; Zypressen (80, 200) r 30, 40; Eichen (90, 390) r 36, 55. Erz: (210, 90) 8 Felsen, (60, 290) 6, (420, 100) 6.

| Ort | x, z | was |
|---|---|---|
| `town` | 110, 300 | 36 Menschen |
| `silk` Seidenhafen | 400, 250 | Ioshis Stadt am Meer, 90 Menschen, Schwelle **36 000**, 294 m, niedrige Ziermauer |
| `cherry` Kirschgrund | 250, 130 | Dorf, 24 Menschen, **12 000**, 220 m |
| `tea` Teehügel | 270, 400 | Dorf auf 8 m, 26 Menschen, **15 000**, 189 m |
| `Pback` | 362, 196 | Rückseite von Seidenhafen, 10 junge Bäume als Sichtschutz |
| `Pstage` | 300, 290 | Platz vor der Freilichtbühne (Requisit `stage`) zwischen den Städten |
| `Pspit` | 236, 152 | bei der Kirschkernbahn (Requisit `lane`) |
| `Pshrine` | 418, 258 | Ioshis Schrein |

**Start:** 36 Menschen, Zentrum, Altar, Gehege, 4 Villen, 2 Felder, 1 Töpfermarkt, Nahrung 4000, Holz 8000, Erz 2500. Erzvorrat **12 000**.

**Neu:** Wettstreit um Eindruck in beide Richtungen, Theater, Landhaus und Herrenhaus im Angebot, Feuer (Tribut 60 000).

## Ioshi: prächtig, eitel

Sie führt keinen Krieg, sie bekommt recht. Ihr Eindruck startet bei 9000 und wächst nach Plan auf 14 000 (30m) und 22 000 (60m).

| Zeit | Verhalten |
|---|---|
| 0m | begutachtet deine Hütten |
| 12m und dann alle 10m | „Kritik“: Sie schickt den Löwen Vorzüglich als Unterhalter an deinen Rand; Laune der Nachbarn sinkt, wenn du dort keine 3 Schmuckbauten hast |
| 25m | Teehügel wechselt zu ihr, wenn dein Eindruck dort unter ihrem liegt |
| 40m | dasselbe mit Kirschgrund |
| ab 20m | Überschreitet ihr Eindruck deinen um das Doppelte, fragt je Tag eine kleine Gruppe von dir bei ihr an (höchstens 5) |
| Krieg | Greifst du an, stellt sie 40 Bogenschützen auf und lädt Zuschauer ein. Von sich aus schickt sie erst ab 45m Züge von 15 bis 20 |

## Ziel (Gold) `l5.goal`

`gone(silk)`. Belohnung 150 000. Bekehrte Dörfer sind freiwillig; `bronze(15000)`, wenn beide bei dir sind.

- **Gut, etwa 80 min:** Vielfalt schlägt Menge: Tempel, Bad, Amphitheater, Landhäuser zwischen vorhandenen Kirschbäumen. Teehügel und Kirschgrund bis 35m. Mit Gunst 60 sinkt Seidenhafen auf rund 27 000, die Leerung braucht etwa 45 min ab 35m.
- **Böse, etwa 80 min:** groß und kalt: drei Wolkenkratzer in einer Achse, Strafpfähle als Allee, darunter das Waffenhaus. Entweder Furcht bis Schwelle 23 000 oder ab 50m mit 120 Leuten durch die Ziermauer. Die Stadt bleibt unversehrt, man will sie ja besitzen.

## Nebenaufträge

**q1 Die Rückseiten.** Hinter Seidenhafen ist nichts gestrichen. Maler Kio bessert nachts heimlich nach und schämt sich. Gut: sechs weitere Bäume davorpflanzen, dann hat er Zeit. Böse: die Bäume weg. Die Küste lernt an einem Vormittag, wie Rückseiten aussehen.

**q2 Ein Stück ohne Schluss.** Das Wandertheater spielt seit vier Stunden, weil niemand den letzten Akt geschrieben hat. Gut: die Kreatur tanzt auf der Bühne, Vorhang. Böse: zwei Felsen neben die Bühne. Der Donner war überwältigend, sagt die Kritik.

**q3 Das Blütenblatt.** Ioshi trägt seit drei Jahren ein welkes Blütenblatt im Haar, und keiner wagt es ihr zu sagen. Der Handspiegel ist verschwunden, er liegt am Strand (380, 330). Gut: zu ihrem Schrein. Sie lacht, laut und ein bisschen schief. Böse: an deinen Altar, wo er deine Stadt verdoppelt.

**q4 Kernweitspucken.** In Kirschgrund ist der liebste Sport verboten, weil er nicht elegant ist. Gut: eine Wiese als Platz dafür. Böse: selbst antreten und einen Felsen spucken, also werfen. Der Rekord steht seitdem.

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l5.q1` | 8m | – | Kio winkt von der Leiter; Zählung der Bäume beginnt |
| `l5.q1.g` | | `near(tree,Pback,22) ≥ 16` | `silver(40000)`, `align(+1)`, `favour(silk,20)` |
| `l5.q1.b` | | `near(tree,Pback,22) ≤ 2` | `silver(40000)`, `align(-1)`, `fear(silk,20)`, Eindruck Ioshis −10 % für 20m |
| `l5.q2` | 16m | – | Truppe auf `Pstage`, alle gähnen |
| `l5.q2.g` | | `ev(creatureDeed{deed:dance}) @Pstage,16 ≥ 1` | `silver(40000)`, `align(+1)`, `favour(silk,15)`, `favour(tea,15)` |
| `l5.q2.b` | | `ev(impact{kind:rock}) @Pstage,20 ≥ 2`, niemand verletzt | `silver(40000)`, `align(-1)`, `fear(silk,15)`, `fear(tea,15)` |
| `l5.q3` | 26m | – | `spawn(relic:mirror,(380,330))` |
| `l5.q3.g` | | `near(relic:mirror,Pshrine,10) = 1` | `silver(40000)`, `align(+1)`, `favour(silk,30)`, `flag(petal)` |
| `l5.q3.b` | | `near(relic:mirror,altar,10) = 1` | `silver(40000)`, `align(-1)`, `fear(silk,15)`, eigener Eindruck +1500 in diesem Land |
| `l5.q4` | 32m oder erste Gruppe aus Kirschgrund, Kirschgrund bewohnt | – | drei alte Damen, eine Schale Kirschen |
| `l5.q4.g` | | `built(town,meadow)@Pspit,40 ≥ 1` oder Kreatur in Rolle Unterhalter `near(creature,Pspit,14) for 60s` | `silver(40000)`, `align(+1)`, `favour(cherry,30)` |
| `l5.q4.b` | | Fels aus `Pspit,12` geworfen, `ev(rest{kind:rock})` mindestens 120 m entfernt | `silver(40000)`, `align(-1)`, `fear(cherry,30)` |

Ohne Einfluss am Ort ist bei q4 die Kreatur der Weg. Für den Wurf liegen drei handliche Felsen an der Bahn; ab 15 m Entfernung zählen nur geworfene.

## Ereignisse

| id | Auslöser | Bedingung | Wirkung |
|---|---|---|---|
| `l5.e1` | 2m | – | `look(silk)`, zwei Eindruckzahlen erscheinen nebeneinander |
| `l5.e2` | 12m | – | Vorzüglich posiert an deiner Grenze |
| `l5.e3` | Dorf wechselt zu Ioshi | – | Zeile |
| `l5.e4` | überholt | `impress(town) > impress(silk)` | `bronze(15000)`, Ioshi sagt den Nachmittag ab |
| `l5.e5` | 45m | – | Ioshis Galerie: Bild Tezcas ohne Hand (Hinweis, nur Zeile) |

## Versteckt

- **Haltungsnoten:** Deine Kreatur neben Vorzüglich, beide 20s ruhig (`near(creature,Vorzüglich,12) for 20s`) → `l5.joke1`; die Leute halten Zahlentafeln hoch.
- **Oda verkauft:** Nach 30m steht vor Odas Ofen eine Schlange aus Seidingern (`l5.joke2`), Ioshis Stadt verliert 1 Laune, du gewinnst 200 Nahrung.

- **Kleinigkeit `k1`, der Maler** (200, 355): seinen Baum kurz anheben und höchstens 6 m daneben wieder absetzen → `l5.k1.g`. Mindestens 12 m weiter weg → `l5.k1.b`. Je 2500 Tribut, Gesinnung ±1.
- **Kleinigkeit `k2`, Turm aus flachen Steinen** (66, 238): die zwei losen Steine obenauf legen → `l5.k2.g`. Einen unter den anderen herausziehen → `l5.k2.b`. Je 2500 Tribut, Gesinnung ±1.
- **Flaschenpost:** Wer sie in Land 1 ins Meer zurückgeworfen hat, findet sie hier am Ufer (72, 368) wieder. Beim Anheben → `l5.bottle`, ohne Lohn.

## Auftakt und Ausklang

**Auftakt** (`l5.in1` bis `in6`): Ein Vorhang aus Blütenblättern geht auf, dahinter die perfekte Stadt; die Kamera fährt einen Meter zu weit und zeigt rohe Bretter. **Ausklang** gut: Ioshi lässt eine Rückseite unbemalt und stellt den Stuhl davor. Böse: Seidenhafen wird schwarz lackiert; es steht der Stadt ausgezeichnet, und Ioshi weiß es.
