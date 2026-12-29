# Sound effects

Original effects created for this game with OpenAI Sound, edited, layered and mixed for playback via Web Audio. No game recordings, soundtrack, spoken dialogue or personal voice profiles are included.

Each MP3 is a bank of short sounds, not a playlist. The index in src/audio/clips.json gives [offset, duration] pairs in seconds measured before gapless encoding, with 115 ms guards. The game selects one region per play. Environment loops have crossfaded boundaries. The event, scene and mixer modules control variation, timing and perspective at runtime.

The lossless sources are in `raw/audio` (Git LFS).
