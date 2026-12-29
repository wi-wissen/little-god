# So ist Little God entstanden

Ein Mensch hatte die Idee und traf die Entscheidungen. Geschrieben und gebaut haben mehrere KI-Agenten, die gleichzeitig an demselben Repo arbeiteten.
Hier steht, was sich dabei bewährt hat, kurz und so, dass es auch für andere Spiele taugt.
Das sind Erfahrungen, keine Vorschriften: Verbindlich ist nur [CONTRIBUTING.md](../../CONTRIBUTING.md).

| Seite | Inhalt |
|---|---|
| diese | Ablauf und Zusammenarbeit |
| [bilder.md](bilder.md) | Zeichnungen und Vorlagen |
| [code.md](code.md) | Aufbau des Codes, Simulation, Prüfungen, Oberfläche, Mehrspieler, Zusammenführen |
| [figuren.md](figuren.md) | Figuren: vom Bild zum fertigen, bewegten Modell |
| [fernstufen.md](fernstufen.md) | Bewegte Figuren in Spielgröße, Reduktion, Texturen und Sichtprüfung |
| [natur.md](natur.md) | Natur, Wetter, Skripte, Welteneditor |

## Reihenfolge
1. **Idee und Name.** Ein eigenes Spiel: eigene Figuren, Orte, Geschichten, Aussehen. Inhalte anderer Spiele nie übernehmen.
2. **Leitplanken aufschreiben,** bevor Code entsteht: Aufbau, alle Regeln mit Zahlen und ihrer Herkunft, Stil, Geschichte, Arbeitsregeln für die Agenten.
3. **Stil an einem Beispiel klären:** zwei gegensätzliche Entwürfe, einer wird gewählt. Ein Haus, ein Tier, ein Mensch, ein Stück Land.
4. **Kern zuerst:** Simulation mit Tests, einfache Formen, ein Land von Anfang bis Ende spielbar.
5. **Dann Masse:** Aufträge schreiben und auf mehrere Agenten verteilen.
6. **Früh nah heranzoomen.** Was in Bewegung und aus der Nähe nicht gefällt, wird durch mehr Menge nicht besser.
7. **Erst ein Muster, dann der Rest.** Eine Figur ganz fertig machen, zeigen, freigeben lassen, dann parallel weiter.

## Mehrere Agenten, ein Repo
- **Das Repo ist der einzige Treffpunkt.** Aufträge, Absprachen und Ergebnisse stehen in Dateien, nicht in Gesprächen. Wer neu dazukommt oder unterbrochen wird, liest dort weiter.
- **Klare Besitzer:** je Agent ein Zweig und eine Liste eigener Dateien. Fremdes nur wünschen. Einer führt zusammen und lässt alle Prüfungen laufen.
- **Aufgaben behalten statt tauschen.** Wer mitten in etwas steckt, macht es fertig.
- **Nicht zu viele zugleich:** höchstens vier Agenten und zwei Browser auf einem Rechner. Mehr macht Prüfungen unzuverlässig.
- **Kleine Commits, oft sichern.** Vor jeder Pause den nächsten Schritt aufschreiben.
- **Spielregeln und Texte zuletzt zusammenführen.** Handbuch, Lösung und Spiel ändern sich gegenseitig. Zahlen kommen deshalb aus den Spieldaten, und die Lösung wird von einem Testspieler Schritt für Schritt nachgespielt.
- **Gegenlesen lassen, wer es gebaut hat.** Wer eine Regel programmiert hat, liest den Text dazu. Im Kapitel über die Kreatur fanden sich so fünfzehn ungenaue Stellen und ein Fehler im Spiel.

## Ein guter Auftrag
Ziel in zwei Sätzen · was heute stört · Vorlagen mit genauer Beschreibung · Weg in Schritten · Schnittstelle, die gleich bleibt · Budget (Dreiecke, MB, ms) ·
Abnahme mit Bildern und Tests · eigene Dateien · Entscheidungen als solche markiert. Eine Seite reicht.

## Mensch und Agenten
- **Bild statt Beschreibung,** kompakt, vorher und nachher, gut und böse. Dann genau eine Frage mit einer Empfehlung.
- Entscheidungen sofort dort eintragen, wo sie gelten.
- **Dazusagen, was nicht geprüft ist,** zum Beispiel das Tempo auf echten Geräten. Das ist oft der nützlichste Satz eines Berichts.
- **Ein grüner Test ist kein Beweis.** Er kann etwas anderes prüfen, als man glaubt. Unser Testspieler gewann ein Land auf einem anderen Weg, als der Text ihn beschrieb, und der Test war trotzdem grün.
