# Geräuscharchiv

Zum Anhören oder Austauschen einer einzelnen Variante unter `schnitte/` beginnen. Zum Beispiel ist [lionHappy-02.wav](schnitte/lion/lionHappy-02.wav) das zweite Schnurren beim Streicheln. Die längere Aufnahme mit allen drei Passagen liegt unter [purr.wav](originale/loewe/purr.wav).

| Ordner | Inhalt | Einsatz |
|---|---|---|
| `originale/` | 101 ursprüngliche Stereo-WAVs mit 48 kHz, 16 Bit PCM | Material von OpenAI Sound, einschließlich früherer Effektvarianten aus den Hörproben |
| `vorstufen/` | Zwei Stereo-WAVs mit 48 kHz | Bereits eingepegelte und ausgeblendete Fassungen von Feuerball und Heilung, die als Quelle für den Schnitt dienten |
| `schnitte/` | 266 fertig bearbeitete WAVs mit 32 kHz, 16 Bit PCM | 253 Mono-Schnitte und 13 Stereo-Schleifen, jeweils vor der MP3-Kompression |

Die neun ersten Rufe, Zuwendungs- und Drohlaute von Rothirsch, Panda und Pinguin liegen unter [scripts/audio/creatures](../../scripts/audio/creatures). Zusammen mit den 266 Schnitten hier ergeben sie 275 Ausschnitte im Spiel. Vor dem Neuaufbau die WAV-Dateien mit `git lfs pull --include="raw/audio/**" --exclude=""` laden.

Eine Aufnahme kann mehrere Varianten liefern. Umgekehrt besteht ein einzelnes Geräusch oft aus mehreren Aufnahmen. Das Archiv enthält weder Musik noch gesprochene Dialoge. Die Dateien in diesem Ordner bleiben beim Web-Build außen vor. Die Spielausgabe liegt in [public/audio](../../public/audio), die Zeitmarken in [clips.json](../../src/audio/clips.json). Mehr zur Wiedergabe steht in [AUDIO.md](../../docs/AUDIO.md).

## Einen Schnitt ersetzen

1. Die gewünschte Datei unter `schnitte/<Bank>/<Schlüssel>-<Nummer>.wav` bearbeiten. Dateiname, Abtastrate, Bittiefe und Kanalzahl beibehalten. Die Länge kann sich ändern. Die Schleifen in `coast`, `hearth`, `sky` und `war` sowie die Mono-Schleifen `ice`, `fault`, `canopy`, `dryGrass` und `crickets` brauchen einen nahtlosen Übergang.
2. Im Projektstamm `python3 scripts/audio/pack.py` ausführen. Dafür werden Python 3 und FFmpeg benötigt. Der Index bestimmt die Reihenfolge der Varianten. Für zusätzliche Varianten auch einen Eintrag im Index ergänzen.
3. Das Ergebnis in `scripts/audio/work/build/` prüfen. Geänderte Bänke und `src/audio/clips.json` gemeinsam ins Spiel übernehmen. Die Skripte schreiben ausschließlich in den Arbeitsordner oder temporäre Dateien. Die Quellen bleiben erhalten.

## Aus dem Aufnahmebestand neu schneiden

Für das derzeitige Klangbild wurden Python 3.12, NumPy 2.3.5, SciPy 1.17.0 und FFmpeg 7.1.5 verwendet. Mit anderen Versionen können sich Rundung und MP3-Encoder unterscheiden. Unter [scripts/audio](../../scripts/audio) liegen die Mischungen für Insel, Löwe, Gewitter, Wolf und Kornspeicher sowie die Handwunder. Die beiden eingepegelten Vorstufen sind Eingaben für `magic.py`.

```sh
python3 scripts/audio/render.py
python3 scripts/audio/canopy.py
diff -qr raw/audio/schnitte scripts/audio/work/schnitte
python3 scripts/audio/pack.py --rendered
diff -qr --exclude=SOURCES.md public/audio scripts/audio/work/build/public/audio
diff -q src/audio/clips.json scripts/audio/work/build/src/audio/clips.json
```

Der zweite Weg verwendet die neu berechneten Schnitte unter `scripts/audio/work/schnitte/`. Manuelle Änderungen an archivierten Schnitten bei Bedarf auch ins Rezept übernehmen. Zum Prüfen des archivierten Bestands im Verzeichnis dieses Dokuments `sha256sum -c SHA256SUMS` ausführen. Nach bewussten Änderungen die Prüfsummen aktualisieren.
