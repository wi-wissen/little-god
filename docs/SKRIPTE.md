# Skripte

Ein Land besteht aus zwei Python-Dateien in `src/sim/lands/<id>/`: **`world.py`** sagt, wie das Land aussieht und was darin steht,
**`mission.py`** erzählt die Geschichte. Beide laufen in unserer eigenen Python-Maschine (`src/script`): Variablen, Listen, Wörterbücher,
`if`, `for`, `while`, `def`, `lambda`, f-Strings, `math` und `random` gehen; Klassen, `try` und Dateien nicht.

## Zwei Arten zu fragen

**Außerhalb von Funktionen** wird das Skript nur einmal gelesen. Eine Frage ist dort eine *Bedingung für später*, eine Tat ein *Lohn für
später*. Das Spiel prüft sie von selbst und zeigt den Fortschritt an. Verknüpft wird mit `all_of(…)`, `any_of(…)` und `not`, nicht mit `and` und `or`.

```python
quest("q1", when=after("2m"),
      good=way(people("home") >= 30, give_tribute(5000)),
      evil=way(fear("home") >= 40, give_tribute(5000)))
```

**In Funktionen** mit `@on` oder `@every` läuft alles sofort: Eine Frage ist eine ganze Zahl, eine Tat geschieht. Dort gehen auch `and`, `or`,
`if` und `wait()`.

- **Orte** sind Namen aus `world.py`, Siedlungen, `"altar"`, `"hand"`, Dinge wie `"creature"`, `"relic:name"`, `"who:name"`, `"tag:name"` oder `(x, z)` in Metern. `"home"` ist die eigene Stadt.
- **Zeiten** sind `"40s"`, `"8m"` oder eine Zahl von Sekunden, **Winkel** Grad. Zahlen, die ins Spiel gehen, werden gerundet.
- **Namen der Zeilen:** Aufträge `q1`, `q2` …, Schritte `t1` …, Ziele `goal` und `hold`, Ereignisse beliebig.
- **Texte** immer zweisprachig: `line("mira", de="…", en="…")`. Fehlen sie, nimmt das Spiel die Zeile aus `docs/kampagne/texte.md` (`l<Nummer>.<Zeile>`).
  Eigene Texte stehen in Auftragsbuch, Meldungen und Szenen wie die der Kampagne; ohne Text bleibt die Stelle leer oder zeigt ein allgemeines Wort, nie einen Schlüssel.
  Sätze und Titel der Kampagne (`no=1` bis `8`) lassen sich nicht überschreiben.
- **Flaum rät immer zum Guten, Ruß immer zum Bösen.** `quest()` und `choice()` prüfen das, ebenso die Richtung von `add_alignment()`.
- **`god=`** gibt es bei jeder Frage und Tat außer `set_weather()`: Sie gilt dann für diesen Gott, `"home"` ist seine Stadt, ein Satz erreicht nur ihn. Ohne `god=` geht es um den,
  dessen Auftrag es ist, allein also um den Spieler (Gott 0). `"town:1"` oder `"town:hromm"` ist die Stadt eines anderen Gottes. Fehlt der Gott, ist die Antwort in einer Bedingung 0
  und in einer Funktion ein Fehler. Taten nehmen auch `god="*"`: für alle Menschen am Tisch.

## Mehrere Spieler

**Die Regel: Was dich betrifft, hat jeder für sich. Was die Welt verändert, geschieht einmal.** Wer allein spielt, merkt davon nichts; ein Skript für einen läuft auch zu viert.

- **Für jeden eigen:** Aufträge, Schritte, Ziele, ihre Zähler, Gespräche, allgemeine Sätze und der Lohn. Einer kann `q1` gut lösen, der andere böse oder noch gar nicht.
  Betroffen ist man von Tribut, Gesinnung, Mana, Wachstum, Freischaltungen, Merkern, Zuneigung, Furcht, Waffenruhe, Sätzen, Szenen und Blicken, und von allem mit `"home"`, `"town"`, `"altar"`,
  `"hand"` oder `"creature"` als Ziel: `attack(…, "home", …)` trifft jede Stadt.
- **Einmal in der Welt:** alles Übrige, also `spawn()` an einem Ort, Fundstücke und Figuren, `set_weather()`, fremde Dörfer, eigene Taten (`deed`) und jede Tat mit `god=`. In einem Auftrag
  geschieht es beim Ersten, der so weit ist.
- **Ereignisse** (`event`), die nur Einzelne betreffen, laufen für jeden für sich. Eines, das die Welt verändert, kommt, sobald seine Bedingung für irgendeinen gilt; dann hören es alle, und
  jeder bekommt seinen Anteil.
- **Ende:** `win()` und `lose()` gelten für den, der so weit ist, und seine Verbündeten. Wer gewinnt, beendet das Land für alle; wer im selben Augenblick so weit ist, gewinnt mit. Bleibt nur
  eine Seite übrig, hat sie gewonnen. **`win(god="*")` und `lose(god="*")` gelten für alle Menschen.** Allein bedeutet `win(god=1)`, dass der Spieler verloren hat.
- **Funktionen** laufen einmal. Hat jemand sie mit seiner Tat ausgelöst (`@on("impact")`), geht es um ihn. Sonst (`"start"`, `@every`, `god="*"`) geht es um alle: Sätze und Lohn bekommt jeder,
  Fragen nach `"home"` und `choice()` gelten dem ersten Menschen am Tisch. **Mit `each=True`** (`@on("start", each=True)`, `@every("1m", each=True)`) läuft die Funktion für jeden einmal und
  handelt nur von ihm. Das ist richtig für Gespräche und Entscheidungen; was die Welt verändert, geschähe dort mehrfach. Variablen mit `global` teilen sich alle.
- Spielt ein Computer in Vertretung, laufen die Aufträge des Abwesenden weiter. Stände von früher, in denen nur Gott 0 Aufträge hatte, gehen weiter; die anderen fangen an.

## mission.py: Fragen

| Befehl | Wirkung |
|---|---|
| `people(town)` | Einwohner einer Siedlung |
| `mood(town)` | Stimmung in Prozent, 50 ist gleichgültig |
| `prosperity(town)` | Wohlstand, der andere Dörfer lockt |
| `threshold(town)` | Wohlstand, ab dem das Dorf zu dir kommt |
| `stock(town, goods)` | Vorrat: "food", "wood" oder "ore" |
| `built(town, types, at=, r=)` | Fertige Gebäude dieser Art; town="*" zählt alle |
| `sites(town, types)` | Baustellen dieser Art, die noch nicht fertig sind |
| `gone(town)` | 1, wenn das Dorf dir gehört oder leer ist |
| `owner(town, who)` | 1, wenn das Dorf diesem Gott gehört |
| `disciples(town, job=)` | Jünger, alle oder in einem Beruf |
| `working(town, job)` | Erwachsene, die gerade in diesem Beruf arbeiten, Jünger oder nicht |
| `heard(line)` | Wahr, wenn der Spieler diese Zeile zu Ende gelesen, gehört oder übersprungen hat. Immer mit `any_of(…)` und einer Zeit verbinden, denn ohne Bild meldet es niemand |
| `favour(town)` | Zuneigung eines Dorfs |
| `fear(town)` | Furcht eines Dorfs |
| `homeless()` | Obdachlose im eigenen Volk |
| `hungry()` | Hungrige im eigenen Volk |
| `waiting()` | Leute, die umsonst auf etwas warten |
| `steered(way)` | So weit hat der Spieler die Ansicht von Hand bewegt: `"move"` in Metern, `"turn"` in Grad, `"zoom"` in Prozent näher. Gezählt wird nur, solange ein Schritt danach fragt |
| `watching(place)` | Wahr, wenn der Spieler hinsieht: Die Bildmitte liegt höchstens 25 m vom Ort entfernt |
| `unmanned()` | Baustellen, an denen niemand arbeitet, weil zu viele Leute Waffen tragen |
| `zeal()` | Eifer deiner Betenden in Prozent |
| `near(what, place, metres)` | Wie viele davon so nah am Ort sind, z. B. "creature", "rock", "fire", "relic:name" |
| `held(what)` | 1, solange die Hand es hält |
| `far(place, to)` | Abstand zweier Orte in Metern |
| `height(what)` | Höhe über dem Meer in Metern |
| `there(what)` | 1, solange es das noch gibt |
| `role(role)` | 1, wenn die Kreatur diese Rolle hat |
| `alignment()` | Gesinnung von −100 (böse) bis 100 (gut) |
| `mana()` | Mana des Spielers |
| `tribute()` | Tribut des Spielers in Silber |
| `unlocked(item)` | 1, wenn das freigeschaltet ist |
| `stance(who, stance)` | 1, wenn dieser Gott so zu dir steht: "war", "truce" … |
| `flag(flag)` | Merker, den set_flag() gesetzt hat |
| `raids()` | Angriffe, die gerade unterwegs sind |
| `foes()` | Feindliche Züge im Land |
| `attacked()` | 1, wenn die eigene Stadt angegriffen wird |
| `time()` | Spielzeit in Sekunden |
| `night()` | 1 bei Nacht |
| `since(row)` | Sekunden, seit dieser Auftrag erledigt ist |
| `open_for(row)` | Sekunden, seit dieser Auftrag offen ist |
| `idle()` | Sekunden, seit der Spieler nichts tut |
| `groups()` | Gruppen, die gerade zu dir ziehen |

Nur für Bedingungen:

| Befehl | Wirkung |
|---|---|
| `count(event, at=, r=, …)` | Wie oft das geschehen ist, mit Filtern wie kind="rock" oder flew=120 (mindestens) |
| `total(event, field, …)` | Summe eines Feldes über alle solchen Ereignisse |
| `gained(question)` | Zuwachs, seit die Zeile gilt |
| `after(time)` | Wahr, sobald so viel Spielzeit vorbei ist: "4m" |
| `lasting(condition, time)` | Wahr, wenn es so lange ohne Pause gilt |
| `all_of(…)` | Alle Bedingungen gelten |
| `any_of(…)` | Mindestens eine Bedingung gilt |
| `in_turn(…)` | Eine nach der anderen ist wahr geworden |

`count("impact", kind="rock", at="Pstair", r=8) >= 1` zählt ab dem Moment, in dem die Zeile gilt. Ohne weitere Angaben zählt nur, was der
Spieler tut; `god="*"` zählt alles.

Nur in Funktionen, `done(…)` auch als Bedingung:

| Befehl | Wirkung |
|---|---|
| `done(row)` | Wahr, wenn dieser Auftrag oder dieses Ereignis fertig ist; mit god= für jemand anderen |
| `weather()` | Wetter gerade: "clear", "rain" … (nur in Funktionen) |
| `time_of_day()` | Stunde von 0 bis 23 (nur in Funktionen) |
| `creature()` | Deine Kreatur oder None: .name .species .x .z .growth .role (nur in Funktionen) |
| `town(name)` | Siedlung oder None: .people .mood .food .wood .ore .x .z … (nur in Funktionen) |

## mission.py: Taten

| Befehl | Wirkung |
|---|---|
| `give_tribute(number, kind="silver")` | Schenkt Tribut, auch kind="bronze" |
| `add_alignment(number)` | Gesinnung: mehr ist gut, weniger ist böse |
| `add_mana(number)` | Mehr Mana |
| `unlock(item)` | Schaltet Gebäude oder Fähigkeit frei |
| `unlock_miracle(item)` | Schaltet ein Wunder frei |
| `grow(number)` | Lässt die Kreatur wachsen |
| `set_flag(flag, number=)` | Merkt sich etwas für flag() |
| `add_favour(town, number)` | Mehr oder weniger Zuneigung |
| `add_fear(town, number)` | Mehr oder weniger Furcht |
| `give(town, goods, number)` | Füllt oder leert ein Lager |
| `arrive(town, number, place)` | Neue Leute kommen an diesem Ort an |
| `set_job(who, job)` | Gibt jemandem mit Namen einen Beruf |
| `plead(town, number, tag=)` | So viele kommen und bitten um Aufnahme |
| `settle(who, town)` | Jemand zieht in diese Siedlung |
| `damage(town, types, percent, most=)` | Beschädigt Gebäude um Prozent, höchstens so viele |
| `spawn(what, place, amount=)` | Neu am Ort: "rock", "wood", "fire", "relic:name", "who:name". Bei "fire" ist `amount` die Dauer ("150s"), ein Haus hält gerade so lange |
| `remove(what)` | Nimmt etwas aus der Welt |
| `attack(start, to, number, arm, who=, take=)` | Schickt einen Zug Krieger, wahlweise mit Beute, die sie nehmen |
| `truce(who, time)` | Waffenruhe mit einem Gott |
| `set_stance(who, stance)` | Wie ein Gott zu dir steht |
| `delay_attack(who, time)` | Verschiebt den nächsten Angriff dieses Gottes |
| `set_weather(kind, strength=70, time="3m")` | Wetter für eine Weile, Stärke in Prozent |
| `say(who, de=, en=, of=)` | Jemand spricht; say("l2.e1") nimmt einen Satz der Kampagne. `of="t2"`: Ist dieser Schritt oder Auftrag erledigt, entfällt die Zeile. Das gilt auch bei `scene()` und `react()` |
| `scene(line, at=, of=)` | Spielt alle Zeilen, die mit diesem Namen beginnen (`l1.return` → `l1.return1`, `l1.return2` …), mit at an diesem Ort. Abschied und Ende halten das Spiel an, jedes andere Gespräch läuft daneben |
| `chime()` | Der helle Ton zwischen einem Gott und dem, der zu ihm betet. Nur er hört ihn, seine Hand und die Brust seiner Kreatur leuchten kurz auf |
| `keep(what)` | Ab jetzt bringt das Meer dieses Ding dorthin zurück, wo es zuletzt an Land abgesetzt wurde |
| `react(line, of=)` | Eine Zeile zu dem, was die Hand gerade tut: Sie kommt vor allem, was noch wartet. Ist es die Zeile eines Wegs (`l1.q1.g`), wiederholt der Weg sie am Ende nicht |
| `look_at(place)` | Lenkt den Blick dorthin |
| `win()` | Das Land ist gewonnen, mit god="*" für alle Spieler |
| `lose()` | Das Land ist verloren, mit god="*" für alle Spieler |
| `ending()` | Das Ende der Kampagne |
| `deed(name, …)` | Eigene Tat eines Landes, in JavaScript geschrieben |

Diese Taten für `trifle()` kennt jedes Land. Wer darin mitspielt, gehört zu keiner Stadt, wird nie hungrig und ändert am Zufall des Landes nichts.

| Tat | Wirkung |
|---|---|
| `deed("extra", name, alter, 0 oder 1, "seek", ort, ort …)` | Eine Figur (1: weiblich) steht am ersten Ort und tut dies: `hide` duckt sich, `seek` geht suchend von Ort zu Ort, `romp` rennt herum und setzt sich dann, `quarrel` schimpft auf den nächsten Ort ein, `scold` droht dorthin, `paint` steht vor einer Staffelei, `wave` winkt, `stroll` geht immer weiter von Ort zu Ort, `stand`, `sit`, `doze`, `freeze` |
| `deed("turn", name, "romp", ort …)` | Ab jetzt tut sie das |
| `deed("perch", name, ort, 295)` | Ein Schaf steht so viele Zentimeter über dem Ort, bis die Hand es nimmt; mit 0 grast es dort |
| `deed("roof", ort, 295, "zeile")` | Tiere, die dort abgesetzt werden, stehen oben; beim zweiten ist die genannte Zeile erledigt |
| `deed("snow", "relic:snowball", ort, 122, "klein", "groß")` | Oberhalb losgelassen rollt der Schneeball zum Ort, wird größer und bleibt davor liegen: Zeile „groß“. Klein hingetragen liegt er so viele Zentimeter über dem Ort: Zeile „klein“. Läuft bei jedem Absetzen (`again=0.1`) |
| `deed("pile", ort, "relic:stone1", …)` | Diese Steine liegen dort aufeinander, der erste unten |
| `deed("stack", ort, 6, "fertig", "gefallen")` | Dort abgesetzte Steine kommen obenauf, bei so vielen ist „fertig“ erledigt. Wer einen unter anderen herauszieht, lässt sie fallen: „gefallen“ |
| `deed("mount", "relic:lantern", ort, 172, "zeile", 1)` | Höchstens 3,6 m neben dem Ort abgesetzt hängt oder liegt das Ding dort, so viele Zentimeter hoch, im Zustand 1; die Zeile ist erledigt |
| `deed("stage", "relic:lantern", 0)` | Ein anderes Aussehen, zum Beispiel eine Laterne ohne Licht |
| `deed("load", "relic:skiff", name, "zeile")` | Das Ding liegt auf dem Kopf der Figur und geht mit, bis die Hand eines von beiden nimmt. Mit einer Zeile nur, wenn die Hand es dort wieder abgesetzt hat |
| `deed("swing", "relic:swing", ort, 62, "sanft", "wild")` | Die Schaukel kehrt immer zu ihrem Balken zurück: nahebei losgelassen Zeile „sanft“, geworfen Zeile „wild“. Läuft dauernd (`again=0.1`) |

## mission.py: Ablauf

| Befehl | Wirkung |
|---|---|
| `objective(id, condition, Tat …, when=, at=, title=, line=)` | Hauptziel: "goal" oder "hold" |
| `quest(id, Tat …, when=, good=, evil=, until=, at=, title=, ask=)` | Auftrag q1, q2 … mit einem guten und einem bösen Weg |
| `trifle(id, Tat …, when=, good=, evil=)` | Versteckte Kleinigkeit k1, k2 …: wie ein Auftrag, nur steht sie in keinem Buch, und niemand kündigt sie an. Der Satz danach ist die `line` des Weges |
| `way(condition, Tat …, when=, at=, to=, advice=, line=, neutral=)` | Ein Weg: was zu tun ist, dann der Lohn; für gut rät flaum, für böse russ. `when`: Nur solange das gilt, wird er vorgeschlagen und zählt er. `to`: dorthin zeigt der Pfeil, sobald das Ding aus `at` in der Hand ist. `neutral=True`: weder gut noch böse, bewegt keine Gesinnung und zählt für keinen Ratgeber |
| `step(id, condition, Tat …, when=, at=, title=, line=, tip=, praise=, to=, stuck=, until=, skip=)` | Schritt t1, t2 … einer Einführung. `to`: dorthin zeigt der Pfeil, sobald das Ding aus `at` in der Hand ist. `stuck`: Der Tipp kommt nur, solange das gilt. `skip=True`: Der Spieler darf ihn überspringen, zusammen mit allen anderen dieser Art |
| `event(id, condition, Tat …, when=, until=, again=, at=, line=)` | Etwas geschieht, sobald die Bedingung gilt |
| `hint(id, at=, tip=)` | Wohin der Pfeil zeigt und was der Tipp sagt |
| `line(who, de=, en=)` | Ein Satz in beiden Sprachen |
| `text(de=, en=)` | Ein Text ohne Sprecher, z. B. für title= |
| `intro(line …)` | Szene am Anfang |
| `outro(good=, evil=, middle=)` | Szenen am Ende: gut oder böse, wenn mindestens drei von vier gelösten Aufträgen so ausgingen, sonst nach Gesinnung |
| `@on(event, at=, r=, …)` | Diese Funktion läuft bei jedem solchen Ereignis; "start" läuft einmal; each=True: für jeden Spieler |
| `@every(time)` | Diese Funktion läuft immer wieder; each=True: für jeden Spieler |
| `wait(time)` | Wartet, das Spiel läuft weiter |
| `wait_until(lambda: …, timeout=)` | Wartet, bis es wahr ist; False, wenn die Zeit um ist |
| `choice(good=, evil=, timeout=)` | Wartet, was der Spieler zuerst tut: "good" oder "evil" |

## world.py

`BALANCE` enthält die Zahlen aus `src/sim/data/lands/<id>.js`. Was die Welt füllt, steht in Funktionen mit `@build`.

| Befehl | Wirkung |
|---|---|
| `land(no=, style=, seed=, snow=)` | Nummer, Aussehen, Zufallszahl und Schneegrenze |
| `place(name, x, z)` | Gibt einem Ort einen Namen: .x .z |
| `view(where)` | Worauf die Kamera am Anfang blickt |
| `volcano(where, vents=, lanes=, dry=)` | Vulkan mit Schloten und Lavabahnen {"ost": [Punkte]}; dry=True ohne Ascheregen |
| `atmosphere(ash=, vents=)` | Nur fürs Auge: Asche in der Luft und dampfende Stellen [(Ort, Stärke)], je 0 bis 1; als drittes die Zeile, mit der der Dampf aufhört |
| `prop(type, where, angle=, since=, until=)` | Ding, das nur zu sehen ist, z. B. "boat"; `since` und `until` nennen die Zeile, mit der es erscheint und verschwindet |

Formen des Geländes, in der Reihenfolge des Skripts:

| Befehl | Wirkung |
|---|---|
| `island(where, r=, h=, fray=, beach=)` | Land im Meer |
| `hills(h=, cell=)` | Sanfte Hügel überall |
| `rolling(h=, long=, knoll=, cell=, dell=)` | Land in zwei Wellen: lange Rücken (Höhe h, Abstand long) mit Kuppen (knoll, cell) und Bachmulden (Tiefe dell) |
| `massif(where, r=, h=, cell=, rough=)` | Zerklüfteter Berg oder Bergkette mit Gipfeln, Sätteln und Geröllfuß |
| `valley(where, r=, depth=, edge=, fray=)` | Tal entlang von Punkten, senkt das Land um depth |
| `dunes(where, r=, h=, gap=, edge=, fray=)` | Dünen, h hoch, gap voneinander entfernt |
| `terrace(where, r=, step=, edge=, fray=)` | Hänge werden zu weichen Stufen, je step hoch |
| `flow(where, r=, h=, edge=, fray=)` | erstarrte Lavazunge entlang von Punkten |
| `ledges(step=, force=)` | Bricht steile Hänge in Absätze und Wände, step Meter hoch |
| `erode(steps=, force=, creep=)` | Regen gräbt Rinnen in alles, was davor steht. Danach Städte, Wege und Ufer setzen. steps bis 30, force und creep in Promille |
| `plateau(where, r=, y=, edge=, fray=, cell=)` | Ebene auf fester Höhe; where kann auch ein Weg aus Punkten sein |
| `mountain(where, r=, h=, cell=, rough=)` | Berg |
| `ridge(where, r=, h=, cell=, rough=)` | Bergkamm entlang von Punkten |
| `cliff(where, r=, h=, edge=, fray=, cell=)` | Steilwand |
| `bay(where, r=, depth=, edge=, fray=, cell=)` | Bucht |
| `lake(where, r=, depth=, edge=, fray=, cell=)` | See |
| `river(where, r=, depth=, edge=, fray=, cell=)` | Fluss entlang von Punkten |

In `@build`:

| Befehl | Wirkung |
|---|---|
| `@build, @build(story=True)` | Diese Funktion füllt jede neue Welt; mit story=True nur in der Kampagne |
| `player()` | Der Gott des Spielers mit allem, was er mitbringt |
| `flag(flag)` | Merker, den der Spieler aus früheren Ländern mitbringt, sonst 0 |
| `rival_god(name, people, mind, skill=, unlocked=)` | Ein gegnerischer Gott; mind=None: nur die Geschichte bewegt ihn |
| `town(name, where, god=, people=, village=, threshold=, altar=, food=, wood=, ore=, buildings=)` | Siedlung; buildings=[("house", x, z, Winkel)] vom Zentrum aus, am Ende auch {"storeys": 3} oder {"ripe": 40} |
| `building(town, type, where, angle=, width=, depth=, tag=)` | Ein einzelnes Gebäude; tag gibt ihm einen Namen |
| `wall(town, points, gate=, type=)` | Mauer entlang von Punkten |
| `villagers(town, number, at=, age=)` | Leute vor dem Zentrum oder an den Orten at=[…]; dort auch mit age= in Jahren, für Kinder |
| `person(name, town, where, age=, sex=)` | Eine benannte Figur stirbt nie. Mit `town=None` bleibt sie Gast. Für `"flaum"` und `"russ"` hat der [Auftritt in der Welt](vorgehen/fernstufen.md#flaum-und-ruß-in-einer-mission) Vorrang vor Hand und Schulter. |
| `creature(where, growth=, tied=, god=, species=, name=, muscle=, stay=)` | Die Kreatur des Spielers, Wachstum in Prozent; mit god= die eines Gegners |
| `army(town, arm, number, where, level=, angle=)` | Ein Zug Krieger |
| `road(points)` | Gepflasterte Straße entlang von Punkten, von Anfang an da; erst nach den Orten aufrufen. Bäume und Felsen darauf verschwinden |
| `relic(name, where)` | Ein Fundstück, das die Hand tragen kann |
| `herd(kind, where, number)` | Schafe ("sheep") oder Rehe ("deer") |
| `rock(where, size=, name=, ore=, toy=)` | Ein Fels, 1 ist die übliche Größe; mit name= darf ihn die Hand überall heben, mit ore=False enthält er kein Erz und niemand holt ihn ab, mit toy=False rührt ihn keine Kreatur an (Steine, deren Wegräumen ein Auftrag ist) |
| `rocks(where, r, number, size=, spacing=, free=)` | Viele Felsen |
| `tree(where, species=, size=)` | Ein Baum, 1 ist ausgewachsen |
| `forest(where, r, number, species=, size=, spacing=, free=)` | Viele Bäume; free=[(Ort, Radius)] bleibt leer |
| `fire(where)` | Feuer am Boden |

## Drei Beispiele

**1. Ein Auftrag mit zwei Wegen**

```python
quest("q1", spawn("wood", (270, 262), 300), when=after("1m"),
      title=text(de="Das Fest", en="The feast"),
      ask=line("mira", de="Dürfen wir feiern?", en="May we have a feast?"),
      good=way(near("creature", "home", 25) == 1, give_tribute(5000), add_alignment(1),
               advice=line("flaum", de="Schick deine Kreatur zum Tanzen.", en="Send your creature to dance.")),
      evil=way(count("impact", kind="rock", at="home", r=30) >= 1, give_tribute(5000), add_alignment(-1),
               advice=line("russ", de="Ein Fels, und Ruhe ist.", en="One rock, and it is quiet.")))
```

**2. Etwas geschieht immer wieder**

```python
@every("5m")
def storm():
    if night() and weather() == "clear":
        say("oda", de="Es riecht nach Regen.", en="It smells of rain.")
        wait("20s")
        set_weather("rain", strength=80, time="3m")
```

**3. Eine Entscheidung im Gespräch**

```python
@on("start", each=True)
def stranger():
    wait("30s")
    say("bero", de="Fremde stehen am Tor. Sie haben Hunger.", en="Strangers are at the gate. They are hungry.")
    before = stock("home", "food")
    answer = choice(
        good=(lambda: stock("home", "food") >= before + 200, line("flaum", de="Füll den Speicher.", en="Fill the store.")),
        evil=(lambda: fear("home") >= 20, line("russ", de="Jag ihnen Angst ein.", en="Frighten them.")),
        timeout="4m")
    if answer == "good":
        arrive("home", 4, "home")
        add_alignment(2)
    elif answer == "evil":
        add_alignment(-2)
```

## Neues Land, umgestelltes Land

1. `src/sim/lands/<id>/world.py`, `mission.py` und `index.js`: `export default scriptLand('<id>', { balance, acts, more })`. `acts` sind eigene Taten in
   JavaScript (`deed("name", …)`), `more` Felder, für die es noch keinen Befehl gibt. Dann den Import in `lands/index.js` ändern.
2. Nach Änderungen an den Skripten oder der Zielmaschine: vorher `node scripts/same.mjs record <Ordner>`, danach `check`. Die Zeilen eines Landes
   vergleicht `sameTable()` aus `tests/sim/scripting/helper.js`; Bedingungen für Tests baut `tests/sim/conditions.js`. In `world.py` zählt die Reihenfolge der Befehle, denn sie bestimmt Zufall und Nummern.
3. Fehler nennen Datei und Zeile; `checkTable()` findet unbekannte Orte, Siedlungen und fehlende Sätze.

## Wie es zusammenhängt

Bedingungen und Taten sind einfache Daten, gebaut von `src/sim/systems/goals/tree.js`: `{ t: 'cmp', op: '>=', a: { t: 'fn', name: 'people', args: ['home'] }, b: { t: 'num', v: 30 } }`
und `{ name: 'give', args: ['home', 'wood', '50'], god: 1 }`. Eine zweite Schreibweise gibt es nicht; auch die allgemeinen Zeilen (`src/sim/data/anylines.js`) sind so gebaut.
`goals/rows.js` macht daraus die Zeilen der Zielmaschine und nummeriert die Zähler.

**Fehler und print() lesen:** `reportOf(sim)` (`src/sim/scripting/report.js`) nennt Fehler und Ausgaben mit ihrem Takt, `scriptReport(report, lang)` (`src/i18n`) macht Sätze
daraus: `{ tick, kind: 'error' | 'print', line, title, text }`. Jeder Fehler ist auch ein Ereignis `scriptError`. Kann ein Land nicht gelesen werden, wirft `buildLand()` einen
`LandError`; `scriptErrorText(e)` versteht ihn, und die vorige Fassung des Landes behält ihre Texte.

**Stolpert eine Geschichte im Spiel,** endet nur die betroffene Funktion. Der Spieler erfährt es je Fehler einmal in einer ruhigen Meldung (`src/game/stumble.js`). In einer Welt, die gerade aus
dem Editor ausprobiert wird, stehen dazu Zeile und Fehlertext da und ein Knopf, der zurück zu dieser Zeile führt (`src/ui/editor/Stumble.vue`).

## Grenzen

Ein Skript erreicht nur diese Befehle: kein Netz, keine Dateien, keine Seite. Alle Skripte eines Landes teilen sich je Takt ein festes Budget
(`src/sim/data/scripts.js`); was nicht fertig wird, läuft im nächsten Takt weiter. Nach einem Fehler endet nur die betroffene Funktion.

Weitere Grenzen, damit auch eine fremde Welt das Spiel nicht anhalten oder füllen kann (Zahlen in derselben Datei): 400 Zeilen, 1000 Taten und 4000 Teile von
Bedingungen je Land (ein `near()` zählt je 5 m Umkreis einmal), 1 000 000 Waren je Befehl, 60 Leute je Befehl und 3000 im Land, 12 000 Dinge im Land, 500 Merker,
60 Funktionen zugleich. Was viel kopiert, vergleicht oder schreibt, kostet entsprechend mehr vom Budget. `constructor`, `toString` und ähnliche Wörter sind keine Namen für Zeilen.

**Nachmessen:** `node scripts/script-cost.mjs <Ordner von same.mjs>` misst Skripte im größten Land (gemessen: im Mittel 0,03 ms je Takt, ein Skript, das sein ganzes Budget
verbraucht, 0,17 ms). `node scripts/twins.mjs banks table browser` spielt dieselben Befehle in zwei Prozessen und in Chromium nach und vergleicht die Prüfsummen.

## Spielstände und neue Fassungen

Variablen und wartende Funktionen stehen im Spielstand und im Hash. Wird `mission.py` später geändert, geht ein laufendes Spiel weiter:

- **Gleiches Programm** (nur Kommentare, Leerzeilen oder der Wortlaut von Spielertexten sind anders): Alles läuft genau dort weiter, mit den neuen
  Texten. Sätze, die schon in einer Variablen liegen, behalten ihren alten Wortlaut.
- **Anderes Programm:** Welt, Aufträge und Merker (`set_flag()`) bleiben. Laufende Funktionen und offene `choice()` enden, `@every` zählt von vorn, `@on("start")` kommt nicht noch
  einmal. Einfache Variablen (Zahl, Text, wahr/falsch, None), die eine Funktion mit `global` ändert, behalten ihren Wert, wenn es sie noch gibt und die
  Art passt; Konstanten und Listen kommen aus der neuen Fassung. Was sicher erhalten bleiben soll, gehört also in `set_flag()`.
- **Aufträge und Ereignisse** (auch in Ländern ohne Funktionen): Was es nicht mehr gibt, fällt weg; Neues wartet auf seine Reihe. Zähler bleiben, wenn sie noch dasselbe zählen, auch bei
  geänderter Grenze; sonst beginnen sie neu.
- Bei Änderungen meldet das Ereignis `scriptUpdated` dem Spieler die neue Fassung. Nur beschädigte Spielstände werden abgelehnt.
