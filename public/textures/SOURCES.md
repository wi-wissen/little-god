# Surfaces

`folk` and `nature` have their own SOURCES.md. The others belong to the buildings:

plaster, stone, stone_fine, stone_rough, roof, wood, paving, cloth, turf, metal, marble

Source: two sheets of 4 x 4 materials, generated for this game with an image model through OpenRouter from our own description. The second sheet is the evil version of the first with the same pattern in the same places. No photographs, nothing copied. We cut the cells, moved each pair until it matched, laid both anew with the same seams so that they repeat, and computed mask and roughness from the colours. The relief comes from a third sheet with the same cells as heights; cloth, turf and marble take it from the colours. 1024 px, webp.

- `color.webp`: good
- `evil.webp`: evil, same pattern
- `relief.webp`: normal x, normal y, roughness
- `mask.webp`: 0 in joints and on edges, 1 on the face · own time of every stone or tile when it changes · roughness when evil

The sheets lie in `scripts/textures` (`good.webp`, `evil.webp`, `height.webp`). Rebuild all of it with `python3 scripts/textures/cut.py`. On low quality the game does not load these pictures.

`foliage/good.webp`, `foliage/evil.webp`: leaves, twigs and blossoms with a cut-out shape, 5 x 4 cells of 256 px. The leaves are cut from `scripts/textures/land_good.webp` and `land_evil.webp`, stems and blossoms are drawn by `scripts/textures/foliage.py`.

Sizes in metres and average colours: `LAYERS` in `src/render/models/surfaces.js`.

`foliage/land_good.webp`, `foliage/land_evil.webp`: second page, for trees, meadow and crops, 8 x 6 cells of 256 px, drawn by `scripts/textures/foliage_land.py` with the tools of the first. Cells: `src/render/nature/leaves.js`.

`gods/`: portraits of our own gods, made for this game with an image model (original: `raw/goetter/`).

`advisors/`: portraits of Flaum and Ruß, made for this game with an image model (original: `raw/berater/`).
