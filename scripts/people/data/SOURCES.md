# Where the base data comes from

All files in this folder are data (no program code) of the MakeHuman community: the MPFB2 data folder. Each source file carries the line "released as CC0 in september 2020" (`base.obj`, shape files) or the licence field "CC0" (bone weights). `pack-data.mjs` packed them with brotli, checks those marks and leaves out what dressed people do not need.

| File | Content |
|---|---|
| base.obj.br | base mesh with helper points |
| weights.json.br, rig.json.br | bone weights and joints of the game rig |
| ages.bin.br | 102 shape files: age, sex, build |
| shapes.bin.br | 670 shape files: face, head, hands, limbs |
| moves.bin.br | our own: shifts of the base mesh for the nine movements of the face, measured from `scripts/drawings/menschen/set-expressions.webp` by `moves.mjs` |
