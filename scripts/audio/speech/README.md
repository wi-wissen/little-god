# Recording the voices

Run in an empty working folder with `ELEVENLABS_API_KEY` set; the raw recordings stay there in `raw/`.

```
export PYTHONPATH=<repository>/scripts/audio/speech
python3 $PYTHONPATH/all.py '(de|en)-'      # records what is new or changed, scene by scene ('de-1-' = land 1 in German); add 'dry' to see it only
python3 $PYTHONPATH/install.py             # cuts the lines, writes public/audio/speech and src/audio/speech.json
```

To add only the lines the game has no recording of: `all.py '(de|en)-' new`, then `install.py add`.

Scenes, words and directions come from `docs/kampagne/heimkehr/dialoge.csv`, the voices from `voices.json`. The whole campaign in both languages takes about 32,000 credits. Needs Python 3 and ffmpeg.
