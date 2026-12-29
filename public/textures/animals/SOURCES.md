# Small animals

`<name>.webp`: three tiles of 384 px, right, front and back, cut by `scripts/animals/pictures.py` from the sheet `raw/tiere/set-animals.webp` (the lossless original of `scripts/drawings/tiere/set-animals.webp`), which was made for this game from our own description. Nothing else was added: the drawn eyes are painted over, the colours run on beyond the outline.

`<name>.bin`: the fine mesh, built by `scripts/animals/bake.mjs` from the shapes in `scripts/animals/shapes`; layout in `src/render/models/folk/animals/pack.js`.

Rebuild: `python3 scripts/animals/pictures.py [name]`, then `node scripts/animals/bake.mjs [name]`, picture for comparison with `node scripts/animals/shot.mjs`. On low quality the game loads none of it; the light mesh in the program carries its own colours.
