# Spielregeln

Little God ist von Black & White 2 inspiriert. Dateien, Programmcode, Texte, Bilder und Töne des Originals sind nicht enthalten.

Einheiten: 1 Takt = 100 ms, 1 Tag = 8 min, Entfernungen in m, Eindruck in Anzeigepunkten.

## 1. Ziel und Sieg

Ein Land ist gewonnen, wenn keine gegnerische Stadt mehr besteht, auf zwei Wegen, auch gemischt:

- **Bekehren:** Übersteigt dein Eindruck die Schwelle einer Stadt, ziehen ihre Menschen zu dir. Eine leere Stadt zählt als besiegt, bleibt
  aber neutral stehen; ein leeres Dorf verschwindet. Ein Land lässt sich ganz ohne Krieg gewinnen.
- **Erobern:** Das Zentrum einer Stadt fällt nur an ein Heer. Dann gehört sie dir samt Gebäuden und Bewohnern.

Verloren ist ein Land, wenn das eigene Zentrum fällt oder kein Bewohner mehr lebt.

## 2. Die Hand

- Greift Menschen, Bäume, Felsen, Haufen, Tiere, wirft sie, gießt Rohstoffe aus, streichelt, ruft und hält die Kreatur fest (Abschnitt 11). Schnellere Bewegung
  wirft weiter, spätes Loslassen höher. Schütteln bricht ab.
- Halten über Feld, Baum, Erzfels oder Haufen saugt Rohstoffe auf. Trägt bis 3000 Einheiten, 600 je Sekunde.
- Direkt in eine Baustelle gießen ist schnell, verschwendet aber 20 %.
- Wasser wirkt auf kleiner Fläche stark; bewegt man die Hand beim Gießen, wird die Fläche größer: Radius 5 bis 12 m über 20 m Weg.
- Ist das Land gewonnen, reicht die Hand überallhin.
- **Außerhalb des Einflusses** kann sie nicht ernten, keine Jünger machen und nicht zaubern. Sie wirkt dort noch kurz weiter, je mehr Beter,
  desto länger: 3 s, +1 s je 10 Beter. Was sie trägt, darf man hinauswerfen. An Orten offener Aufträge wirkt sie im Umkreis von 30 m ohne Frist, auch mit Regen (KAMPAGNE.md R13).
- Kaufbar: Mehrfachgriff 15 000 (bis 6 Menschen oder Bäume, 4 Felsen), Geisterhand (stößt Dinge an, bis 7 m/s, nur im Einfluss) 20 000, Zeichen malen 15 000.
- Sturzschaden ab 8 m/s: `(v − 8) × 8` von 100 Leben. Der Spieler kann die Tageszeit jederzeit verstellen.
  Die Uhr läuft nur vorwärts, Alter, Wachstum und Hunger folgen der echten Zeit. Eine übersprungene Nacht schlafen Volk und Kreatur am Tag nach,
  in einer geschenkten Nacht wächst und heilt die Kreatur nicht schneller.
- Ernten kann die Hand reife Felder der eigenen Stadt, Bäume ab der Größe, die Förster fällen, und Erzfels, nur im eigenen Einfluss ohne Nachfrist.

**Jünger**: Einen Erwachsenen absetzen macht ihn dauerhaft zuständig. Schütteln oder am Zentrum absetzen entlässt ihn.

| Jünger | Absetzen bei | Tut |
|---|---|---|
| Baumeister | Baustelle, beschädigtes Haus | baut, repariert |
| Bauer | Feld | erntet Nahrung |
| Förster | Baum | fällt und pflanzt nach |
| Bergmann | Mine, Erzfels | holt Erz |
| Beter | Altar, Wunderbau | erzeugt Mana |
| Familiengründer | Person, mit der er eine Familie gründen soll | Nachwuchs |
| Veredler | Kornspeicher, Sägewerk, Schmelze | steigert den Ertrag |

Alle anderen wählen selbst Arbeit nach dem größten Mangel, mit 60 % Leistung.

## 3. Einfluss

- Grenze um die Stadt. Ihre Grundgröße folgt der Bevölkerung, Gebäude schieben zusätzlich, eroberte Städte kommen dazu.
- Zentrum: `45 + 3 × √Einwohner`. Jedes Gebäude trägt einen Kreis mit seinem **Einflusswert** (Tabelle in 6), unabhängig vom Eindruck
  (Hütte 10, Sägewerk 30, Tempel 55, Sirene 120). Es gilt die Vereinigung aller Kreise.
- Am Rand entsteht so eine Ausbuchtung, im Inneren kaum Zuwachs. Mauern darf man als Einziges auch draußen bauen.

## 4. Rohstoffe

Nahrung, Holz, Erz; Erz ist endlich. Mengen passend zu den Baukosten und der Traglast von 150.

| Rohstoff | Quelle | je Jünger und Tag | Hinweise |
|---|---|---|---|
| Nahrung | Feld | 120 | am Fluss und auf fruchtbarem Boden mehr, beim Setzen farbig gezeigt; reift in ½ Tag |
| Holz | Baum mit 200–600 | 450 | Wasser und Wildwuchs fördern das Wachstum und lassen neue Bäume entstehen |
| Erz | Mine, Fels mit 600 | 300 | Vorrat je Land verschieden |

- Lager und Zentrum fassen je 20 000 je Rohstoff.
- Kornspeicher, Sägewerk, Schmelze: je +25 %, je Veredler +3 %, weitere gleiche wirken halb.
- Jeder isst 10 Nahrung am Tag, Soldaten doppelt. Ohne Essen erst krank, dann Hungertod: nach 2 Tagen −10 Leben je Tag.

## 5. Menschen

- **Ein Lebensjahr dauert 120 s**. Erwachsen mit 18, Ruhestand mit 80, Tod mit 90: also 4,5, 20 und 22,5 Tage. Kinder und Alte arbeiten nicht.
  Wer glücklich ist (Zufriedenheit über 75), lebt je Tag ein Jahr länger, höchstens 10; wer neben Strafpfahl, Gefängnis oder Folterhöhle wohnt oder unter 35 liegt, zwei Jahre kürzer, höchstens 15.
- **Wachstum** braucht freien Wohnraum und Schlaf. Familiengründer, Kinderhaus und Fruchtbarkeitsstatue beschleunigen. Ein Kind je Paar
  und 1,9 Tage, Familiengründer doppelt, Kinderhaus +50 %, Schenke +20 % (seltener als früher 1,5, seit neue Häuser sich sofort füllen: Kinder essen und wohnen, arbeiten aber erst nach 36 min). Neben einem Kinderhaus werden Kinder 1,5-mal so schnell groß. Ohne Kinderhaus laufen Kinder den Eltern nach und bremsen sie.
- **Bedürfnisse** 0–100: Nahrung, Schlaf/Wohnraum, Vergnügen, Pflege, Glaube. Am Zentrum sieht man Bedürfnisse, Rohstoffmangel
  und ein drehendes Gebäude: den größten **Bauwunsch**, den man direkt herausziehen kann.
- **Zufriedenheit** 0–100 = Bedürfnisse (Nahrung und Wohnraum 3-fach) + Umfeld. Werte des Umfelds × 10 = Punkte.
- Kennwerte der Stadt: Zufriedenheit, Leistung, Eindruck, Sicherheit, Geburten, Mana, Platz. Sicherheit 0–100: geschlossener Mauerring 40, Tor darin 10,
  offene Mauer höchstens 15, Soldaten höchstens 50 (150 je 1000 Einwohner geben die Hälfte, auf der Mauer zählen sie 1,5-fach); Schäden senken den Anteil der Mauer. Unter 25: Aufruhr, Arbeit −50 %.

**Umfeld der Häuser** (Wert am Gebäude → am Rand des Umkreises):

| Gebäude | Umkreis | Zufriedenheit | Platz für Nachbarhäuser | eigener Zuwachs höchstens |
|---|---|---|---|---|
| Hütte | 20 | −0,9 → −0,2 | +3 | +11 |
| Haus | 22 | −0,4 → −0,2 | +2 | +4 |
| Villa | 22 | −0,2 → +0,2 | +2 | +1 |
| Landhaus | 25 | +0,2 → +0,4 | 0 | +2 |
| Herrenhaus | 28 | +0,2 → +0,9 | 0 | +7 |
| Wolkenkratzer | 20 | −0,3 → −0,1 | 0 | +2 |
| Tempel | 40 | +0,7 überall | | |
| Kornspeicher | 35 | −0,8 → −0,3 | | |

Dazu: Betriebe und Militär neben Häusern machen unglücklich, wie Kornspeicher. Zu dichte Bebauung ebenso. Häuser geben Feldern und Betrieben
+10 % Leistung. Sägewerk +5 % im Umkreis von 35 m, Lampen +3 % auf 15 m, je Art einmal. Das Umfeld wird beim Setzen am Umriss gezeigt.
- **Freude gegen Fleiß**: Gebäude ändern die Leistung in ihrem Umkreis, an der Hauswand am stärksten, zum Rand hin schwächer. Je Art zählt nur das stärkste.

  | Gebäude | Umkreis | wirkt auf | Leistung, Wand bis Rand |
  |---|---|---|---|
  | Universität | 40 m | Felder, Betriebe | +22 bis +5 % |
  | Lager | 50 m | Felder / Betriebe | +17 bis +5 % / +12 bis +5 % |
  | Friedhof | 35 m | alle | +10 bis +2 % |
  | Schenke, Amphitheater | 35 / 60 m | Betriebe | −15 bis −5 % |
  | Bad | 40 m | Betriebe / Felder | −12 bis −5 % / −10 bis −2 % |

  Betriebe sind Kornspeicher, Sägewerk und Schmelze; bei ihnen ändert sich, was sie den Feldern, Bäumen und Felsen ringsum bringen. Alles zusammen, Strafpfahl, Gefängnis und Höhle eingerechnet, höchstens +40 und mindestens −20 %.
  Ein Regler für die ganze Tabelle: `ZEAL.strength` in `sim/data/people.js`. Beim Setzen trägt jedes betroffene Haus ein Plus oder ein Minus; die Karte eines Felds oder Betriebs sagt in einem Satz, woran es liegt.

## 6. Bauen

- Umriss aus dem Menü greifen, drehen, setzen; an Straßen richtet er sich selbst aus. Baumeister bringen Rohstoffe, die Hand kann gießen.
- Straßen und Mauern zieht man als Linie. Straßen kosten nichts, machen 40 % schneller, Trampelpfade zeigen, wo sie fehlen.
- **Ausweichen:** Niemand läuft durch die Kreatur und sie durch niemanden. Zahlen: `AVOID` in `src/sim/data/nav.js`.

  | Was | Wert |
  |---|---|
  | Halbe Breite Kreatur / Mensch / Tier | ein Fünftel ihrer Höhe (0,4 bis 2,4 m) / 0,3 m / 0,4 m |
  | Tisch, halbe Länge und Breite | 3,3 m, je Stufe +0,85 m · 0,7 m |
  | Bank · Boot · Schneemann · Trommel · Schlussstein | 0,9 × 0,35 · 2,3 × 0,9 · 0,8 · 0,7 · 0,9 m |
  | Fels / Baum ab 60 % Größe | 0,9 m × Größe / Stamm 0,35 m; hier zählt die halbe Breite der Kreatur höchstens 1,2 m |
  | Abstand beim Umgehen, Blick voraus auf Dinge / Lebewesen | 0,15 m, 9 m / 4 m |
  | Ecken je Weg, danach geradeaus | 12 |
  | Winkel, um den die Kreatur an anderen vorbeigeht | 0°, 15°, 30°, 45°, 60°, 72° |
  | Schritt zur Seite, wenn die Kreatur auf jemandem steht | 0,16 m je 0,1 s |
  | Tiefer als so weit in einer ruhenden Kreatur geht man geradeaus hinaus | 0,25 m |
  | Führt der Weg außen herum an eine Wand, geht es so lange geradeaus | 2 s |

  Wo kein Platz ist, überlappen sie kurz, statt stecken zu bleiben. Ausgenommen ist, was sich berühren soll: Ziel und Last der Kreatur, Kampf, Duell, Gestürzte, Schlafende und Leute in kleinen Szenen.
  Menschen untereinander rücken nur im Bild auseinander (bis 0,5 m), die Regeln kennen das nicht.
- **Trampelpfade** entstehen aus echten Schritten und wirken nicht auf Tempo oder Wegsuche. Jede Zelle von 2 m hat eine Stärke von 0 bis 250. Ein Schritt eines Menschen bringt 16 (Tier 3, Kreatur 50) · (250 − Stärke) / 250 · √(40 / Einwohner der Stadt), Faktor 0,35 bis 2, mindestens 1; der erste Schritt auf frischem Gras zählt dreifach. Ab 12 kaum sichtbar, ab 48 plattes Gras, ab 128 blanke Erde. Je Minute wachsen 8 zurück, auf blanker Erde 5: Ein einzelner Gang verschwindet nach 3 bis 12 Minuten, ein voller Pfad nach gut einer halben Stunde. Auf Straßen entsteht nichts.
- **Wiesen** zieht man wie Felder auf, 8 bis 24 m je Seite. Ihr Eindruck wächst mit der Seite (24 × 24 m: 300), und ab 144 m² ziehen Herden aus 160 m Umkreis allmählich dorthin.
- Hang höchstens 20°, Abriss gibt 50 % zurück, Reparatur 30 %. Bauzeit mit voller Mannschaft: Villa 80 s, Tempel 86 s, Wunderbau 220 s,
  Kleines schneller, Lampe 39 s. Mannschaft 4 + Kosten ÷ 600, höchstens 24. Baumeister essen und schlafen auch: Die Arbeit ist auf 60 % des Tages gerechnet.

Ges. = Gesinnung beim Setzen.

| Gebäude | Holz | Erz | Platz | Tribut | Eindruck | Einfluss | Ges. | Wirkung |
|---|---|---|---|---|---|---|---|---|
| Villa | 320 | 0 | 9 | 0 | 40 | 14 | 0 | Grundhaus |
| Haus | 300 | 0 | 10 | 20 000 | 10 | 10 | 0 | |
| Hütte | 280 | 0 | 7 | 25 000 | 2 | 10 | − | wächst durch Nachbarn stark, macht unglücklich |
| Landhaus | 800 | 200 | 10 | 40 000 | 120 | 15 | + | |
| Herrenhaus | 1200 | 400 | 7 | 80 000 | 240 | 35 | + | bestes Haus |
| Wolkenkratzer je Stockwerk | 400 | 200 | 8 | 100 000 | 40 | 15 | − | aufstockbar, zu hoch wird er zum Slum: ab 6 |
| Kreaturgehege | 3000 | 0 | 15 | 0 | 800 | 48 | 0 | Kreatur wächst und heilt im Schlaf schneller |
| Altar | 3000 | 0 | | 0 | 700 | 43 | 0 | Mana, Opferbecken |
| Schenke | 2000 | 0 | 30 | 30 000 | 200 | 25 | − | Vergnügen hoch, Betriebe daneben langsamer |
| Friedhof | 2000 | 500 | 260 | 30 000 | 600 | 25 | + | nimmt Tote auf, Arbeit daneben schneller |
| Gefängnis | 1500 | 300 | 20 | 35 000 | 200 | 25 | − | Leistung hoch, Zufriedenheit runter |
| Kinderhaus | 1500 | 0 | 20 | 40 000 | 100 | 25 | + | mehr Geburten |
| Altenheim | 1500 | 300 | 30 | 40 000 | 500 | 25 | + | Zufriedenheit |
| Tempel | 3000 | 1500 | 20 | 40 000 | 1300 | 55 | + | Glaube, mehr Mana |
| Universität | 2000 | 500 | 10 | 50 000 | 1200 | 45 | + | Zufriedenheit und Leistung der Umgebung |
| Bad | 2500 | 1000 | 30 | 100 000 | 1400 | 30 | + | Pflege, Felder und Betriebe daneben langsamer |
| Amphitheater | 5000 | 1500 | 60 | 200 000 | 2000 | 70 | + | sehr viel Vergnügen, Betriebe daneben langsamer |
| Feld | 25 | 0 | 3–38 | 0 | 5 | 8 | 0 | 8–36 × 8–30 m, folgt dem Gelände bis 268 ‰ (rund 15°). Parallele Kanten rasten bis 1,2 m Abstand ein. Angrenzende Felder bleiben einzeln erntbar. |
| Lager | 1500 | 0 | 3 | 0 | 80 | 60 | 0 | +20 000 Lager*, Felder und Betriebe daneben schneller |
| Töpfer-/Pflanzen-/Statuenmarkt | 300 | 300 | 6 | 20/24/28 000 | 400 | 15 | 0 | Vergnügen |
| Kornspeicher | 1500 | 500 | 8 | 30 000 | 160 | 30 | 0 | mehr Nahrung |
| Sägewerk | 100 | 600 | 8 | 40 000 | 160 | 30 | 0 | mehr Holz |
| Schmelze | 2000 | 100 | 0 | 60 000 | 160 | 30 | 0 | mehr Erz |
| Waffenhaus / Bogenhaus | 2000 | 500 | 0 | 40 000 je | 100 | 40 | − | Schwert- / Bogenzüge |
| Belagerungswerk | 2500 | 500 | 10 Leute | 50 000 | 150 | 50 | − | eine Maschine zugleich |
| Lampe | 0 | 100 | | 10 000 | 40 | 0 | 0 | Schmuck |
| Strafpfahl | 250 | 0 | | 10 000 | 20 | 5 | − | Leistung hoch, Zufriedenheit runter |
| Wiese | 0 | 0 | | 15 000 | 100 | 0 | + | Eindruck und Zufriedenheit |
| Brunnen | 500 | 100 | | 15 000 | 120 | 10 | + | Pflege |
| Fruchtbarkeitsstatue | 0 | 180 | | 18 000 | 80 | 5 | + | mehr Geburten nebenan |
| Säule | 0 | 150 | | 20 000 | 80 | 0 | 0 | Schmuck |
| Namensbrunnen | 0 | 200 | | 25 000 | 100 | 10 | + | trägt den Namen der Stadt |
| Folterhöhle | 500 | 100 | | 35 000 | 100 | 15 | −− | Leistung stark hoch, Zufriedenheit runter |
| Mauer / befestigt je 10 m | 0 | 50 / 150 | | 0 / 100 000 | 10 / 20 | 0 | 0 | Sicherheit, erhöht den Eindruck |
| Torhaus, Straße | 0 | 0 | | 0 | 0 | 0 | 0 | |
| Wunderbau Sirene | 7000 | 4000 | 40 | 400 000 | 3000 | 120 | + | siehe 8 |
| … Höllenschlund | 8000 | 4000 | 40 | 600 000 | 3000 | 120 | − | |
| … Hagelsturm | 9000 | 4000 | 40 | 800 000 | 3000 | 120 | − | |
| … Sonnendom | 10 000 | 4000 | 40 | 1 000 000 | 3000 | 120 | + | |

Von Anfang an frei: Villa, Gehege, Altar, Feld, Lager, Straße, Mauer, Tor. Alles andere kostet einmalig Tribut.

## 7. Eindruck und Bekehren

`Eindruck der Stadt = Summe der Gebäude + Zuschläge`, Punkte statt Prozente:

| Zuschlag | Wert |
|---|---|
| Lage (Höhe, schöne Stelle) | bis +200 je Gebäude, in Senken weniger |
| Straßenanschluss, nicht für Schmuck | +22 je Gebäude, einmalig |
| Baum neben einem Gebäude | +20 je Baum |
| Obdachlose | −18 je Erwachsenem |
| Bevölkerung | +5 je Wohnplatz |
| gleiche Gebäude | jedes weitere × Faktor: Häuser 0,99, Kornspeicher 0,85, Tempel 0,7, nie unter 0,45 |
| Ruf des Gottes | je Prozent gut +40, je Prozent böse −40, höchstens ±4000. In der Kampagne kostet ein Prozent böse nur 10, höchstens 1000 (29.12.2026: Böse steht dort seit Land 1 bei −50 bis −100 %; mit 40 dauerten Land 2 und 3 böse 43 und 68 Minuten, mit 10 sind es 32 und 51, gut 41 und 52); bei mehreren Städten zählt er einmal |
| Geschlossene Mauer | +10 % auf alles außer dem Ruf, solange kein eigenes Gebäude außerhalb steht; Tore schaden nicht |

Faktor für alle anderen: Schmuck 0,9, Betriebe 0,85, große Bauten 0,7. Beschädigtes zählt anteilig. Zufriedenheit wirkt nicht direkt auf den
Eindruck. Beim Setzen zeigt der Umriss Grundwert und Lage, etwa „800 + 170“.

**Jede fremde Stadt hat eine feste Schwelle**, sichtbar an ihrem Zentrum.

**Unsere Länder**: Jedes hat mindestens ein leichtes Dorf, die Hauptstadt ist die stolzeste. Mit Ruf, Gunst und Furcht sind sie auf beiden Wegen erreichbar.

| Land | Schwellen |
|---|---|
| 2 / 3 | 4500, 10 000 / 5500, 10 000, 16 000 |
| 4 / 5 | 5000, 6500, 17 000 / 5500, 9500, 17 000 |
| 6 | 5500, 8500, 11 000, 12 000, 14 500 |
| 7 / 8 | 6500, 13 000, 27 000 / 6500, 16 000, 27 000 |

- Entfernung und Einschüchterung erhöhen die Schwelle: +0,5 % je 10 m ab 300 m.
- Darüber löst sich alle ½ Tag eine Gruppe von 10 % der Einwohner, mindestens 5, mal `Eindruck ÷ Schwelle`, höchstens 25 %.
- Die Gruppe wartet mit Fahne an deiner Grenze. **Fahne nach innen = annehmen, nach außen = ablehnen**. Wer wartet oder abgelehnt wird, stirbt nach und
  nach. Schnell annehmen macht gut, warten lassen und ablehnen böse. Ablehnen erhöht die Schwelle prozentual: +5 %.
- **Mitgebrachtes:** Jede Gruppe nimmt ihren Anteil an Nahrung, Holz und Erz ihrer alten Stadt mit: Gehen 10 % der Leute, gehen 10 % der Vorräte. Beim Aufnehmen kommt alles ins Lager, was nicht
  passt, liegt an der Grenze; stirbt die Gruppe, bleibt es liegen.
- **Gefahr:** Feindliche Fußtruppen jagen wartende und wandernde Gruppen in ihrer Sichtweite. Im eigenen Einfluss tun sie ihren früheren Nachbarn nichts, und Truppen eines guten Gottes lassen alle ziehen. Aufgenommen sind sie
  Bewohner; ein geschlossener Mauerring hält die Verfolger draußen, denn Tore öffnen Feinden nicht.
- Der Ruf hilft nur beim Bekehren: Eigene Städte widerstehen anderen Göttern mit ihrem Eindruck ohne Ruf, auch die Dauer einer Eroberung rechnet ohne ihn.
- Angenommene brauchen Wohnraum, sonst sind sie obdachlos.
- Eine Kreatur, die dort Leute unterhält oder hilft, beeindruckt sie. Gunst senkt die Schwelle bis −40 %, Furcht bis −55 %, nur das Größere zählt.
  Furcht wirkt stärker, weil ein böser Ruf Eindruck kostet, im freien Spiel bis zu 4000: So bleiben beide Wege etwa gleich lang.
- **Besatzung:** Züge gehen nicht mit, solange noch andere Einwohner da sind. Sind nur noch Soldaten und Kinder übrig und die Schwelle ist überschritten, gibt jede Minute
  ein Zug der Stadt auf, der kleinste zuerst, und kommt als Gruppe an die Grenze. Mitten im Kampf gibt niemand auf.

## 8. Beten, Wunder, große Wunder

- Beter erzeugen am Altar Mana, je 1 pro Sekunde. Speicher 50 000, größer mit Dorf, Stadt, Großstadt und bis zu drei Tempeln: ×1/×2/×3, je
  Tempel +20 % Speicher und +15 % Zufluss. An einem Altar haben 80 Beter Platz.
- **Opfer** im Becken des Altars geben sofort viel Mana: Wer mehr Leben vor sich hat, gibt mehr: 18 bis 34 Jahre 3000, 35 bis 59 2000, ab 60 1000; Tier 500. Kinder geben 2000,
  bewusst nicht mehr als Erwachsene. Sehr böse.
- Ein Wunder wählt man in der Leiste, an der Kugel am Altar oder malt sein Zeichen. Bei genug Mana liegt es in der Hand. „R“ wiederholt das letzte.
- Nur im eigenen Einfluss; ein geworfenes darf über die Grenze fliegen.

| Wunder | Mana | Tribut | Zeichen | Wirkung |
|---|---|---|---|---|
| Wasser | 750 | 0 | rundes W | geworfen: Fläche wächst; gegossen: stark an einem Ort. Neue Bäume, löscht Feuer |
| Heilung | 1000 | 20 000 | Herz | Menschen, Truppen, Kreatur; Umkreis 10, +60 Leben |
| Schild | 1250 | 30 000 | eckige Spirale | Kuppel, fängt 2000 Schaden, 60 s; oder Windstoß gegen Züge |
| Feuer | 2000 | 60 000 | enges Auf und Ab | geworfen: springt wie ein Stein; gegossen: Teppich. 40 Schaden je s, 8 s. Die Baustelle eines Wunderbaus zündet es nur an, siehe unten |
| Blitz | 5000 | 90 000 | eckiges Tor, unten offen | springt auf 8 Ziele, je 120 |
| Wildwuchs | 4000 | 150 000 | V wie zwei Keimblätter | gießen für Wald und Korn, werfen für Ranken |

**Wildwuchs (Overgrowth)** folgt beim Gießen vier Sekunden der Hand. Alle 0,5 s wachsen im Umkreis von 10 m
Bäume um 80 und ungeschnittenes, noch nicht erntereifes Korn um 100 von 1000. Auf geeignetem Boden entstehen
höchstens vier Bäume mit Anfangsgröße 250. Abstand, Obergrenze und Holzernte gelten wie für andere Bäume.
Ab Größe 700 liefern sie Holz. Wer die Hand ruhig hält, kann die ersten Bäume schon nach dem Gießen fällen.

Beim Aufprall eines Wurfs beschädigen Wurzeln sofort Gebäude, Mauern und Baustellen im Umkreis von 12 m.
Ein direkter Treffer verursacht 600 Schaden. Bis zum Rand sinkt der Schaden linear auf 90. Maßgeblich ist
der kürzeste Abstand vom Aufprall zur Grundfläche. Auch eigene Gebäude können einstürzen. Der Dorfplatz
behält mindestens einen Lebenspunkt. Teamverbündete bleiben verschont. Schildkuppeln fangen Schaden ab.

Die Ranken sperren überlebende fertige Gebäude und halten Menschen im Freien und Katapulte fest.
Baustellen und Wunderbauten nehmen nur den Aufprallschaden. Fremde Schildkuppeln halten Ranken ab.
Nach 3 s ziehen sich die Ranken zum ersten Mal zu. Jede gefangene Person verliert dann pro Sekunde 10 Lebenspunkte.
Ein einziger Wurf kann so auch die eigenen Leute töten. Wer erst später in den Kreis tritt, bleibt frei.
Katapulte verlieren keine Lebenspunkte. Nach 18 s welken die Ranken.
Im eigenen Einfluss und im Umkreis des eigenen Weltenbaums befreit ein Tipp eigene Ziele sofort. Eine nachträgliche Schildkuppel fängt weiteren Schaden ab.
Gebäudeschäden bleiben bis zur Reparatur bestehen. Ein weiterer Treffer beschädigt Gebäude erneut und verlängert
die Sperre. Für gefangene Menschen bleibt der Schaden im selben Takt.

Grüne Blätter und dunkle Dornen zeigen die Gesinnung. Beide sind gleich gefährlich.
Für die Gesinnung zählen neu gepflanzte oder gewachsene Bäume und vorangebrachte Felder je +0,02 Prozentpunkte,
festgehaltene Menschen und Katapulte je −0,02 und beschädigte oder gesperrte Gebäude je −0,1. Dasselbe Ziel zählt einmal pro Einsatz,
eine bloße Verlängerung oder ein Wurf ohne Treffer gar nicht. Wiederholungen unterliegen den üblichen Abschlägen.
Todesfälle zählen zusätzlich nach den üblichen Regeln für Tötung und Verteidigung.

**Brennende Baustelle eines Wunderbaus:** Sie ist nach 80 s verloren, gleich wer sie angezündet hat und wem sie gehört (`FIRE.yard`). Der Verlust wächst gleichmäßig: Nach 40 s fehlt ein Viertel, nach 60 s gut die Hälfte. Wasser löscht sie sofort,
starker Regen nach einigen Sekunden, weil sie noch kein Dach hat; geliefertes Holz und Erz bleibt dann ganz. Der Besitzer wird sofort und nach 40 s gewarnt, allein gespielt kehrt das normale Tempo zurück. Fertige Wunderbauten brennen wie andere Häuser.

**Große Wunder:** Wunderbau errichten, mit Betern laden, antippen, Ziel wählen. Ladung 60 000 Mana, mit 40 Betern gut 25 min, rund drei Tage. Wirkt
überall **außer im feindlichen Einfluss und über Wasser**. Strafpfähle daneben laden schneller, ein eigener Altar im Umkreis von 45 m um 25 %.

| Großes Wunder | Wirkung |
|---|---|
| Sirene | feindliche **Soldaten** werden friedliche Bewohner, die Wohnraum brauchen, dazu je Sekunde ein **Einwohner**; Umkreis 40 m |
| Höllenschlund | 80 m lange, 7 m breite Spalte, in 8 Abschnitten geöffnet. Gebäude und lose Dinge versinken, Kreaturen verlieren bis zu 35 % ihrer Lebenskraft. Nach 15 s schließt sich der Boden in 4 Schritten bis auf eine dunkle, begehbare Mulde. |
| Hagelsturm | Geradeaus bis zum Kartenrand, höchstens 40 s mit 3 m/s, Radius 16 m. Jede Sekunde 12 bis 52 Schaden, zunehmend. Auch eigene Leute, Soldaten, Kreaturen, Häuser und Felder werden getroffen. Menschen im Freien versuchen bis zu zehn Sekunden vor dem Hagel seitlich auszuweichen und warten, bis der Sturm vorbei ist. Ein Dach schützt Menschen, ein Schild fängt Schaden ab. Ein voller Treffer kostet 10 Prozentpunkte Reife und den entsprechenden Teil der Ernte. Löscht Brände. |
| Weltenbaum | Der Sonnendom öffnet sich bei voller Ladung. Nach der Vorwarnung wirkt der Baum 5 Minuten in 70 m Umkreis. Hand und normale Wunder erreichen freies Land, ohne Baurecht und ohne fremde Grenzen zu verändern. Eigene und verbündete Menschen und Soldaten heilen 2 LP pro Sekunde, Kreaturen 12. Felder gewinnen zusätzlich 4 und verwurzelte Bäume 2 Promille pro Sekunde. Die Wirkung desselben Gottes stapelt sich nicht. |

Alle vier haben 10 s Vorwarnung. Höllenschlund und Hagelsturm lassen sich durch Ziehen ausrichten. Der Zielpunkt des Höllenschlunds ist die Mitte, der des Hagels der Anfang der Bahn.
Im freien Spiel nutzen Computergötter geladene Wunder gegen feindliche Städte oder Truppen und setzen den Weltenbaum zur Unterstützung ihrer Truppen oder Felder ein. Sie zahlen dieselben Kosten.

Kreaturen, Katapulte und Feuer können den Weltenbaum zerstören (2400 LP). Wasser löscht den Brand. Mit dem Tod endet die Wirkung sofort. Nach regulärem Ablauf bleibt bei freiem Platz eine Eiche. Höchstens drei Eichen je Gott behalten die besondere Größe, der Holzertrag bleibt normal.

Spielstände der Version 1 übernehmen Baupläne, Baustellen und Ladung. Aus Wirbelsturm wird Hagelsturm, aus dem beschwörbaren Vulkan der Sonnendom. Laufende Stürme setzen ihren Weg als Hagel fort, beschworene Ausbrüche enden beim Laden. Bestehende Geländeänderungen und der natürliche Vulkan in Land 7 und 8 bleiben erhalten.

## 9. Gesinnung

Anzeige −100 % (böse) bis +100 % (gut), Start 0; getrennt für Gott und Kreatur. Jede Tat gibt einen kleinen Betrag, der **bei Wiederholung schwächer wird**:
 je Mal × 0,996, erholt sich um 1 % je Tag. Große Taten zählen in Prozentpunkten:

| Gut | Betrag | Böse | Betrag |
|---|---|---|---|
| Gruppe schnell aufgenommen, wirksamster Weg | +2 | Gruppe abgelehnt / verhungern lassen | −1 / −2 |
| Zufriedenheit > 75, je Tag | +1 | Bedürfnisse missachtet, je Tag; Verhungerter je | −1; −0,1 |
| 10 Menschen geheilt | +0,3 | Mensch geopfert / getötet | −2 / −0,5 |
| Baum gepflanzt oder gegossen | +0,02 | Baum ausgerissen | −0,02 |
| Wildwuchs fördert einen Baum oder ein Feld | +0,02 | Mensch oder Katapult festgehalten / Gebäude beschädigt oder gesperrt | −0,02 / −0,1 |
| Bad, Kinderhaus, Tempel (+ in Tabelle 6) | +0,5 | Folterhöhle, Gefängnis (−, −−) | −0,5, −1 |
| großzügig und schön gebaut, je Tag | +0,3 | Gedränge, Slum, Betriebe an Häusern, je Tag | −0,3 |
| Soldaten durch Sirene bekehrt, je 10 | +0,2 | Krieg: Stadt erobert / neutrales Dorf zerstört | −3 / −6 |

**In der Kampagne:** Der Alltag allein macht niemanden gut oder böse. Aufnehmen, Zufriedenheit, Bauen, Heilen, Bäume und Wildwuchs zählen ab ±25 % in dieselbe Richtung nur noch zu einem Zehntel (`ALIGN.everyday`), zurück zur Mitte voll. Aufträge und schwere Taten
(Töten, Opfern, Erobern, Verhungernlassen) zählen immer ganz. Punkte je Auftrag: `docs/kampagne/heimkehr/v2/gesinnung.md`. Abschiede und Enden: ab +35 % gut, bis −35 % böse, dazwischen neutral; die besonderen Abschiede in Land 4 und 5 gehen vor.

Verlassene eroberte Städte hungern und ziehen laufend ins Böse. Verteidigung im eigenen Einfluss kostet nichts.

**Was sich zeigt**: Hand hell oder klauenartig, Himmel freundlich oder dunkle Wolken **am Tag**, Blumen oder verbrannte Erde um die Kreatur, Brunnen
oder Flamme am Zentrum, dessen Sockelhöhe die Gesinnung angibt. Unser böses Wetter: `docs/STIL.md`.

**Freie Wahl:** Beide Wege gewinnen etwa gleich schnell und spielen sich verschieden. Kein Wunder wird je nach Gesinnung stärker, der Unterschied entsteht
aus den Regeln:

| | Gut | Böse |
|---|---|---|
| Stärke | Zulauf, Wachstum, Zufriedenheit | Leistung durch Pfähle, Höhlen und Gefängnis, Heer, Tempo |
| Mana | stetig durch Beter und Tempel | in Stößen durch Opfer |
| Eindruck | Schönheit, Vielfalt, Bäume, Lage | Größe: Wolkenkratzer, Wunderbauten |
| Großes Wunder | Sirene, Weltenbaum | Höllenschlund, Hagelsturm |
| Preis | langsam im Krieg | wenig Geburten, Aufruhr |

Berater, Lob, Musik, Aufträge und ein eigenes Ende gibt es für beide. Das Spiel tadelt den bösen Spieler nicht.

## 10. Heer

- Fahne aus dem Waffenhaus nehmen, absetzen, Größe aufziehen; ein Zelt entsteht, freie Männer laufen hin. Üblich sind 20, keine feste Obergrenze. Bei uns
  kämpfen Männer und Frauen. Höchstens 5 Züge je Waffenhaus.
- Schwertkämpfer, Bogenschützen, Katapulte. Fahne antippen, Ziel antippen. Züge verknüpfen oder verschmelzen, nur gleiche Art, nie Katapulte.
  Auflösen gibt Menschen zurück, Rohstoffe nicht.
- **Stufen 1 bis 10**. Erfahrung aus Kämpfen und eroberten Städten, schwache Gegner bringen nichts mehr. Je Stufe +8 % Schaden und Leben.
  Bogenschützen der hohen Stufen schießen Brandpfeile: ab 5. Ab dieser Stufe brennen auch die Steine der Katapulte: Jeder zweite Treffer zündet ein Haus an.
- Soldaten essen doppelt und altern im Dienst nicht. Eine Kreatur in der Nähe hebt den Mut, eine fremde senkt ihn nur, wenn sie kämpft.
- **Mauern** brechen nur Kreatur, Katapult und Felsen; Fußtruppen stehen davor. Züge können Mauern beziehen.

| Einheit | Kosten | Leben | Schaden/s | Reichweite | Tempo |
|---|---|---|---|---|---|
| Schwertkämpfer | 20 Erz | 100 | 12 | 1,5 | 3 m/s |
| Bogenschütze | 25 Erz | 60 | 10 | 30 | 3 m/s |
| Katapult | 1000 Holz, 500 Erz | 600 | 60, schwach gegen Bewegtes | 70 | 1,2 m/s |

Treffer der Bogen: nah sicher, auf volle Reichweite 30 % weniger, gegen Gehende 10 %, gegen Leute auf Mauern 45 % weniger. Höchstens 10 Kämpfer eines Zugs auf einen Gegner.
Bei gleichen Kosten schlagen Schwerter die Bogen aus der Nähe, Bogen die Schwerter auf Abstand und hinter Mauern, ein Katapult allein verliert (`scripts/battle.mjs`).
Die Stadt eines Gefolgsmanns darf man angreifen: Seine Leute wehren sich, er bleibt Gefolgsmann.

Mauer 1500 Leben je 10 m, befestigt 4000, Tor 2000.

**Eroberung:** Fahne auf das feindliche Zentrum. Dauer nach Eindruck der Stadt gegen Heer und Kreatur, mit Unter- und Obergrenze, bei Unterbrechung läuft die Uhr
zurück: Mitte 30 s, Grenzen 15 und 120 s. Als Mitte gelten 20 frische Schwertkämpfer gegen 3000 Eindruck, doppelt so viele brauchen halb so lang.
Nur wer kämpfen will, hält eine Stadt: Züge und eine kämpfende Kreatur, nicht eine, die tanzt, neugierig oder geschwächt ist. Der Feind versucht, Städte zurückzuholen.

## 11. Kreatur

- Zur Wahl stehen Affe, Löwe, Rothirsch, Panda und Pinguin. Wolf, Kuh und Tiger bleiben für Gegner und alte Spielstände erhalten. Jede hat kleine Eigenheiten, nie mehr als 10 %.
- Wächst mit der Zeit, Körper nach Essen und Bewegung: Fleisch und Heben machen stark, zu viel Essen fett und träge. 2 m bis 12 m.
  In der Kampagne halb so schnell, weil sie durch alle Länder mitwächst: ausgewachsen um Land 7.
- **Rollen:** freier Wille, Sammler, Baumeister, Soldat, Unterhalter. Rollenfahne oder Lieblingsdecke an einen Ort, dort ist sie zu Hause und arbeitet in einem Kreis, Umkreis 30. Auch
  außerhalb des Einflusses. **Lange Rollen stumpfen den freien Willen ab**: je Tag 2 %, erholt sich frei um 1 %.
- Je Rolle zwei Stufen: *erfahren* 50 000; *perfekt* Unterhalter 100 000, Baumeister 125 000, Sammler 150 000, Soldat 250 000. Baumeister doppelt und
  dreimal so schnell, übrige sinngemäß.
- Wunder: Wasser 50 000, Heilung 75 000, Blitz 75 000, Feuer 90 000. Kein Schild, kein Wildwuchs. Sie wählt selbst und heilt sich und Verwundete.
- Spielzeug: Ball, Teddy, Puppe je 10 000, mit Wirkung auf die Gesinnung.
- **Lernen:** Eine Denkblase kündigt die Tat an. Langsam streicheln lobt. Eine Skala läuft von „nie“ über „selten“ und „manchmal“ bis „immer“.
  5 bis 10 s Streicheln führen bis „immer“. Im Menü lässt sich Gelerntes nicht ändern (siehe unten).
- **Erziehen statt dressieren:** keine Leine, keine Schläge, kein Schmollen. Alle Zahlen in `data/creature.js`.
  - **Festhalten:** drücken und 0,6 s still halten. Die Tat endet sofort, sie legt ab, was sie trägt. Bis 4 s kostet es nichts, und
    die Wut ist nach 3 s vorbei. Danach je Sekunde Vertrauen −10, nach 12 s strampelt sie sich frei. Kurz loslassen setzt die 4 s nicht zurück.
  - **Ersatz:** Essen oder Spielzeug innerhalb von 10 s nach dem Loslassen nimmt sie auch satt: alte Tat −25, neue +15. So lange beginnt sie die alte nicht
    von selbst. Festhalten allein lehrt nichts, Schlaf wird nie zum Tausch.
  - **Rufen:** Sie kommt zur Hand. Ab Vertrauen 600 sofort, darunter überlegt sie bis 4 s, unter 300 geht sie nur im Schritt. Sie bleibt 10 s da.
  - **Aufschauen:** Wer ihr Fenster öffnet, während sie nur umherzieht oder spielt, dem bleibt sie 6 s stehen und schaut zu ihm hoch; was sie gerade
    tut, bringt sie erst zu Ende (höchstens 10 s). Nicht bei Befehl, Hunger unter 30 %, Angst, Schlaf oder Feinden in der Nähe. Lehrt nichts.
  - **Lieblingsdecke:** Von selbst bleibt sie im Kreis. Geschickt oder gerufen darf sie hinaus und kommt nach 60 s zurück.
  - **Anstupsen:** schnelles Wischen, Spaß +3 % höchstens alle 3 s. Lehrt nichts, stört nichts.
  - **Vertrauen** 0 bis 1000, Start 400 (*fremd, scheu* ab 200, *vertraut* ab 500, *unzertrennlich* ab 800). Es sagt, wie sehr sie folgt, nicht wie gut sie ist.
    Aus der Hand gefüttert +16, eigene Mahlzeit oder Nacht +3, Trost +5 und Lob +3 je Sekunde Streicheln (höchstens 60 am Tag), Arbeit neben der
    Hand +3, gemeinsam Geflicktes +20. Hunger −80 am Tag, Arbeit ohne Spaß oder Schlaf −50 am Tag, allein besiegt −40. Unter 300 zögert sie vor jedem Befehl.
  - **Können** in acht Bereichen: Tragen, Bauen, Gießen, Heilen, Unterhalten, Werfen, Ringen, Beschützen. 0 bis 1000: *neu, übt* ab 200, *kann* ab 500,
    *meistert* ab 800. Je Tat +12, mit der Hand im Umkreis von 15 m doppelt. Wer mit einer Größe kommt, kann 80 % davon. Unter 500 gelegentlich ein
    harmloses Missgeschick. Tribut öffnet die Stufe, Üben füllt sie: die erste ist bei 300 voll, die zweite bei 800.
  - **Vormachen:** Was die Hand im Umkreis von 60 m gießt, heilt, einlagert, wirft oder opfert, probiert sie nach dreimal Zusehen selbst (Mögen +20). Geopfert ist nur, wer im Becken liegt; Leute neben den Altar zum Beten setzen zählt nicht.
  - **Hunger:** 700 am Tag, im Schlaf die Hälfte: von satt auf leer rund elf Minuten. Dafür zählt jede Mahlzeit mehr als früher: Wachstum +0,4 % je voller
    Mahlzeit, Speck und Fleisch für die Muskeln doppelt, aus der Hand gefüttert doppeltes Vertrauen. Sie braucht damit halb so viel aus dem Lager.
  - **Steine einer Geschichte** (etwa die Felsen im Echotal und die Marktsteine; `toy=False` oder ein Name) sind für sie kein Spielzeug, Futter oder Erz: Sie zu bewegen ist die Lösung eines Auftrags.
  - **Hunger auf der Decke:** Unter 20 % Nahrung und ohne erlaubtes Futter im Umkreis der Decke geht sie von selbst zum nächsten Futter, meist nach Hause,
    und kommt satt zurück (spätestens nach drei Minuten). Fremde Speicher rührt sie dabei nicht an. Befehle gehen vor: Nach jedem hält sie eine Minute durch. Wen eine Geschichte an einen Ort bindet, der bleibt dort.
  - **Ins nächste Land** nimmt sie alles mit: Vertrauen, Können, Abmachungen, wer bei ihr sitzt, Vorlieben samt Grund und Ausdauer. Von jeder Unart bleibt die Hälfte zurück.
  - **Abmachungen:** bis zu fünf („Menschen isst man nicht“). Ab Vertrauen 800 hält sie sie immer, bei 400 rutscht ihr ein Zehntel der Versuchung durch.
    Das Menü zeigt nur noch, was sie mag und warum. Abneigung verblasst um 2 Punkte am Tag, damit nichts für immer verloren ist.
  - **Etwas gemeinsam ganz machen:** Ein eigenes Haus, das sie beschädigt hat, trägt eine kleine Pfote und drückt die Laune der Stadt (4 Punkte, klingt ab).
    Kreatur wählen, Haus antippen: Sie holt Material und flickt, mit der Hand daneben doppelt so schnell. Ab Vertrauen 500 tut sie es auch ungefragt.
  - **Drei Unarten** 0 bis 1000: *ein Anflug* ab 250, *eine Gewohnheit* ab 500, *ihr Wesen* ab 750. Ein Anlass wirkt vier Minuten
    nach (ab 500 solange +20 am Tag), danach gehen sie zurück: um 60 am Tag, um 1400 am Tag, wenn in den letzten sechs Minuten jemand für sie da war (streicheln,
    halten, füttern, anstupsen, rufen). Mit Pflege ist also auch das Schlimmste nach etwa zehn Minuten weg. Wer alle fünf Minuten kurz vorbeischaut, hat keine
    Sorgen: Hunger, Dauerarbeit und Alleinsein zählen nur, wenn sich sechs Minuten lang niemand gekümmert hat. Bei wenig Vertrauen trifft es zuerst die eigene Stadt.
    *Gier* (Überfüttern, Futter als Tausch, langer Hunger): frisst über den Hunger, hortet, trägt bis zum Doppelten fort. *Missgunst* (Lob für Stehlen und
    Angriffe auf Leute und Häuser, zwei Tage ohne Zuwendung, während die Hand andere versorgt, dann +170 am Tag: ganz vergessen nach etwa einer Stunde am Anschlag; vorher meldet sie sich, seufzt einmal je Minute und denkt laut): kippt Schmuck um, nimmt Kindern das Spielzeug. *Trotz*
    (langes Festhalten, Dauerarbeit, mehr als 16 Befehle am Tag, Kampfbefehle zählen nicht): sagt Nein, geht andersherum, steckt je Stufe 8 % mehr weg.
    Zwei Dinge zur Wahl: Trotz −40. Eigene Häuser behalten immer 40 % ihres Lebens, das eigene Lager Essen für einen Tag.
  - **Flaum und Ruß** sitzen auf Wunsch bei ihr. Flaum: Gutes lernt sie anderthalbmal so schnell, Unarten gehen schneller zurück, Gesinnung +1 % am Tag,
    sie greift seltener an. Ruß: umgekehrt, sie arbeitet seltener. Beide: halbe Wirkung. Nach einem Fehler sagt einer ihr einen Satz, höchstens einmal je Minute.
  - **Vier Wesen** aus Gesinnung (ab +20 % oder unter −20 %) und Vertrauen (ab 500 oder unter 300): *Beschützerin* hilft ungefragt, *Angsthase* flieht vor
    Feinden, *Komplizin* ist dort gemein, wo die Hand ist, *Tyrannin* schlägt 20 % härter zu, gehorcht schlecht und plündert auch daheim.
  - **Beschützen:** Kommt ein Feind ihren Leuten nah (30 m), geht sie dazwischen, je gütiger und vertrauter, desto eher. Kostet keine Gesinnung.
  - **Kämpfen ohne zu töten** ab +20 %: Wen sie besiegt, der legt die Waffen nieder, geht als Einwohner heim und wird zwei Tage lang nicht gemustert.
    Er schaut ihr nach, und zieht in dieser Zeit eine Gruppe aus seiner Stadt zu ihrem Gott, kommt er zusätzlich mit. Je Gruppe kommen höchstens so viele Verschonte dazu, wie sie sonst Leute hat, und nie mehr als 12; die übrigen folgen mit den nächsten (`CONVERT.spared`).
    Kam er mit einer Angriffswelle von weit her (Land 7 und 8), lässt er die Waffen liegen, geht zu Fuß zum nächsten Ufer und verlässt das Land.
    Leute essen, werfen, opfern, Blitz und Feuer verweigert sie. **Ab +60 % tötet sie nie, auch nicht außer sich oder auf Befehl.**
  - **Außer sich:** Tötet ein Feind ihre Leute vor ihren Augen (40 m), steigt die Verzweiflung: Einwohner +120, Soldat +40, −10 je Sekunde. Bei 1000 hört sie
    30 s lang keinen Befehl, höchstens einmal am Tag. Ab +60 % stellt sie sich vor ihre Leute, nimmt deren Treffer und brüllt alle 3 s bis zu fünf Feinden die
    Waffen aus der Hand, je 2,5 % ihres Lebens. Dazwischen anderthalbfache Kraft nur gegen Bewaffnete und Kreaturen, danach Gesinnung −3 % und ein stiller Tag.
    Unter −20 % gibt es das nicht. 3 s Festhalten oder Streicheln beenden es. Trost am selben Tag: Vertrauen +60. Bleibt sie allein: Trotz +120.
  - **Rangeln:** Anstupsen beginnt, wenn sie Zeit hat, eine kurze Balgerei mit der Hand. Übt Ringen.
  - **Sicherheit**, das vierte Bedürfnis: Feuer im Umkreis von 30 m −25 je Sekunde, besiegt −50 %, mehr als 60 m außerhalb ihres Kreises Heimweh. Zeit,
    Streicheln und die Hand bringen sie zurück. Unter 25 % läuft sie zur Hand oder heim und duckt sich dort. Kein Klo.
  - **Wutanfall:** müde und hungrig zugleich (beides unter 15 %), höchstens einmal am Tag, 30 s. Zwei Sekunden Halten oder Streicheln, dann schläft sie:
    Vertrauen +15. Kümmert sich niemand: Trotz +40.
  - **Geschmack:** Was sie hungrig isst, mag sie danach etwas mehr (+2, bis 30). Sind alle Bedürfnisse über 50 %, wächst sie 10 % schneller. Laufen macht
    ausdauernd (bis zu ein Viertel weniger müde), Speck nimmt Treffern bis 10 %, nicht im Ringkampf. Einen Ball, der nah vorbeifliegt, fängt sie.
  - **Alter:** *klein* lernt anderthalbmal so schnell. *Halbwüchsig* (ab 33 % Größe): Trotz wächst doppelt, zwei Dinge zur Wahl helfen doppelt. *Erwachsen* (ab
    70 %): lernt um ein Fünftel langsamer, hilft öfter ungefragt.
- Füttern aus der Hand hebt ihre Laune um 12 %. Eine neue Rolle geht vor Gelerntem.
- Themen: Menschen, Tiere, Getreide oder Felsen essen, Leute werfen, wo sie ihr Geschäft macht, bauen, unterhalten, kämpfen.
- Hungrig frisst sie, was man ihr reicht. Allein verhungert sie nicht und verwüstet die Stadt nicht.
- **Direkt steuern:** Boden antippen = hingehen, Sache antippen = benutzen. Im Kampf wählt sie selbst; wer will, tippt
  Schlag, Block oder Wurf an.
- **Griffe:** Zwischen zwei Schlägen sieht man, was die Gegnerin vorhat, und welcher Griff dagegen hilft: Block gegen Schlag und Spezialgriff, Wurf gegen Block, Schlag gegen Wurf. In 60 % der Fälle überlegt sie es sich noch einmal.
  Gegen Butterblume (Land 4) gewinnt eine Kreatur mit 200 Muskeln von allein rund 25 %, mit jeder zweiten Antwort rund 70 %, mit jeder rund 95 %.
- Besiegt steht sie wieder auf, auch die feindliche, bis das Land entschieden ist: nach 60 s am Zentrum,
  mit halbem Leben und zu schwach zum Kämpfen, bis sie 70 % zurückhat. Hat ihr Gott keine Stadt mehr, zieht sie an einen einsamen Ort und lässt alle in Frieden. Bogenschützen hoher Stufe sind für sie gefährlich.
  In einer Waffenruhe schlägt sie keine Soldaten, die sich ja auch nicht wehren. In den ersten zwölf Minuten des freien Spiels darf sie es, aber dann wehren sich die Heere eine Minute lang.
- Aussehen: gut weich und strahlend, böse mit grimmigem, bedrohlichem Blick und scharfen Krallen, **nie traurig**.

## 12. Tribut

Bleibt über Länder erhalten. Einnahmen:

| Quelle | Tribut |
|---|---|
| Land gewonnen, Land 1 bis 8 | 20 000 / 60 000 / 100 000 / 120 000 / 150 000 / 150 000 / 200 000 / 500 000 |
| Je Stadt in Land 8 | 150 000 |
| Nebenaufträge, Land 1 / 2 / 3 / 4–5 / 6 / 7–8 | 2000–5000 / 10 000–15 000 / 20 000 / 40 000 / 40 000–50 000 / 50 000 |
| Erster Wunderbau | 100 000 |
| 75 / 150 / 300 / 500 / 1000 Einwohner | 7000 / 10 000 / 20 000 / 20 000 / 25 000 |
| 100 Soldaten / ein Zug der Stufe 6 | 10 000 / 7000 |
| Land gewonnen, ohne jemanden zu verlieren (außer an Altersschwäche) / ohne je angegriffen zu werden | 20 000 / 10 000 |
| Eindruck 30 000 | 10 000–15 000 |
| 3–4 Städte bekehrt oder erobert | je 15 000–20 000 |
| Mauerring / 10 gleicher Schmuck / 10 Beter | 15 000 / 5000 / 5000 |
| Kreaturziele: eine Tat bis „immer“ gelobt / 5 m groß / 8 m / Kampf gewonnen / 12 m (Größe zählt nur, wenn sie im Land erreicht wird) | 4000 / 5000 / 10 000 / 10 000 / 20 000 |
| ganz gut oder ganz böse | 50 000 |
| Bronze (Übung) | 1000–10 000 |
| Versteckte Kleinigkeit, je Fund in Land 1–2 / 3 / 4 / 5–8 | 1000 / 1500 / 2000 / 2500 |

**Begleiter:** Zwischen zwei Ländern kann man für Tribut mitnehmen: einen Zug der 20 bis 30 besten Schwertkämpfer oder Bogenschützen mit ihrer Stufe (1000 je Mann, je Stufe +10 %), ein Katapult
samt Mannschaft, falls man eines hat (25 000), und bis zu 10 einzelne Leute (5000, jeder weitere +10 %).

Je Land ergeben sich 250 000 bis 600 000, alle Käufe zusammen kosten gut 6 Millionen. Man muss also wählen. **Gold** = Pflicht, **Silber** = Nebenauftrag,
**Bronze** = Übung; dazu 10 bis 20 kleine Leistungsziele je Land.

**Übungen in Land 1** (`src/sim/lands/beach/mission.py`): Sie kommen nacheinander, keine beginnt nach der Uhr. Die Bewegungsübung verlangt 15 m ziehen, 30 Grad drehen und 30 Prozent heranzoomen, bringt keinen Tribut
und lässt sich überspringen. Der Tisch zählt auf dem Dorfplatz in 9 m um (252, 314), genau so groß ist die helle Fläche. Hilfe kommt nach 40 s ohne Fortschritt, beim Holz auch nach 25 s, bei einem falsch abgestellten Tisch
nach 20 s und höchstens alle 90 s. Das Boot landet 5 min nach dem Tisch, Oda bittet 4 min nach ihm um den Stein, Bero 40 s nach dem Streicheln.

**Kleinigkeiten:** Auf jeder Karte der Kampagne sind zwei versteckt, zusammen 16. Nichts kündigt sie an: kein Eintrag, kein Pfeil, kein Text vorher, danach ein Satz.
Jede hat einen lieben und einen gemeinen Weg, beide zählen und bringen gleich viel, Gesinnung ±1 %. Man kann sie nicht verlieren, und kein Land hängt davon ab.
Nur die Hand findet sie: Kreatur, Bewohner, Tiere, Blitz und Neubauten beachten sie nicht, die Länder laufen Schritt für Schritt wie ohne sie. Nach dem ersten Fund zeigt das
Buch der Aufträge eine Seite dafür, Funde wandern in die nächsten Länder mit. Wer alle hat, sieht seine Kreatur mit Blumenkrone, die böse mit Dornenkrone, nur zum Schmuck.
Wo sie liegen: `docs/kampagne/`, Baustein `trifle()` in `docs/SKRIPTE.md`, Zahlen: `src/sim/data/trifles.js`.

## 13. Gegner

Gegner sind Götter mit einer Haltung (*prächtig*, *kriegerisch*, *listig*) und spielen nach denselben Regeln, damit die Gegenseite stimmig ist. Früh im Spiel greifen
sie vereinzelt an, ab Land 6 oft und mit Katapulten. Vorwarnung 60 s und Schwierigkeit kommen dazu.

### Völker im freien Spiel

Für jede Seite stehen Lindrer, Fjellinge, Seidinger, Ascheleute und Kambari zur Wahl. Bis zu vier Götter spielen zugleich.
Du kannst dasselbe Volk mehrfach wählen. In einer eigenen Welt legt der Erbauer das Volk jeder Stadt fest.
Bauten, Kleidung und Zeichen unterscheiden sich. Baufläche, Rohstoffkosten, Ertrag und Kampfkraft bleiben gleich.
Die Haltung eines Computergottes lässt sich unabhängig vom Volk wählen.

### Computergötter im freien Spiel
Auf allen drei Inselgrößen ausgemessen (`npm run balance`). Zahlen: `RIVAL` und `MINDS` in `src/sim/data/rival.js`. Zeiten bei mittlerer Stärke.

| Punkt | klein | mittel | groß |
|---|---|---|---|
| Abstand zweier Götter | 208 m | 256 m | 300 m |
| Schonfrist vor dem ersten Angriff auf einen Gott | ×1,06 | ×1,03 | ×1 |
| Waffenruhe der Heere: Kein Zentrum eines Gottes fällt, Dörfer sind frei | 12 min | 12 min | 12 min |
| *Kriegerisch* greift einen Gott an ab (Dörfer überall ab 8 min) | 23,1 min | 22,4 min | 21,8 min |

- **Wachsame Gegner:** Jeder Computergott führt ein Konto über jeden anderen, 0 bis 1000. Vier Stufen: *gelassen*, ab 250 *wachsam*, ab 500 *gereizt*, ab 750 *außer sich*; zurück geht es erst 60 tiefer. Zahlen: `RIVAL.watch`.

  | Es steigt durch | um | Es sinkt durch | um |
  |---|---|---|---|
  | erstes Kriegshaus oder Soldaten eines Menschen / eines Computergotts, jedes weitere | hält es auf 260 / 100, +40 (höchstens +80) | Zeit | 45 je Minute |
  | Stadt, die seine schönste um 30 / 60 / 120 % überstrahlt, ab 2500 Eindruck und Minute 30 / 16 / 10 (leicht / mittel / schwer) | hält es auf 150 / 260 / 360; Waffen oder Glanz, das Größere zählt | | |
  | Wunderbau | hält es auf +220 (höchstens +400) | Regen über einer seiner Städte | 30 |
  | Zug ab 15 Mann, über 90 m von allen eigenen Orten | hält es auf +120 (höchstens +240) | Gunst seiner Leute (Heilung, Essen, Tänze, gelöschte Feuer) | 100 % der Gunst |
  | angekündigter Angriff / verlorene Stadt | 160 / 350 | | |
  | Furcht seiner Leute (Felsen, Wunder, Tote, Kreatur) | 70 % der Furcht | | |
  | abgeworbene Leute | 8 je Kopf | | |

  | Folge | gelassen | wachsam | gereizt | außer sich |
  |---|---|---|---|---|
  | Leute unter Waffen | ×1 | ×1,05 | ×1,2 | ×1,4 |
  | Wartezeit vor einem Angriff und danach | ×1 | ×0,95 | ×0,82 | ×0,68 |
  | auf leicht | ×1 | ×1 | ×0,93 | ×0,85 |
  | Wert als Ziel | ×1 | ×1,15 | ×1,5 | ×2,2, und niemand anderes geht vor |
  | Freie Wachen stehen auf deiner Seite der Stadt | – | 26 m | 36 m | 46 m vor dem Zentrum |

  Ein Bote sagt, wenn sich die Stufe ändert, und bringt einen Satz des Gegners mit, warum. Ab *gereizt* sagt Flaum oder Ruß, was hilft. Im Auftragsbuch steht bei jedem Gott, wie er zu dir steht, als Wort und nie als Zahl.
- **Wer rüstet, wird gesehen** gehört dazu: Schon das erste Kriegshaus eines Menschen macht *wachsam*. Dann kauft und baut ein Computergott zuerst ein Waffenhaus und hält so viele Leute unter Waffen, dass er 70 / 170 / 190 % (leicht / mittel / schwer) der
  Stärke erreicht, höchstens 85 % der Erwachsenen. Vorher gewannen 20 Bogenschützen aus Minute 2 fast jede Partie, später auf mittel und schwer 5 von 36.
- **Vor dem eigenen Zentrum** (50 m) nehmen Soldaten im freien Spiel nur 45 % des Schadens durch Heere. Gegen Bogenschützen sammeln sich Computergötter erst dort und schlagen gemeinsam zu, statt Zug um Zug in die Pfeile zu laufen.
  Vierzig Bogenschützen bis Minute 9 nehmen so auf mittel noch 8 von 29 Städten, vorher 19 (`npm run rush -- --men 40 --minutes 22`).
- *Prächtig* baut zuerst einen Tempel: Das Wettrennen um die Dörfer entscheidet die Partie. Danach hält er 26 % der Erwachsenen unter Waffen, genug für einen Trupp, bevor der erste Angriff kommt.
- **Stufen im freien Spiel**, gemessen mit einem Testspieler fester Stärke gegen zwei Computergötter auf der mittleren Insel (`npm run player`, je 96 Partien, ein Wert streut um etwa ±9 Punkte):

  | Siege des Spielers % | leicht | mittel | schwer |
  |---|---|---|---|
  | gut / böse / kriegerisch | 99 / 99 / 99 | 48 / 31 / 42 | 23 / 18 / 24 |
  | Ziel | ab 60 | 33 bis 45 | 15 bis 25 |

  Das Tempo der Computergötter gilt nur hier (`RIVAL.free`), die Länder behalten ihres: Hand 2,2 / 3,8 / 4,6 m je Takt, Pause nach einem Gang 13 / 3,4 / 2,5 s, zwischen zwei Käufen 16 / 4,2 / 3,4 s.
  Auf leicht warten sie mit dem ersten Angriff auf einen Menschen 30 % länger und wollen 30 % stärker sein (`RIVAL.mild`).
- *Prächtig* baut auf leicht im freien Spiel früh ein Waffenhaus und hält ab Minute 18 26 % der Erwachsenen unter Waffen. Vorher hatte er bis Minute 35 oft keinen Soldaten.
- Ausgleich der Haltungen nur im freien Spiel (`RIVAL.even`), je nach Zahl der lebenden Götter, Inselgröße und Stärke, in Promille des üblichen Werts: Bauleute, Soldaten, Wartezeit vor dem ersten Angriff und verlangte Überlegenheit.
  Ein Mensch wird deswegen nie früher oder mutiger angegriffen. Spielt einer mit, gelten bei drei Göttern, mittlerer Insel und schwer eigene Werte (`RIVAL.met`).
  Ziel: bei zwei Göttern gewinnt jede Haltung 30 bis 70 % ihrer Partien, bei mehr das 0,6- bis 1,6-Fache des fairen Anteils. Siege in Prozent aller Partien, prächtig / kriegerisch / listig, je 96 Partien; im Ziel sind etwa 20 bis 47 bei zwei und 20 bis 53 bei mehr Göttern, **fett** = daneben:

  | Götter, Insel | leicht | mittel | schwer |
  |---|---|---|---|
  | 2, klein | 36 / 27 / 34 | 43 / 35 / 22 | 41 / 27 / 32 |
  | 2, mittel | **54** / 20 / 26 | 35 / 43 / 21 | 33 / 38 / 29 |
  | 2, groß | 46 / 27 / 27 | 36 / 44 / 20 | 32 / 33 / 34 |
  | 3, klein | 28 / 26 / 46 | 47 / 28 / 25 | 23 / 47 / 29 |
  | 3, mittel | 25 / 33 / 40 | 48 / 38 / **13** | 27 / **59** / **14** |
  | 3, groß | 26 / 33 / 41 | 50 / 20 / 29 | 25 / 53 / 22 |
  | 4, klein | **19** / **14** / **60** | 38 / 40 / 20 | 31 / 41 / 27 |
  | 4, mittel | 32 / 21 / 44 | 53 / 24 / 22 | 42 / 43 / **15** |
  | 4, groß | **15** / 23 / **59** | 26 / 40 / 32 | 28 / 47 / 24 |

  Die Kampagne bleibt unberührt.
- Die Kreatur wirbt oder schreckt in fremden Städten bis 310 m Abstand, also auch über die große Insel; in der Kampagne bis 260 m.

### Zusammen spielen
Zahlen: `SEATS` und `GIVE` in `src/sim/data/rival.js`.

| Punkt | Regel |
|---|---|
| Plätze | 2 bis 4 Götter, Menschen und Computer gemischt; alle beginnen gleich und bringen nichts mit |
| Team | Verbündet für die ganze Partie. Verbündete schaden einander nicht (Hand, Wunder, Feuer, Kreatur, Heer), bekehren und erobern einander nicht, bauen aber nur im eigenen Einfluss |
| Sieg | Ein Team verliert, wenn keiner von ihm mehr eine Stadt hat, und gewinnt, wenn kein anderes mehr eine hat. Wer ausgeschieden ist, teilt den Ausgang; die Partie der anderen läuft weiter |
| Geschenk | Nahrung, Holz oder Erz an Verbündete, 50 bis 2.000 je Geschenk, eines alle 10 s, sofort im Lager. Tribut nicht: Er belohnt das eigene Spiel |
| Tageszeit | Ab zwei Menschen dreht niemand an der Sonne, sie gehört allen |
| Namen | Keine freien Texte: Kreaturen heißen nach ihrer Art |
| Jemand fehlt | Ein Computergott vertritt ihn. 5 min lang pflegt er nur die Stadt, kauft nichts und greift nicht an, danach spielt er voll. Bei der Rückkehr gelten Rolle, Decke und Neigungen der Kreatur wie zuvor |
| Sicht | Es gibt keinen Nebel: Alle sehen die ganze Insel, Verbündete wie Gegner |

## 14. Wetter

Gleich für alle Götter und beide Wege. Die Gesinnung färbt das Wetter nur, sie macht es nicht. Zahlen: `src/sim/data/weather.js`.
Jedes Wetter kommt und geht in 40 s, dazwischen steht seine Stärke von 0 bis 1000. Die Werte gelten bei voller Stärke, schwächeres Wetter wirkt anteilig.

| Wetter | Dauer | Wirkung |
|---|---|---|
| klar | 3–7 min | ohne Wirkung; etwa jedes fünfte Mal mit Trockenheit: Felder und Bäume −15 % |
| bewölkt | 2–5 min | nur Bild und Wind |
| Regen | 2–4 min | Felder und Bäume +25 %; Feuer im Freien erlischt (Bäume bleiben stehen), Funken fliegen kaum. Brennende Häuser brauchen weiter Wasser |
| Sturm | 1,5–2,5 min | wie Regen; Truppen −15 %, Bogen treffen 20 % schlechter, Soldaten sehen 15 % weniger weit |
| Nebel | 2–4 min | Soldaten sehen 40 % weniger weit, Bogen treffen 10 % schlechter |
| Schnee | 2–4 min | nur Fjell: Felder ruhen, Bäume −50 %, Menschen −15 %, Truppen −10 %, Sicht −15 % |

- **Blitz:** im Sturm alle 5 bis 16 s, selten in einen Baum, der dann brennt; nie näher als 32 m an Häusern oder Menschen. Der Regen löscht ihn meist.
- **Kampagne:** Jedes Land hat eine feste Wetterfolge, die sich wiederholt. **Freies Spiel:** zufällige Folge aus dem Startwert.
- Das Wasserwunder bleibt örtlicher Regen mit seinen eigenen Werten (Abschnitt 8).
