# Surfaces of the land

Everything here is generated for this game with an image model (OpenRouter) from our own description of the materials, as two sheets of 4 x 4 cells: `scripts/textures/land_good.webp` and its frozen twin `land_evil.webp` with the same pattern in the same places. `scripts/textures/land.py` cuts them and writes this folder. Nothing comes from other people.

| file | content |
|---|---|
| `<name>/color.webp`, `<name>/evil.webp` | good and evil, 1024 px, tileable |
| `<name>/relief.webp` | normal x, normal y, roughness; computed from the colour |
| `<name>/mask.webp` | 0 joint or edge ... 1 face, own time of a stone in the change, roughness when evil |

Names: grass, dry (grass), soil, forest (floor), sand, pebbles, cliff, boulder, clay (path), slabs (road), mud, furrows, pine and olive (bark). Used by `src/render/nature/land.js`. Leaves, grass and crops: `public/textures/foliage/land_*.webp`.
