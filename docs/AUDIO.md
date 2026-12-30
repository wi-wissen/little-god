# Geräusche im Spiel

Zum Probehören im lokalen Build `/spielen/?land=village&quality=low` öffnen und einmal ins Spiel klicken oder eine Taste drücken. Vom Dorf zum Löwen zoomen, ihn streicheln, die Kamera drehen und bis zur Küste ziehen. Die Testwelt ist unabhängig vom eigenen Kampagnenfortschritt.

## Was die Welt hörbar macht

| Auslöser | Klang |
|---|---|
| Blick auf die Insel | Wind, Brandung nach Wasseranteil im Umkreis, Bäume, Vögel, Tiere, Nacht, Regen und Sturm |
| Dorf | Gedämpftes Stimmengewirr, Gebete im Freien, Schritte, Werkzeuge, Brunnen, Werkstätten und Baufortschritt. Bei den Kambari kommen Korbgeflecht am Speicher und Tonkrüge am Markt dazu. Bei mildem Wetter hört man dort tagsüber trockenes Gras und einzelne Vogelrufe, abends Grillen. |
| Hand | Greifen, Ausreißen, Schöpfen, Werfen, Ablegen, material- und geschwindigkeitsabhängiger Aufprall, Wasser |
| Löwe, Affe, Rothirsch, Panda, Pinguin sowie Tiger, Wolf und Kuh | Eigene Laute für Zuwendung, Rufe und Drohen. Das Wachstum verändert die Tonhöhe. Der Hirsch schnaubt beim Lauschen und setzt mit Hufen auf. Der Panda knuspert Bambus und lässt sich ins Gras fallen. Der Pinguin watschelt und klatscht mit den Flossen. |
| Wunder | Aufnehmen, Wurf und Wirkung der sechs Handwunder. Der Feuerball prallt leiser weiter. Beim Blitz folgen dem ersten Donnerschlag kurze Entladungen an den nächsten Zielen. Gegossener Wildwuchs lässt Blätter sprießen. Beim Wurf schlingen sich Wurzeln um das Ziel. Das Durchtrennen der Ranken hat einen eigenen Klang. |
| Große Wunder | Gesang der Sirene, fortschreitende Risse im Höllenschlund und immer schwerere Eiskörner entlang der Zugbahn des Hagelsturms. Der Weltenbaum wächst hörbar, rauscht und heilt. Er verklingt sanft oder bricht bei Zerstörung auseinander. Der natürliche Vulkan behält seine eigenen Ausbrüche. |
| Truppen | Marsch, Bogen, Katapult, Treffer, Kampf, Einsturz und Rückzug |
| Bedienung | Schaltflächen, Meldungen, Aufgaben, Tribut, Warnungen und Abschluss |

Unter Einstellungen gibt es eine Gesamtlautstärke und vier Gruppen. Die Werte bleiben im jeweiligen Browser. Bei 0 % Gesamtlautstärke startet das Spiel ohne Audioabrufe. Musik und Stimmen haben eigene Regler. Während Dialogen werden Welt und Musik leiser.

## Musik

Sechzehn Stücke, siehe [SOURCES.md](../public/audio/music/SOURCES.md). `src/audio/music.js` wählt nach Gesinnung und Land. Zwischen zwei Stücken ist 45 bis 100 Sekunden Ruhe. Ein Kampf mit eigener Beteiligung wechselt sofort und endet 22 Sekunden nach dem letzten Schlag. Das verspielte Stück kommt beim Streicheln, höchstens alle sieben Minuten. Das Lied „Supper for a God“ beginnt erst, wenn im Schluss niemand mehr spricht. In der Spielpause ist es still.

## Aufbau und Pflege

- `src/audio/player.js` verwaltet einen AudioContext für die Seite, die erste Nutzereingabe, Tabwechsel und die Verbindung zur laufenden Engine. Die Pause blendet die Welt aus, das Menü bleibt bedienbar. Beim Wechsel der Simulation verfallen ausstehende Klänge.
- `events.js` übersetzt die Ereignisse aus `Engine.step`. Die Position ist der Ort des Treffers oder die aktuelle Position der Figur. Persönliche Hinweise gelten dem lokalen Spieler. Bei einer anhaltenden Berührung begrenzt eine Sperrzeit das Schnurren.
- `scene.js` liest etwa achtmal pro Sekunde die Nachbarschaft am Kamerafokus. Pro Tätigkeit ist nur die nächste Quelle zu hören. Die Arbeitsgeräusche orientieren sich an der Tätigkeit und haben einen eigenen Rhythmus. Gelände und Gebäude dämpfen nahe Arbeitsgeräusche über eine Stichprobe auf halber Strecke. Der Zufall für die Wiedergabe ist unabhängig von der Simulation.
- `mixer.js` regelt Stereoposition, Entfernung, Höhenfilter, Prioritäten und Dynamik. Jedes aktive Wunder hat eine eigene räumliche Schleife. Auch mehrere Exemplare desselben Wunders können unabhängig voneinander verklingen. Ein starkes Wunder senkt kurz die Naturgeräusche ab. Je nach Gerät spielen bis zu 14 oder 26 Quellen gleichzeitig, zuzüglich kurzer Ausblendungen. Der Cache für dekodierte Daten hat einen Zielwert von 36 bzw. 72 MiB. Laufende Quellen behalten ihren Puffer.
- `public/audio/` enthält 26 MP3-Dateien mit 275 Ausschnitten für 127 Klanggruppen. Die Dateien werden nach Bedarf geladen. Hand und eigene Kreatur werden beim Spielstart vorbereitet. Fehlt eine Datei, versucht es der Mixer frühestens nach 30 Sekunden erneut. Einzeleffekte mit mehr als 450 ms Ladeverzug entfallen, damit sie nicht nachträglich auflaufen.
- `src/audio/clips.json` nennt pro Schlüssel die Bank und für jede Variante das Paar `[Start, Dauer]` in Sekunden. Ein Aufruf wählt einen Ausschnitt. Bei mehreren Varianten wechselt die Auswahl. Die Bänke `coast`, `sky`, `hearth`, `war`, `canopy`, `fault`, `hail` und `terraces` enthalten überblendete Schleifen. Beim Ersetzen einer Datei den Index gemeinsam mit der Bank aktualisieren. Die WAV-Schnitte verwenden 32 kHz und 16 Bit PCM, die Zwischenräume je 115 ms Stille.
- Die Herkunft steht in [SOURCES.md](../public/audio/SOURCES.md). Es gibt keine externen Audioanfragen oder API-Schlüssel.

## Prüfen

`npm run check -- e2e/audio.spec.js` führt die Tests der Spiellogik, den Build und die Audiotests im Browser aus. Die Tests unter `tests/game/audio.test.js` prüfen unter anderem Kameradrehung, Varianten, Materialfolgen und den unveränderten Simulationshash. Die Browsertests messen das Ausgangssignal einschließlich Pause, dekodieren alle Bänke und prüfen die gespeicherten Regler. Die klangliche Abstimmung auf echten Lautsprechern und Kopfhörern bleibt eine Hörprobe.

