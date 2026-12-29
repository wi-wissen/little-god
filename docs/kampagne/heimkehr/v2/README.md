# Heimkehr 2.0 · Übergabe für alle acht Länder

**[Drehbuch lesen](drehbuch.md)** · **[Spieldaten](spieldaten.json)** · **[Aufnahmen DE und EN](aufnahmen.csv)** · **[Spieltexte DE und EN](dialoge.csv)** · **[Neue Rollen](rollen.json)**

Mira bittet um Hilfe. Du bewegst den Tisch. Oda schließt daraus, dass ihr alter Gott zurück ist. Erst am Schwarzen Strand hört sie seine Stimme wieder und begreift ihren Irrtum.

## Womit anfangen?

| Datei | Verwendung |
|---|---|
| [drehbuch.md](drehbuch.md) | Deutscher Wortlaut, sichtbare Handlung und Regie. Abschnitte mit alternativen Reaktionen nur auf dem gespielten Weg zeigen. |
| [spieldaten.json](spieldaten.json) | Szenen, Bedingungen, Abschlussarten, Folgen und Spielkennungen. Die Regie ist auf Deutsch. Dialoge, Anzeigenamen, Auftragsbuch und Einblendungen liegen auf Deutsch und Englisch vor. |
| [dialoge.csv](dialoge.csv) | Vollständige Liste für den Import in das Spiel. 608 Kennungen in Dokumentreihenfolge, davon 494 für Sprache, 112 für die Oberfläche, eine für das Echo und eine für den Kuhruf. |
| [aufnahmen.csv](aufnahmen.csv) | Arbeitsliste für die Vertonung. Pro Zeile und Sprache genau eine Aufnahme. Gemeinsame Varianten sind zusammengefasst, Altersstufen von Mira einzeln ausgewiesen. |
| [rollen.json](rollen.json) | Die 16 zusätzlichen Einträge für `WHO` in `scripts/campaign-texts.mjs`, jeweils mit Schlüssel und beiden Anzeigenamen. Die Zuordnung zu konkreten Stimmen gehört zum Einbau. |

### Von der Szene zur Spielhandlung

Jeder Dialogblock hat seine ursprüngliche redaktionelle `id`. Über `spiel_ids` findet man den genauen Wortlaut in der Importliste. `rolle` und `speaker` bestimmen die Stimme, `anzeige` und `anzeige_en` die Untertitel. Bei Tezcas erstem Ruf in Land 7 bleibt die Stimme bis zu Miras Frage anonym. Im Spiel dafür den vorhandenen Schlüssel `speaker.mountain` verwenden. Die 60 entfallenen Spielkennungen stehen in `migration.entfallene_spiel_ids`.

Jeder Auftrag hat eine `spiel_id`. Für `l6_q_bo` ist das zum Beispiel `l6.q2`. Im Buch erscheinen `l6.q2.name` und `l6.q2.description`. Die Bitte hat die Kennung `l6.q2.ask`. Die Felder `verfuegbar_wenn`, `abschluesse` und `reaktionen` verbinden die Bitte mit den möglichen Ausgängen. Der genaue Zeitpunkt der Reaktion steht im Dialogblock und im Drehbuch. So spricht Bo erst bei der Festnahme, obwohl die Entscheidung schon beim Abflug des Falken fällt. Die Bedingungen sind Regie in Prosa und müssen in die Missionslogik übersetzt werden.

Bei allen 37 Aufträgen ergeben sich Erfolg und Gesinnung aus der vollzogenen Tat. Untätigkeit, Fristablauf und misslungene Hilfe bleiben ohne Wertung. Eine Tat einmal werten, auch wenn sie gleichzeitig eine allgemeine Weltreaktion auslöst. Vor einer unumkehrbaren Tat die konkrete Folge sichtbar machen. Beim Ausführen erneut prüfen, ob die Beteiligten, Gegenstände und Ziele noch verfügbar sind.

| Auftragsart | Anzahl | Mögliche Abschlüsse |
|---|---:|---|
| Hilfe | 17 | Erfolgreiche Hilfe zählt gut. |
| Entscheidung | 11 | Der tatsächlich gewählte Weg zählt. |
| Frevel | 6 | Nur die gezielte schädliche Tat zählt böse. |
| Gelegenheit | 3 | Beide Baupläne, beide Verwendungen der Wäschekiste und das Trommelsignal sind neutral. |
| **Gesamt** | **37** | **28 gute, 17 böse und 5 neutrale Ausgänge** |

Die Endungen `.g` und `.b` sind teils ältere Sprachkennungen. Maßgeblich für die Wertung ist `abschluesse`. Insbesondere gehören `l2.q4.b` zum verlorenen Räucherhaus ohne Abschluss und `l3.q4.b` zum neutralen Signal. Die beiden Ausgänge von `l6.q1` und `l7.q2` sind jeweils neutral. Für die Verlosung gibt es beim Gewinn keine gesprochene Erfolgszeile. Die Reaktion kommt erst beim Aufbruch.

## Abnahme je Land

| Land | Was im Spiel zu prüfen ist |
|---|---|
| **1 · Das erste Wunder** | Die Hand ist nur der Mauszeiger. Das Tier schläft bereits hinter der Düne. Beim Gebet wachen beide auf. Der Tisch bleibt bis zum ersten Griff stehen. Miras Ruf unterbricht Hilfe und Begrüßung. Namen vor dem Holzgespräch nachholen. Oda antwortet erst, wenn Mira bei ihr ist und der Tisch auf dem Platz steht. Bereits geleistete Arbeit und beide Reiseziele zählen. Auch bei früher Abreise die Heimkehr genau einmal ausrufen. |
| **2 · Kleine Bucht** | Bei ausgelassener Kreaturlektion hier nachholen. Am Schild zählt der erste Korbtausch. Beim falschen Gewicht zählt der erste betrogene Kauf. Beim Brand Regen oder Bottich anbieten. Wenn das Haus verloren geht, spricht Hein nur an der Grenze. |
| **3 · Fjell** | Bei Entnahme der Klammer bleibt Grit in Murrdal, der Rabatt folgt erst bei Lieferung. Veits Tod zählt nur nach dem gezielten Fressbefehl. Seine Frau erscheint nur am nächsten Morgen nach dem Handel. Nach jedem Abschied klopft **Oda** am Wagen vor und Mira antwortet im selben Takt. |
| **4 · Hoher Fjell** | Erpressung erfordert einen neuen Angriffsbefehl auf die bereits besiegte Butterblume und drei weitere Sekunden ohne Rückruf. Die bisherige Prüfung auf 50 Sekunden Nähe ersetzen. Hromms Zugeständnis sofort und einmal ausspielen. Freundschaft wählt den guten, Erpressung den bösen Abschied. Bei offenem Ring zählt die Gesinnung. Oda erhält das Horn immer. Hromm und die Kuh reisen nur bei Freundschaft mit. |
| **5 · Blütenküste** | Kios Steg ist frisch gestrichen, die Rückwände sind roh. Am Spiegel entscheidet die erste sichere Einfahrt. Der Hafenmeister öffnet zunächst ein Los. Erst nach der letzten Lieferung beim Aufbruch kann er den Betrug entdecken. Zufallssieg ohne Tausch bleibt folgenlos. Eroberung wählt immer den Handel um die Fischerboote, friedliche Übergabe bei guter Gesinnung den langen Abschied, sonst den kurzen. |
| **6 · Der stille See** | Bo und elf Soldaten. Abweisen oder abwarten gibt weder Tribut noch Gesinnungspunkte. Verliert Ioshi ihre letzte Stadt vor dem Abflug, entfällt der Verrat. Nach Abflug mit Liste je eine Zahlung und eine Festnahme, auch bei späterem Stadtwechsel oder früher Abreise. Bei erfolgreicher Verteidigung von Mondsteg eine Besitzreaktion und eine Spiegelreaktion wählen. Heimfahrt beenden oder Kinder zu Fuß abholen. Das Wiedersehen gibt es einmal. |
| **7 · Schwarzer Strand** | Früher Stadtgewinn ersetzt die 20-Minuten-Meldung. Bei schon gewonnenen Städten entfallen beide. Nur die versiegelte Erztruhe lässt sich auf die beiden belegten Plätze stellen. Beim Ablegen geht die zweite Truhe zur Werkstatt, ersatzweise zum Dorfzentrum. Ohne Verdrängung fährt das Paar mit und der Spieler erhält kein Erz. Nach dem gemeinsamen Ruf versperrt der Felssturz die Fahrrinne. |
| **8 · Lindra** | Jede der drei Städte löst einen Riegel. Lava ist nur gegen die noch feindliche Hohe Esse mit intakter Mauer möglich. Der letzte Riegel beendet den Kampf, sichert den Stein und hält die Gesinnung nach dem Stadtgewinn fest. Tezca klopft wie Oda am Wagen. Erst Miras zweite Bitte gibt den Tisch frei. Beim Absetzen hört man die Tischbeine wie am Strand. Im bösen Ende ist die vierte Person nach `kasse` die Frau mit der Tafel. |

Die Flasche erreicht Lindra direkt im Gepäck oder nach dem Wurf ins Meer und der Bergung in Land 5. Bleibt sie zurück, entfällt das Geschenk. Bei fehlender Grit bleiben die Widerlager für das neutrale Ende sichtbar. Beim letzten Tischgriff darf das Ergebnis in keinem der drei Enden noch wechseln.

## Einbau und Tests

1. **Missionsregeln** in `src/sim/lands/*/mission.py` und die zugehörigen Ereignisse anpassen. Die sechs neuen Aufträge belegen jeweils `q5` in Land 2, 3, 4, 5, 7 und 8. In Land 1 bleibt Bero `q1` und die Backplatte `q2`, obwohl die Backplatte im Drehbuch zuerst steht.
2. **Gesinnung** in `src/sim/systems/goals/actions.js` prüfen. Für die regulären Abschiede und Enden die fortlaufende Gesinnung anstelle der bisherigen Dreiviertelmehrheit in `landSide` verwenden. Die Ausgangswerte sind einschließlich +35 und −35, intern +350 und −350. Die besonderen Abschiede in Land 4 und 5 haben Vorrang. `heedOf` für die Beraterreihenfolge separat prüfen. Neutrale Ausgänge sind kein automatischer Rat für Flaum oder Ruß.
3. **Gesprächsfolge** in `src/sim/systems/goals/talk.js` anpassen. Den Verweis auf `l4.rule` entfernen. Nach den Abschieden die bedingten Szenen berücksichtigen, besonders `l1.missed` zwischen den beiden Abreisezeilen, `l3.window1–4`, `l4.horn1–3` und gegebenenfalls `l4.voyage1–2`. Nach Land 7 bleiben `l7.mistake` und `l7.heard`. Am Berg ist die Reihenfolge von `end.0` genau `k l a b c i j d e f g h`. In `src/render/ending/plan.js` die beiden Einstellungen `end.n10` und `end.n11` zwischen `end.n3` und `end.n4` ergänzen. `end.g4v` ersetzt `end.g4` ohne Freundschaft.
4. **Texte** nach Ergänzung von `WHO` mit `scripts/campaign-import.mjs` und `scripts/campaign-texts.mjs` aus der dann aktiven CSV generieren. Die fest erwarteten 521 Einträge in `tests/sim/texts.test.js` beziehen sich auf die alte Importliste. Die neue zählt 608. Doppelte Einblendungen mit vorhandenen Sprachschlüsseln vermeiden. Das gilt etwa für Landestitel, Sprecherhinweis und Endtitel.
5. **Stimmen** mit der folgenden Aufnahmeliste abgleichen. Nach dem Einbau Untertitel, Wortzeiten, Sprachwechsel, fehlende Stimmen und stumme Momente für alle Varianten testen.

### Aufnahmen

Die 488 Blöcke im Drehbuch enthalten 486 gesprochene Texte und zwei Tonereignisse. Vier Texte aus Land 7 erscheinen unter je drei Spielkennungen. Dieselbe Aufnahme und dieselben Wortzeiten für die drei Kennungen verwenden. Das Echo `l3.joke1` kommt aus Hromms `l3.north`, `l4.in2` aus Butterblumes Kuhruf.

| Feld `aufnahme` | Je Sprache | Verwendung |
|---|---:|---|
| Neu aufnehmen | 129 | 76 neue, 47 umgeschriebene und 6 mit anderer Rolle besetzte Texte. |
| Kontext prüfen | 352 | Wortlaut und Rolle sind gleich geblieben. Alter, Anspiel und Betonung vor Wiederverwendung anhören. |
| Altersvariante | 40 | Fünf allgemeine Mira-Meldungen für 9, 11, 13, 15, 18, 21, 24 und 27 Jahre. |
| **Gesamt** | **521** | **Aufnahmeplätze pro Sprache**, einschließlich möglicher Wiederverwendung. |

Nur `de` bzw. `en` sprechen. `take` ist die Aufnahmebezeichnung. `spiel_ids` enthält die zu bedienenden Schlüssel, getrennt durch Leerzeichen. Das Kind am See und das Mädchen in Odas altem Haus sind verschiedene Personen. Den Dorfbewohner am Altar und beim Ruf über den Platz gleich besetzen.

Die bisherige Verarbeitung in `scripts/audio/speech/` braucht die neuen Rollen in `voices.json` und eine Auswahl der Mira-Varianten nach Land. `all.py` vergleicht beim Überspringen vorhandener Aufnahmen die Kennungen, Rollen und Regieanweisungen. Eine reine Wortlautänderung kann dabei durchrutschen. Für neue Aufnahmen einen frischen Arbeitsordner nutzen oder vor Wiederverwendung den tatsächlichen Text und die Stimme mitprüfen. Bei der Installation Wortzeiten und gemeinsam verwendete Dateien je Sprache kontrollieren.

### Zwei vollständige Probeläufe nach dem Einbau

- **Vorteile ausnutzen.** Die eigenen Interessen verfolgen, ohne Grausamkeiten für Punkte zu wiederholen. Ioshis Städte noch vor Bos Angebot gewinnen und in Lindra Hohe Esse zuerst nehmen. Prüfen, ob der hohe Stuhl trotz beider entfallener Gelegenheiten erreichbar bleibt.
- **Helfen und auch einmal scheitern.** Den Brand verlieren, Bo abweisen, einen Auftrag verpassen und mindestens eine Bitte erst nach erfüllter Handlung erreichen. Kein automatischer Gesinnungsverlust. Die Grenzwerte −36, −35, −34, +34, +35 und +36 am letzten Riegel zusätzlich mit allen drei möglichen letzten Städten testen.
