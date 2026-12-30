# Little God: Rohdaten

Die großen Dateien liegen in Git LFS. Ein normaler Klon lädt sie nicht mit, denn zum Bauen und Spielen braucht sie niemand. Holen: `git lfs pull --include "raw/**" --exclude ""`.

Die Originale aller geltenden Zeichnungen, verlustfrei als WebP (pixelgleich mit den PNG). Sie werden nicht ins Spiel geladen.
Zum Bauen genügen die kleineren Fassungen in `scripts/drawings/`; hier liegt die Quelle, falls etwas neu zugeschnitten oder abgeleitet wird.

- `menschen/`: Gruppenbilder, Einzelblätter, große Sets, Mimik. `head` und `landlady` sind die Blätter der Wirtin.
- `tiere/`: Gesamtbild und Set der 16 kleinen Tiere.
- `berater/`: Flaum und Ruß, Ansichten und Gesichter.
- `heldentiere/`: die fünf Kreaturen in drei Altersstufen, gut und böse, mit Ansichten zum Modellieren.
- `goetter/`: Porträts von Hromm, Ioshi und Tezca (ruhig, zornig, freundlich).
- `material/`: Bauten und Land, je gut und böse mit gleichem Muster; `figuren-*` sind Haut, Haar, Wolle und Borte der Figuren.
- `blog/`: Kopfbilder für Artikel, Extras und Presse, je vier auf einem Blatt. Grundregel: ein Gedanke je Bild als kleine Szene in Lindra, ein großes Motiv in der Mitte, Rand frei zum Beschneiden, keine Schrift. Neues Bild: Blatt ablegen, in `site/heads.json` eintragen, `npm run site:pictures -- "top-*"`.
- `BESCHREIBUNGEN.md`: die Texte, aus denen die Bilder entstanden. Zu `figuren-*` ist kein Text erhalten.

Auch die [Originalaufnahmen und Einzelschnitte der Spielgeräusche](audio/README.md) liegen hier.

`trailer/`: der Trailer auf Deutsch und Englisch, so wie die Website ihn zeigt (720p, H.264, etwa 12 MB). Erneuern: beide Dateien ersetzen, der Build nimmt sie von hier. Aus einem neuen Original:

```bash
ffmpeg -i original.mp4 -vf scale=1280:720 -c:v libx264 -preset slow -tune animation -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart raw/trailer/trailer-de.mp4
```
