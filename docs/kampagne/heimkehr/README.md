# Heimkehr

**[Heimkehr 2.0, das Drehbuch des Spiels](v2/drehbuch.md)**
Die folgenden Seiten beschreiben die erste Fassung.

Mira bittet um Hilfe. Ein neuer Gott hört sie. Oda sieht den Tisch fliegen und glaubt, ihr alter Gott sei zurückgekehrt. Das genügt dem Dorf, um nach vierzig Jahren wieder nach Lindra aufzubrechen. Mira geht an Bord, die Kreatur folgt ihr. Du folgst den beiden.

**Zum Lesen** · Die Regie ist kursiv. Was die Figuren sagen, steht in Anführungszeichen. Die Kennungen rechts verbinden jede Zeile mit der [Aufnahmeliste in Deutsch und Englisch](dialoge.csv). Während du spielst, hörst du nur die Gespräche, die du auslöst. Die beiden Ausgänge einer Entscheidung schließen einander aus.

| Drehbuch | Mira | Was sich im Spiel entscheidet |
|---|---:|---|
| [1 · Das erste Wunder](land-1.md) | 9 | Du bewegst den Tisch. Woher nimmst du Holz und Arbeitskräfte für das erste Haus? |
| [2 · Kleine Bucht](land-2.md) | 11 | Salzhaken hat die Vorräte, Obendrüber die Bergführer. Du brauchst beide Dörfer. |
| [3 · Fjell](land-3.md) | 13 | Öffnen die Bewohner von Grimholt das Tor, oder brichst du es auf? |
| [4 · Hoher Fjell](land-4.md) | 15 | Zwei Städte versperren den Pass. Im Ring entscheidet sich, wie Hromm dir später begegnet. |
| [5 · Blütenküste](land-5.md) | 18 | Ioshi kann euch lotsen. Wer schützt in ihrer Abwesenheit Seidenhafen? [Entdeckungen am Hafen](land-5.md#entdeckungen) |
| [6 · Der stille See](land-6.md) | 21 | Ioshi hat die Überfahrt gesperrt. Du brauchst beide Ufer. Dann kehren die grauen Segel zurück. |
| [7 · Schwarzer Strand](land-7.md) | 24 | Du sicherst die Landung und gewinnst zwei Städte. Oda erkennt die Stimme vom Berg. |
| [8 · Lindra](land-8.md) | 27 | Hinter drei Toren hält Tezca den Berg. Du bringst ihm den Tisch. [Die drei Enden](land-8.md#hinter-dem-letzten-tor) |
| [Meldungen](meldungen.md) | je Land | Stimmen aus dem laufenden Spiel, bei Niederlage und im freien Spiel. |

**Zur Übergabe** · Die acht Drehbücher und die CSV sind die neue Textfassung. [Einbau und Abnahme](einbau.md) beschreiben die Änderungen an Auslösern, Szenen und Spielhandlungen. [Die bisherige Textquelle](../texte.md) gehört bis zur Integration zur laufenden Spielversion. Der Pull Request enthält keine Änderung an Spielcode, Balance oder Audiodateien.

## Was die Figuren wissen

- **Am Strand** erwacht der Spieler durch Miras Bitte. Das Tier lebt schon dort. Es wacht auf und ist fortan mit dem Spieler verbunden. Nur der Spieler sieht seine Hand als Zeiger und hört Flaum und Ruß. Mira sieht einen Tisch fliegen. Oda spricht mit Mira und gibt dem Wunder eine Bedeutung. Kein Gott hat dem Dorf versprochen, es nach Hause zu führen.
- **Unterwegs** erzählt Hromm, dass Tezca ihm seit langem nicht mehr die Hand gibt. In Ioshis Galerie fehlt der Teil des Bildes, auf dem diese Hand am Berg zu sehen war. Ioshi kennt die alte Darstellung. Den Grund kennt sie nicht. Die grauen Segel führen die Reisenden zu Tezcas Heer.
- **Am Schwarzen Strand** erkennt Oda den Gott ihrer Kindheit. Damit steht fest, dass damals jemand anderes geantwortet hat. Die Enthüllung gehört zu jedem Abschied, selbst wenn kein einziger Nebenauftrag erledigt wurde.
- **In Lindra** zeigt sich, weshalb Tezca verschwand. Er hat den brechenden Hang aufgefangen. Die Menschen sind geflohen. Seitdem hält er den Schlussstein. Die Rückkehr der Menschen mit einem anderen Gott gefährdet die Quelle seiner Kraft. Deshalb schickt er zuerst Warnungen und dann Soldaten. Oda ist nach achtzehn Reisejahren 86. Als der Hang brach, war sie 28.
- **Am Tisch** entscheidet die gespielte Gesinnung. Im guten Ende teilen die Götter die Last. Im bösen Ende bindet der Spieler die Menschen an den Dienst am Berg und Mira regelt jeden Zugang. Im neutralen Ende sichern die Menschen den Stein selbst. In allen drei Fällen beantwortet der Spieler Miras zweite Bitte mit derselben Handlung wie am Strand.

## Aufnahme

[dialoge.csv](dialoge.csv) enthält 521 eindeutige IDs. UTF-8, Komma als Trennzeichen, doppelte Anführungszeichen. Die Reihenfolge innerhalb einer Szene ist verbindlich. Zeiten verschiedener Aufträge können sich überschneiden.

| Art | Anzahl | Verwendung |
|---|---:|---|
| `voice` | 478 | Pro Sprache nur `de` bzw. `en` sprechen. `rolle` und `speaker` bestimmen die Stimme. `alter`, `szene`, `ausloeser` und `regie` geben Kontext. |
| `echo` | 1 | Für `l3.joke1` Hromms „NORDEN!“ aus `l3.north` bzw. „NORTH!“ wiederverwenden. Nachhall beim Einbau. |
| `sfx` | 1 | Für `l4.in2` einen kurzen natürlichen Kuhlaut mit Untertitel einsetzen. |
| `ui` | 41 | Stumme Titel im Auftragsbuch. Die sechs weiteren Lernschritt-Titel in `src/i18n/{de,en}/goals.js` bleiben erhalten. |

`status` vergleicht Wortlaut und Rolle mit dem Ausgangsstand `355ee98`. 61 neue IDs, 74 Rollenwechsel, 337 Textänderungen, 49 unveränderte Einträge. Die Rolle hat beim Vergleich Vorrang. Bei Rollenwechsel beide Sprachfassungen neu besetzen. Für die Schlusszeilen von Land 7 kann derselbe Take auf je drei IDs liegen. Die allgemeinen Zeilen von Mira im Alter des jeweiligen Landes sprechen. Die beiden neuen Zeilen im Raum am Berg stehen **zwischen** `end.0c` und `end.0d`.

### Stimmen

Die [Hauptstimmen](../../STIMMEN.md) bleiben erhalten. Flaum achtet auf die Menschen. Ruß sieht sofort, was dem Spieler nützt. In ihren Vorschlägen reden beide direkt zum Spieler. Bei Gesprächen im Dorf gilt der Blick der Person, die angesprochen wird. Rufe über Wasser brauchen Abstand, vertrauliche Antworten brauchen Nähe.

| Rollen | Spielweise |
|---|---|
| Mira, Oda | Mira mit neun leise im Gebet und laut bei ihrer Oma. Später verhandelt sie, übernimmt bei der Landung die Führung und fragt Tezca ohne Scheu. Oda ist beim Aufbruch 68. Am Strand ist sie vollkommen überzeugt. Am Schwarzen Strand spricht sie ungewohnt leise. |
| Hromm, Ioshi, Tezca | Hromm verkündet sogar einen fairen Angriff mit Vergnügen. Wenn Butterblume leidet, bricht ihm die Stimme weg. Ioshi hört beim Reden weiter auf den Hafen. Tezca spart Atem. Er ist in Land 7 erstmals selbst zu hören. |
| Bero, Vetter, Beter, Mädchen | Bero kennt jedes Dach und fürchtet die Höhe. Odas Vetter ruft über Wasser. Der Beter fragt Oda und reißt dann das Dorf mit. Das Mädchen ist je Land ein anderes Kind vor Ort. |
| Pim, Lotte, Hein, Frierender, Angler | Pim übt sogar die Anrede. Lotte hat keine Zeit zu verlieren. Hein lässt sich Zeit. Der Frierende klappert leise mit den Zähnen. Der Angler prüft, ob jemand zuhört. |
| Eisnaserin, Grit, Ulf, Wache | Die Eisnaserin nimmt die Wahl der Kinder ernst. Grit ist Maurerin. Ulf achtet auf den Takt. Die Wache ist im Fjell gerade aufgewacht und am Schwarzen Strand um Haltung bemüht. |
| Jorun, Quellwirt, Enna, Nachbar | Jorun kommt außer Atem an. Der Wirt kennt seine Gäste. Enna sucht in der Menge ihre Schwester. Der Nachbar spricht über den Zaun. |
| Kio, Prinzipalin, Kirschdame | Kio hat einen Auftrag und zu wenig Zeit. Die Prinzipalin erreicht mühelos die letzte Reihe. Die Rekordhalterin will von ihrer Enkelin geschlagen werden. |
| Anju, Rako, Hauptmann Bo, Nuri, Umi, Wartender | Die Geschwister kennen den Einwand des anderen schon. Bo zählt seine Leute. Nuri behält die Kinder im Blick. Umi muss Wasser besorgen. Der Wartende sucht ein Licht. |
| Bote der Asche, Ixa, Kolm, Sefa, Pok, Teefrau | Der Bote hält Abstand. Ixa bleibt bei Gefahr sachlich. Kolm kennt den Unterschied zwischen einem Befehl und einer Bitte. Sefa sorgt sich um die Ernte. Pok ist müde und hungrig. Die Frau am Feuer hat nur eine kurze Pause. |
| Teo, Schiffer | Teo und Oda haben einander seit 58 Jahren für tot gehalten. Der Schiffer sieht unter seinem Boot nur den Boden. |
