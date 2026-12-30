# Einbau und Abnahme

[Zurück zu den Drehbüchern](README.md) · [Aufnahmeliste](dialoge.csv)

## Was in die neue Version gehört

Diese Notizen ergänzen die Regie. Die Missionen unter `src/sim/lands/<Land>/` liefern Karten, bestehende Bedingungen, Belohnungen und Zeitfenster. In der CSV steht zu jeder Zeile der Anlass. Die folgenden Änderungen betreffen vor allem `world.py` für die Aufstellung, `mission.py` für die Auslöser und `index.js` bzw. `lands/cast.js` für die sichtbaren Reaktionen. Neue Radien und Werte sind Startwerte für den Spieltest.

1. Alle Einträge aus der CSV in der angegebenen Reihenfolge in [texte.md](../texte.md) überführen. `ui` in die Titeltabelle, `any.*` mit Auslöser in die letzte Tabelle, sonst ID, deutsche Rolle, Deutsch und Englisch. Die bisherigen `l1.in5` bis `l1.in8` und `l1.e2` samt Auslösern, Verweisen, Untertiteln und Clips entfallen. Kein sprechender Baum. Sprach- und Porträtzuordnungen bei jedem Rollenwechsel prüfen.
2. In `scripts/campaign-texts.mjs` die Besetzung unten ergänzen. Dann `node scripts/campaign-texts.mjs` ausführen. Die generierten Wörterbücher und `src/sim/data/lines.js` gemeinsam austauschen. `sfx` und `echo` behalten ihren Untertitel und ihre ID. Dieselbe englische Orts- und Namensschreibung wie in `src/i18n/en/goals.js` verwenden.
3. `linesOf` in `src/sim/systems/goals/talk.js` liest aus der Dokumentreihenfolge nur reine Nummern oder genau einen Buchstaben hinter dem Präfix. Bei `l2.in` die Zeile `answer` nach `in2` einschieben. Bei `l7.in` gilt 1, 2, 4, 5, 3. Bei `end.0` gilt a, b, c, i, j, d, e, f, g, h. Benannte Reaktionen wie `bread` oder `home1` an ihrem Ereignis explizit aufrufen. Keine alphabetische Sortierung, keine parallele zweite Ausgabe durch das Standardsystem.
4. Überblendungen zeigen zwei im Spiel gestellte Zustände. Für einen gezeichneten Gegenstand, ein geöffnetes Bild oder eine zerbrochene Schaukel reichen zwei Objektzustände. Blicke, Bewegung, Sitzen und Warten können über Richtung, Zielpunkt und vorhandene Posen laufen. Keine vorproduzierten Videos voraussetzen. Bei reduzierter Bewegung Kamerafahrten und Schütteln durch feste Einstellungen, Licht oder Ortsmarken ersetzen.

| Rolle | Schlüssel | Englisch | Zuordnung im Bild |
|---|---|---|---|
| Beter | `worshipper` | Worshipper | Erwachsener am Altar oder auf dem Platz |
| Mädchen | `seeker` | Girl | Sucherin, Kind am Rodelhang, Kind beim Maler bzw. Hühnerhüterin des aktuellen Landes |
| Frierender | `shiverer` | Villager | Besitzer des Hemds |
| Angler | `angler` | Angler | Mann am Bach |
| Wache | `sentry` | Guard | `dozer` im Fjell, Soldat bei Herde bzw. `catman` am Schwarzen Strand |
| Nachbar | `neighbour` | Neighbour | Bewohner der sonnigen Seite |
| Wartender | `waiter` | Waiting man | Mann an der Laterne |
| Teefrau | `teatime` | Tea seller | Frau mit dem Kessel |
| Schiffer | `skipper` | Boatman | Mann unter dem Boot |

Der Sprachschlüssel bestimmt die Stimme. Als Kameraziel dient die jeweilige Figur vor Ort. Weder die Sucherin aus Land 1 noch die Wache aus Land 3 reist für eine spätere Entdeckung mit.

## Wie die Gespräche laufen

- **Ankunft** · Die Steuerung ist frei. Bei frühem Eingreifen veraltete Anweisungen streichen. Ein Aufruf um Hilfe, die tatsächliche Handlung und ihre Reaktion müssen in dieser Reihenfolge verständlich bleiben. Sprachende, Untertitelende oder bewusstes Überspringen gelten als Ende einer Zeile. Keine festen Pausen nach der Länge der deutschen Aufnahme.
- **Auftrag** · Erst die Bitte, dann die kurzen Vorschläge, bevorzugte Begleitstimme zuerst. Zusätzliche Antworten wie `rule` und `rako` stehen direkt nach der Bitte. Beide Wege, Bedingungen und Fortschritt sofort im Buch anzeigen. Nach der Entscheidung ausstehende Vorschläge streichen und nur das erreichte Ergebnis sprechen. Bei verpasster Frist keine Ablehnung erfinden. Wenn eine Variante durch den Spielstand unmöglich wird, ihren Hinweis und die zugehörige Wertung deaktivieren.
- **Entdeckung** · Die Kamera muss für eine beiläufige Bemerkung bereits am Ort sein. Als Nähe für neue einleitende Zeilen gilt ein sichtbares Motiv mit Kameraziel bis 25 m entfernt. Ein Eingriff wirkt auch ohne Einleitung. In diesem Fall direkt zur Folge springen. Pro Entdeckung nur ein Ausgang, eine Belohnung und eine Reaktion. Bei Kollisionen kommen Gefahr und unmittelbare Spielreaktion zuerst, dann Handlung, danach Tipps und beiläufige Stimmen. Abgelaufene Hinweise verwerfen.
- **Abschied** · Vor dem Kartenwechsel die für den Zusammenhang zwingende Szene des Landes abschließen. Aus den abgeschlossenen Nebenaufträgen der Länder 1 bis 7 wie bisher `landSide` bestimmen. Bei mindestens drei Vierteln in eine Richtung gilt diese, eine entgegengesetzte eindeutige Gesinnung führt zur Mitte. Sonst entscheidet die Gesinnung. Die kleinen Entdeckungen zählen über die Gesinnung. Sie ersetzen keinen Nebenauftrag.
- **Speichern** · Für jeden mehrteiligen Austausch den nächsten Einsatz, für die Welt den bereits vollzogenen Zustand sichern. Beim Laden keine doppelte Belohnung, keine zweite Ankunft. Bei Bedarf ab der letzten unterbrochenen Zeile fortsetzen. Überspringen setzt den passenden Weltzustand und verwirft den Rest des Gesprächs. Die beiden Tischhandlungen bleiben beim Spieler.

## 1 · Strand

**Einstieg** · Flaum begrüßt den Gott und erklärt das Ziehen. Ruß stellt sich nach dem Ziehen vor. Auf Drehen und Heranzoomen folgt Miras Gebet. Der Spieler kann die Übungen überspringen. Hebt er gleich den Tisch an, entfallen offene Übungen und Miras Gebet. Mira ruft Oda, die Kreatur wacht auf.

**Erstes Wunder** · Beim ersten Anheben läuft Mira zu Oda. Der Tisch muss im hellen Kreis auf dem Dorfplatz stehen (Radius 9 m). Sobald Mira Oda erreicht hat oder der Tisch dort fünf Sekunden steht, folgen `t1.ok`, `return1` und `return3`. Bei falscher Ablage weist Ruß nach 20 Sekunden auf den Kreis hin. Das Holzlager liegt 16 m nördlich des Tischziels.

**Holz und Arbeit** · Zuerst sprechen Bero, Oda und Flaum (`bench1`, `t2`, `timber1`). Fehlt nach 25 Sekunden noch Holz, folgen `bench2`, `bench3` und `timber2`. Zwei private Stapel mit je 200 Holz bei den beiden Villen. Erst beim Einlagern einen Stapel verbuchen und den Haushalt für zwei Minuten als kalt markieren. Feuersymbol am jeweiligen Haus löschen, Oda bietet einmal den Herd im Backhaus an. Kein zweiter Abzug bei Umlagerung. Der Ziegelofen am Bauplatz und Odas Backofen sind getrennt. 400 eingelagertes Holz erfüllt `t2` aus jeder Mischung. Für `t3` erst die Villa im Menü zeigen, dann die Platzwahl. Nur bei arbeitender Erntekolonne `labour` anbieten. Vor der letzten Versetzung den Ernteausfall anzeigen. Ohne Feldarbeiter pausiert die Ernte. Auf der Baustelle zählen die tatsächlichen zusätzlichen Arbeitskräfte. Sobald die Villa steht, können die Leute zurück. Für den Balancetest je einmal +1 für reguläre Beschaffung bzw. Bau ohne Zwang oder −1 für Diebstahl bzw. Abziehen der letzten Feldkraft mit `add_alignment` ansetzen. Bei bereits fertiger Villa den Bauhinweis auslassen.

**Kreatur und Heimkehr** · `smell/invite` beim ersten Griff auf Miras Figuren-ID umstellen. Spielerbefehle gehen vor. Bei hochgehobener oder unerreichbarer Mira an der letzten begehbaren Stelle warten. Die Lektion startet nach dem Hausbau, sobald das Tier sitzt, bei Nacht oder nach 25 Sekunden. Nur bei zweimal sichtbarem Hinsetzen `sit`. 60 Streicheleinheiten einschließlich früherer Eingaben zählen. `free` beendet nur das Folgen. Forst und Feld erfordern zwei gleichzeitig zugeordnete Erwachsene. Auf `t6.ok`, `home1` und `home2` folgt eine Pause. Erst dann kommen `home3` und `home4`, bei offenen Zielen später `sail1–2`. Ist ein Ziel schon vorher erfüllt, den Sieg vormerken und nach `return3` einen Dorfbewohner am Platz fragen lassen. Kein zweites Gespräch am Altar. Beide Siegbedingungen aus dem [Drehbuch](land-1.md#vor-der-überfahrt) gelten unverändert. Zwischen Reiseziel und Abfahrt bleibt die Insel spielbar. Nach genau einem Abschied folgen immer `depart1–2`.

**Nebenwege** · Beros Auftrag öffnet frühestens 40 Sekunden nach dem Streicheln, Odas frühestens vier Minuten nach dem Tisch. Beim Hochheben spricht Bero den Gott an. Sobald er in der Hand 15 m erreicht, reagiert er auf die Aussicht. Erst das Absetzen wertet den Erfolg. Die Backplatte und der Opferstein verwenden dieselben Radien wie bisher. Die Nachtmahlzeit `pot` beim tatsächlichen Tisch auf dem Platz anbieten. Den bisherigen Vorratscheck und die 40 Sekunden Abstand beibehalten. 500 Nahrung bei mindestens 600 Bestand genau einmal ausbuchen. Der dritte Baum im Meer erhält eine sichtbare Fischreaktion. Keine Stimme vom Baum. Vor dem ersten Wunder konkurrierende Stimmen und Ankünfte am Strand zurückstellen.

## Die Flasche über drei Länder

| Handlung | Zustand bei der Weiterreise | Sichtbare Folge |
|---|---|---|
| In Land 1 ignorieren | beide Merkmale aus | Kein späterer Fund, kein Brief. |
| Nach `home2` am Strand aufheben und beim Gepäck am Tisch absetzen | `letterSafe` an, `bottle` aus | `turn` beim ersten Griff, `k2.g` beim Ablegen. Mira packt die Flasche ein. |
| Nach dem Griff ins Meer werfen | `bottle` an, `letterSafe` aus | `k2.b`, Flasche entfernen. Einmaliger Fund am Westufer von Land 5 möglich. |
| In Land 5 liegen lassen | `letterSafe` bleibt aus | In Lindra gibt es keinen Brief. |
| In Land 5 die gefundene Flasche anheben | `letterSafe` an, Fund verbraucht | `bottle` und `bottle2` aus Land 5. Nur das Etikett wird gelesen. Beim Verstauen Weltobjekt entfernen. |
| In Lindra mit `letterSafe` anlegen | `letterRead` nach der Szene | Nach `e1` genau einmal `letter`, `letter2`, `letter3`. Ein gelesener Brief ändert weder Schaukel noch Endwahl. |

Für die sichere Ablage in Land 1 höchstens 5 m zum Gepäck am versetzten Tisch und ein tatsächliches Absetzen verlangen. Den ursprünglichen Strandpunkt als Ziel entfernen. In Land 5 `ashore` nur mit `bottle` und ohne `letterSafe`. Beide Merkmale über die Landwechsel mitnehmen. Beim Laden alter Spielstände bedeutet ein fehlendes neues Merkmal „aus“. Eine alte Flasche im Meer darf einmal auftauchen.

## 2 · Kleine Bucht

- **Treppe und Rede** · `in2` oben, `answer` unten, dann `in3–4`. Der Übergabepunkt auf dem Absatz verkürzt beide Wege. Bei vier Felsen innen die Träger über den eigenen Platz schicken. Den Gegenverkehr nur auf freier Treppe auslösen. `rehearse` nach fünf der vierzig ruhigen Sekunden am Rednerstein, höchstens einmal. Schaden unterbricht das Proben. Ein Einschlag dort beendet den Versuch sofort. Pims Zusage erhöht die Angst wie bisher. Sie ersetzt die Gewinnbedingung des Dorfs nicht.
- **Bank und Brand** · Vor dem Versetzen der Bank Lotte und Hein aufstehen lassen. Am Kap schauen sie aufs Wasser, am Altar nimmt ein Betender Platz. `q4` nur bei vorhandenem Räucherhaus. Nach 150 Sekunden kann das Feuer den Betrieb zerstören. Erst dann gehen die fünf an die Grenze. Ihre Aufnahme bleibt offen. Bei gelöschtem Brand vor der Bitte auf die gelöschte Stelle reagieren, keine Warnung nachreichen.
- **Kleine Szenen** · Salzfisch beim Futter in Salzhaken zeigen, ehe Hein dem Tier hinterherruft. Beim Hemd die Aufhängung wechseln. Am Bach je nach Ausgang drei Fische ans Ufer setzen oder beim blockierten Eimer den Schwimmer untertauchen lassen. Bei bereits abgewanderten Figuren keine unrealistischen Rückwege allein für einen Kommentar auslösen.

## 3 · Fjell

- **Warnung und Tor** · `e1` mit der tatsächlichen Warnminute der ersten Nordwelle koppeln. Eine Verschiebung durch `q1.b` verschiebt auch den Ruf. Nach dem ersten Angriff nur `e2` oder `e7`. Für `e4` den erfolgreichen Öffnungsvorgang am intakten Tor abfragen. `e5` nur für das gewaltsam zerstörte Tor von Grimholt. Keine Reaktion auf ein anderes Tor.
- **Widerhall** · Bei `q1.g` das „HALLO“ in Hromms eigener Pause zurückwerfen. Danach bei der ersten geeigneten Warnung aus Norden einmal `north` und den Nachhall `joke1` einplanen. Den Richtungsteil einer normalen Warnung dabei nur einmal sprechen. Für `q1.b` Platz für die Kreatur vor dem Geröll lassen. Keine Zusatzwarnung bei beendetem Kampf.
- **Dorf und Pass** · Bei `q2` den großen Stein als Grenzstein kennzeichnen. Stehen beide Figuren am Amtssitz, erscheint die Mütze und `joke2` läuft, der Auftrag bleibt offen. Der zweite Schneemann am Rodelhang hat ein eigenes Objekt. Bei beiden Wegen von `q3` bleibt `grit` für Lindra gesetzt. Bei der Trommel folgt Ulf dem Gegenstand. Nachts am feindlichen Tor Wachen zurückziehen und den vorhandenen Angriffsaufschub verwenden. Bei neuem Angriff wieder besetzen.

## 4 · Hoher Fjell

- **Ring** · Ein gültiger Kampf führt nach drei Sekunden zu genau einer Reaktion, solange der Auftrag offen ist. Nach Sieg `won`, nach Niederlage `lost`. In beiden Fällen zwei Minuten für Heilen oder Streicheln. Nur nach Sieg das Festhalten mit 50 Sekunden Nähe bis spätestens Sekunde 80 ermöglichen. Zeitablauf ohne Wahl erlaubt einen weiteren Versuch. Den Waffenstillstand bei der Einladung nicht mit einer automatischen Entscheidung verwechseln.
- **Donnerstett** · `e4g` bei `hrommGood` und nichtnegativer Gesinnung. `e4b` bei `hrommBad` und negativer Gesinnung. Hromm demobilisiert in diesem Fall die halbe Wache. Sonst `e4n`. Bei späterer eindeutiger Entscheidung einmal in die neue Beziehung wechseln. Beim Abschied weder Ringkampf noch Freundschaft voraussetzen.
- **Außerhalb des Rings** · Joruns Warnung setzt ein noch gefährdetes Mauerstück voraus. Nach Ankunft den Riss bzw. die Räumung zeigen. `rule` gehört zum Quellwirt, beim Öffnen des Zulaufs erscheinen Stiefelpaare. Ennas Schwester wartet sichtbar auf der Mauer. Beim zweiten Brot winkt sie vom Tor. Für die Schafszene Bero in Hörweite bringen. Den zweiten Baum auf der sonnigen Seite im bisherigen 9-m-Bereich markieren. Den Streit beim Entfernen des ersten Baums abbrechen.

## 5 · Blütenküste

- **Seidenhafen** · Die Stadt bleibt das einzige Pflichtziel. Beim ersten übertroffenen Eindruck die Blickrichtung von Ioshi und Kio auf das Westufer legen. Bei `q1` anfangs Lücken zwischen den Bäumen zeigen. 16 Bäume im Umkreis von 22 m schließen den Sichtschutz. Bei höchstens zwei liegt die Rückseite frei. Ioshi hilft Kio nach dem Verlust an Eindruck beim Streichen. Beim bisherigen Ereignis `proud` sind die Rückseiten fertig.
- **Bühne, Riff, Wiese** · Die sichere Einschlagzone neben der Bühne markieren. Zwei Einschläge ohne Tote leeren den Platz. Eine tanzende Kreatur zieht das Publikum an. Der Spiegel leitet das Boot entweder durch das Riff zum Kai oder zum eigenen Ufer. Nur am Schrein `petal` setzen. Das Nebellicht weiter westlich ist davon unabhängig. Bei `q4` die Bahn und die 120-m-Marke zeigen. Vor dem Felswurf die Kinder seitlich aus der Flugbahn nehmen. Beim guten Ausgang landet ein Kern knapp hinter der Marke.
- **Galerie** · In Minute 45 bei ruhiger Lage `e5 → portrait → portrait2 → portrait3`. Beim früheren Sieg vor dem Abschied nachholen. Eine einzige beschnittene Bildtafel genügt. Die fehlende Hälfte erst am Schlussstein zeigen. Die Zeilen brauchen weder Kios Auftrag noch das Spiegelwunder.
- **Löwe** · Nach `e2` bei 20 Sekunden friedlicher Nähe bis 12 m beide Tiere setzen. Ioshi ruft ihren Löwen beim Namen. Kurze Pause, beide bleiben sitzen. Bei einem neuen Spielerbefehl oder einem Angriff sofort freigeben. Kein Tier spricht.
- **Brot** · Ab Minute 30 mit Bevölkerung in Seidenhafen zeigt die Marktansicht Oda am Stand und Kio mit einem leeren Korb und Krümeln am Hemd. Die Bestellung kommt vom Kai. `joke2 → bread`. Die 200 Nahrung aus der Backstube einmal dem Dorf gutschreiben. Das alte `sulk` für diesen Besuch entfällt. Während dieser kurzen Szene Kios Rückkehr zur Leiter aussetzen. Ist Kio anderweitig gebunden, auf die nächste freie Gelegenheit warten.
- **Bild für den Vater** · `Pmodel` bleibt die Eiche. Bei `Ppainter` eine greifbare Staffelei ergänzen. Rotes Dach hinter der Eiche und ein Brett an zwei Seilen zeigen. Von der zweiten Markierung etwa 8 m rechts sieht man beides. Die Ansicht von der Staffelei her auf Haus und Baum einrichten. `sketch` spricht das Kind. Für `k1.g` die Staffelei bis 3 m um die Markierung absetzen, Eiche innerhalb von 2 m an ihrem Platz. Kind und Maler folgen. Fertige Skizze einblenden. Für `k1.b` die Eiche mindestens 12 m entfernen oder endgültig verwerten. Seile und Brett bleiben zurück. Bei bloßem Anheben keine Wertung. Bei kleiner Versetzung den ursprünglichen Pflanzplatz markieren. `k1_back` darf keine zweite Eiche erzeugen. Das alte Versetzen des Baums um höchstens 6 m zählt nicht mehr als Hilfe.
- **Laterne** · Vier Steine stehen bei `Ptower`, zwei liegen daneben. Das Licht hängt automatisch auf der höchsten Lage. Erst bei sechs Steinen reicht es über den Vorsprung. `k2_done` führt die Boote herein. `k2_fallen` löscht das Licht, die Boote drehen ab. Den Turm mit den bisherigen Stapelregeln bedienen. Ab dem ersten Blick zum Turm ein lokales Nebelfeld und die Boote draußen zeigen. Für den Tagesbetrieb genügt eine Nebelbank, kein erzwungener Wechsel der Tageszeit. Beide Rufe kommen vom Boot des Vetters.
- **Flasche** · Die Netze bei `Pbottle` liegen am Westufer. Erst der Griff löst den Wiederfund aus. Siehe die [Folgen der ersten Entscheidung](#die-flasche-über-drei-länder).

## 6 · Der stille See

- **Ankunft** · Nuri und Kinder im Norden bei `Pferry2`, Eltern im Süden bei `Pferry1`. In `lake/world.py` den Startpunkt von Nuri und in `lake/mission.py` auch `post("nuri", …)` ändern. Das Boot liegt anfangs fest am Nordufer. Nach `e1` kommt `command`. Die Baupläne sind zwei Alternativen für ein Fundament. Die Reaktion auf Sirene oder Höllenschlund folgt erst dem tatsächlichen Bau.
- **Bo** · Zwölf Personen insgesamt, Bo zählt mit. Die dreiminütige Frist läuft ab Erscheinen der Fahne. Für `q2.b` nur eine aktive Abweisung zählen. Beim Ablauf ohne Wahl schweigen alle. Den Abendmarsch nur nach Aufnahme und bei anwesender Gruppe zeigen. Das Tier läuft beim ersten Halt einen Schritt zu weit. Erst dazu spricht Bo.
- **Angriff und Fähre** · In Minute 24 bei der ersten Sichtung laufen eine lange Welle und das Schwanken des Stegs der Landung voraus. `e2 → wave → q3.ask`. Das Boot löst sich im Norden und treibt leer zu `Pferry1`. Bei Freigabe greifbar machen. Am Nordsteg sammeln sich die Kinder zum Einsteigen. Für die Fahrt zwei Aufstellungen mit Überblendung und eine Bootsbewegung am geschützten Ufer nutzen. Am Altar bleiben die Kinder an Land und laufen mit Nuri los. Danach ihren festen Posten lösen. Wer früher gewinnt, sieht erst beim Aufbruch die Segel und die Welle. Keine Schilderung eines ungeführten Kampfes.
- **Ioshis Hilfe** · `e5` nur nach tatsächlicher Hilfe bei der Verteidigung von Mondsteg. `aid` am bestehenden Ereignis `archers` mit `petal`, ab Minute 60, Mondsteg bei Ioshi und mindestens 20 Einwohnern. Zwölf Bogenschützen und acht Minuten Waffenruhe wie bisher.
- **Wasser** · Um `Pcount` Brunnen, Regenfässer und eine schmale Rinne darstellen. Guter Weg durch Wasserwunder am Fassplatz. Für den bösen Weg den bisherigen 40-m-Kreis auf die sichtbare Rinne beschränken, vier Treffer im Wasser bis 5 m zum Einlauf zählen und je einen bleibenden Stein darstellen. Beliebige Steine im See zählen nicht. Kein Eingriff in die Wassersimulation nötig. Beim langen Wurf ist die Flugstrecke maßgeblich. Bei den Laternen steht der Wartende am beleuchteten Mast. Am anderen Ufer wird die Frau erst im Licht sichtbar.

## 7 · Schwarzer Strand

- **Landung** · Die Reihenfolge der fünf Zeilen folgt dem Blick vom Tisch zu Kolm, zu den Kindern und zurück zur Verteidigung. 20 Minuten halten oder vorzeitig eine Stadt gewinnen. Für das zweite Ziel beide Städte gewinnen. Bei gleichzeitiger Erfüllung den überholten Marschbefehl `e3` auslassen. Nur wenn vor allen vier Wellen Beben zu hören waren, meldet sich Ixa mit `e5`. Keine Warnung vor ausbleibenden Angriffen.
- **Schächte und Kiste** · Für eine vollständige Abdichtung alle vier offenen Schächte abdecken und den fünften geschlossen halten. Am fünften nach zehn Sekunden offenem Schacht den bösen Ausgang werten. Bei bereits gewonnener Glutwacht keinen Angriff auf die eigene Mauer vorschlagen. Die Kiste mit Kissen nur anbieten, solange Kolms Truppe die Stadt hält. Die drei Minuten Pause beginnen bei Lieferung.
- **Ernte und Lager** · Bei Sefa die eine reife Tomate in der Schale von der Pflanze im Beet unterscheiden. Beim Opfer die Menschen der Schale zum Altar folgen lassen. Am grünen Rauch den Topf und die fehlende Menge bis 600 Nahrung anzeigen. Nach Lieferung die nächste Welle um neun Minuten verzögern. Bei Entzug des Topfs die trockene Gerste beim Koch lassen.
- **Entdeckungen** · Bei Tezcas Wolf im vorgesehenen Zeitfenster zwei Schafe am Rand der Herde aufstellen. `joke1 → wolf`, die Schafe laufen vor dem Wolf zur Herde, dann `wolf2`. Den Atem am Krater nur bei Ruhe zeigen. `cat` kommt aus dem Zelt. Fisch und Katze haben eigene Ziele. Für den Tee erst nach zwei Sekunden gehaltenem Kessel über der Glut pfeifen lassen. Nur ein losgelassener Kessel in der Lava gilt als verloren.
- **Enthüllung** · Bei Schlacke `e6 → name`. Kolm trägt die Nachricht in eigener Stimme vor. Bei Schlacke als letzter Stadt vor dem Abschied einfügen. Pro Durchlauf genau eine Variante. Gut und böse beginnen mit je zwei Zeilen, neutral mit einer. Dann vier gemeinsame Einsätze mit den jeweiligen IDs aus dem [Drehbuch](land-7.md#auf-allen-wegen). Vor Miras Frage den Sprecher als „Stimme vom Berg“ bzw. „Voice from the mountain“ anzeigen. Erst hier Tezca selbst hören lassen. Immer mit `mistake → heard`, dem Tier an Miras Seite und dem hellen Ton abschließen.

## 8 · Lindra

**Drei freie Stadtziele** · `e1` direkt an `in5` anschließen und den bisherigen späten ersten Schritt vorziehen. Der Weg zum Berg führt durch die drei Stadttore. Jede Reihenfolge bleibt gültig. `e2` braucht eine wirkliche Welle aus Rußtor. `e3` nur vor dem Ende, die bisherige Waffenruhe bleibt. Bei der zweiten Stadt `e5` nur bei erneutem Beben. `e6` beim Blick von Rußtor und `e7` bei Hohe Esse sind unabhängig. Beim letzten Tor die Belohnungen auszahlen, überholte Warnungen verwerfen und in den Raum wechseln.

**Erinnerungen** · Oda in `world.py` und `mission.py` durchgängig mit 86 führen. Teo ist 78 und war bei der Flucht 20. Dieselbe Oda für Mole, Markt, Leiter und Tür verwenden. Teo zum tatsächlichen Standort von Oda bringen. Beim Markt für den Sockel fünf der sechs markierten Marktsteine am Altar verlangen. Falls gleichzeitig der Platz leer wird, den Sockel zuerst prüfen. Das eigene Zeichen verdeckt dann die Inschrift. Das neue Haus zählt auch, wenn es bei Auftragsbeginn schon steht. Die Säulen müssen vom Spieler stammen. Grit am Riegel braucht `grit`, Butterblume am Hafen `friend` oder `vassal`. Der Ausgang der Schaukel bleibt auch nach dem Brief erhalten.

**Schlussstein** · Erst bei gewonnenem Rußtor Tezcas Finger in der Felsspalte zeigen. 20 Sekunden innerhalb von 3 m halten oder 15 m herausziehen. Mauerangriffe über Stein oder Leiter nur anbieten, solange Hohe Esse tatsächlich verteidigt wird. Bei bereits gewonnener Stadt bleiben Entlastung und Wiedersehen möglich. Beim Öffnen des Raumes einen noch entfernten Stein sofort zurücksetzen, laufende Ausbrüche beenden, keine zweite Wertung. Tezcas sichtbare Hand ist die am Fels. Die Zeigerhand des Spielers bleibt für die Menschen unsichtbar.

**Letzte Handlung** · In `lindra/world.py` als Startpunkt für die Erprobung `Pentry8 = (365, 145)` auf dem Plateau um `Pkey = (372, 140)` vorsehen. Freie Fläche, Tischbreite, Reichweite und Kamerablick beim Einbau prüfen. Ziel ist das vorhandene `Ptable8 = (372, 148)`. Den Tisch vom ersten Strand als einziges greifbares Objekt dieser Aufgabe an den Eingang stellen. Kein zweiter Tisch am Ziel. Der bisherige Löffel und `Pspoon` entfallen aus der Mission.

1. `room` nach allen drei Städten. Den Trägern Platz zum Zurücktreten geben. Die Szene `end.0` bis Miras Bitte spielen oder überspringen lassen. Danach den Tisch freigeben und die freie Fläche neben Tezca markieren. Keine weitere Dialogwahl.
2. `last` verlangt den Griff und danach ein echtes `setDown` desselben Tischs bis 3 m um `Ptable8`. Durchtragen, Ablegen im Eingang, Verlust der Reichweite und andere Objekte schließen die Aufgabe nicht ab. Der Spieler hat beliebig viel Zeit. `glance` nach 60 Sekunden lenkt den Blick zu Tisch und Ziel. Bei Verlust des Objekts den letzten erreichbaren Ablageort wiederherstellen.
3. Das dumpfe Aufsetzen vom Strand wiederholen. `ending`, `reign` und die Schlussansicht einmal auslösen. `sideOf` bestimmt die Variante bei mindestens +350, höchstens −350 oder dazwischen. Nur mit `friend` gilt `end.g4`, sonst `end.g4v`. Pro Ende neun Zeilen, Abspann, passende `after.*` und freies Spiel.
4. Bei altem Spielstand im offenen Raum ohne `last` den Löffel entfernen und den vorhandenen Tisch einmal an den Eingang setzen. Bereits abgeschlossene Enden bleiben abgeschlossen. Bei neuen Spielständen Lage, Griffzustand und Fortschritt bewahren.

**Schlussbilder** · In `src/render/ending/plan.js` die Besetzung und Blickziele pro ID mit der CSV abgleichen. `stone` für den Tisch und Tezcas Hand verwenden. Das Licht des Spielers und die Zeichen der Götter erklären die Fernhilfe auch ohne mitreisenden Hromm. In der guten Variante die Schüssel erst nach der Entlastung reichen. Bei `g7` zur langen Tafel bei `market` wechseln. In der bösen Variante `stairs` mit Ratstisch, Wartenden und drei vorgelassenen Personen aufstellen. Das Zeichen am Berg ersetzt den Löffel als Blickziel. In der neutralen Variante erst den Querbalken, dann die gesetzten Keile zeigen. Ixa gibt das Kommando, Bero prüft den Halt. Die Einstellung braucht keine Grit. Bei `n8` den Morgen auf dem Markt zeigen. Blickziele und Requisiten in `sets.js`, `players.js`, `poses.js`, `index.js` und die Ablaufsteuerung in `src/game/epilogue.js` mitziehen. Alte Bildfolgen dürfen keine zusätzlichen gesprochenen Zeilen erzeugen.

## Kurze Anzeigen für die neuen Handlungen

Diese Hilfen sind stumm. Sie erscheinen nur am passenden Objekt oder bei der Vorschau einer Folge. Die Entdeckungen bekommen keine eigenen Pflichtziele.

| Ort | Deutsch | English |
|---|---|---|
| Privater Holzstapel | 200 Holz · In diesem Haus geht das Feuer aus. | 200 wood · This household will lose its fire. |
| Letzte Feldkraft | Die Ernte ruht, bis wieder jemand auf dem Feld arbeitet. | The harvest stops until someone works the field again. |
| Gepäck | Miras Gepäck | Mira’s luggage |
| Flasche | Für Oma. Erst in Lindra aufmachen. | For Gran. Open when we get to Lindra. |
| Maler | Staffelei | Easel |
| Freie Stelle am Hang | Von hier sieht man das rote Dach. | You can see the red roof from here. |
| Steinturm | Laterne · 4 von 6 Steinen | Lantern · 4 of 6 stones |
| Fährsteg | Nordsteg · Nuri und die Kinder | North landing · Nuri and the children |
| Wasserstelle | Regenfässer / Zulauf | Rain barrels / Inlet |
| Raum am Berg | Stell den Tisch auf die helle Stelle neben Tezca. | Put the table on the lit spot beside Tezca. |

Die Zahl am Turm läuft mit dem Stapel mit. Bei den zwei Wasserzielen jeweils nur den passenden Namen zeigen. Die vorhandenen Zielanzeigen für Entfernung, Dauer und Material bleiben im Buch verfügbar.

## Abnahme nach dem Einbau

- Textgenerator, Sprachabdeckung und Untertitel für beide Sprachen prüfen. Jede Bitte ohne Ton spielbar machen. Mit und ohne Überspringen, Maus und Touch sowie mit reduzierter Bewegung prüfen. Den Landwechsel direkt nach einem schnellen Sieg und nach weiterem freien Spiel auslösen.
- Land 1 vor der Begrüßung greifen, vorbeitragen, fallen lassen und erneut absetzen. Alle sechs Lernschritte früh und regulär auslösen. Holz aus Wald, Haushalten und gemischt prüfen. Arbeit, Kälte, Ernteausfall, Laune und beide Reiseziele im Balancetest messen. Die vier Wege der Flasche bis Lindra prüfen.
- Pro Nebenauftrag beide Ausgänge, zusätzlich Ignorieren und bei Bo den Fristablauf testen. Je kleine Begegnung beide Wege mit und ohne vorherige Einleitung prüfen. Bei den beiden neuen Objekten in Land 5 das Sichtfeld vom Maler und vom Boot aus kontrollieren. Für den Ring Sieg mit Hilfe, Sieg mit Festhalten, Niederlage mit Trost und Wiederholung ohne Entscheidung spielen.
- Alle drei Abschiede von Land 7 prüfen. In Land 8 alle sechs Stadtreihenfolgen, Raum vor und nach dem Griff, Laden beim Absetzen, drei Enden und die Hromm-Variante ohne Freundschaft testen. Teststände mit und ohne `grit`, `petal`, `friend`, `vassal` und `letterSafe` verwenden. Der Schluss muss ohne jeden Nebenauftrag verständlich bleiben.
- Die alten Erwartungen in `tests/sim/goals.test.js`, `tests/sim/story.test.js`, `tests/sim/land8.test.js`, `tests/sim/scripting/lindraTable.js`, `tests/game/epilogue.test.js` und `e2e/ending.spec.js` umstellen. Den tatsächlich gespielten letzten Griff in `scripts/play/land8.js` und `scripts/play/guide8.js` ändern. Alte Editor-Requisiten und gespeicherte eigene Karten weiter lesbar halten.
