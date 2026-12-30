# Sound effects

Original effects created for this game with OpenAI Sound, edited, layered and mixed for playback via Web Audio. No game recordings, soundtrack, spoken dialogue or personal voice profiles are included.

Each MP3 is a bank of short sounds, not a playlist. The index in src/audio/clips.json gives [offset, duration] pairs in seconds measured before gapless encoding, with 115 ms guards. The game selects one region per play. Environment loops have crossfaded boundaries. The event, scene and mixer modules control variation, timing and perspective at runtime.

The lossless sources are in `raw/audio` (Git LFS).

## Rothirsch, Panda und Pinguin

Eigene Tierlaute für Little God, erzeugt mit OpenAI Sound. Pro Tier liegen Ruf, zufriedener Laut und Drohruf als getrennte Monospuren mit 32 kHz unter `scripts/audio/creatures`. Mit `python3 scripts/audio/pack.py deer panda penguin` entstehen die drei MP3-Dateien und der aktualisierte Index unter `scripts/audio/work/build`.

## Wildwuchs, große Wunder und Kambari

19 weitere Stereoaufnahmen aus OpenAI Sound liegen in `raw/audio/originale/wonders`. Das Rezept `scripts/audio/canopy.py` kombiniert sie mit den ersten Tierlauten aus `scripts/audio/creatures` und dem bestehenden Heilklang aus `raw/audio/schnitte/power/heal-01.wav`. Daraus entstehen 72 neue Monoschnitte einschließlich fünf Schleifen. Die zugehörigen Bänke lassen sich mit `python3 scripts/audio/pack.py deer panda penguin roots hail canopy fault terraces` aus dem [Archiv](../../raw/audio/README.md) packen.
