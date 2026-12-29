# Models: contract

All looks are our own; nothing is copied from another game. Models know nothing about the simulation. Metres, origin on the ground in the middle, front (door) is +z, y up.
Import the kit only from `../kit/index.js` (or `../../kit/index.js`), random numbers from `kit/random.js`, three as `three`, no DOM access at import time.

```js
building(type, people = 'lindra', level = 0, { far = false } = {}) → { parts: [{ geometry, material }], size: [w, d, h], door: [x, z], fires: [[x, y, z]], smoke?: [[x, y, z]], spots?: [[x, y, z, rot]] }
buildingAsync(type, people, level, { far })  → Promise of the same model, made in a worker (see below)
prop(type, variant = 0)                      → same form (goods, fences, banners, toys, crates, boats)
person(type, people = 'lindra', variant = 0) → same form plus animation attributes, see folk.js
createHand()                                 → { object, setPose, setAlignment, update, dispose }
```

- `parts`: at most 5 per model (the fifth: leaves), one draw call each. Share materials between all models through `buildings/arch.js`, never one material per building.
- Good and evil are ONE geometry: `evilShape(geometry, v => …)` after `merge()` changes the form (roofs stretch, spikes grow, in every third window a candle burns),
  materials `M(good, evil)` / `tint()` change the colour. Give the good colour only: `wet()` in `kit/material.js` makes the soaked evil one; an own evil colour is for what is another thing there (`PEWTER, RUST, CANDLE, MURK` in `buildings/arch.js`).
  `aAlign` per instance (0 evil … 1 good) blends. Decoration of one side only
  (flowers, garlands / thorns, chains) shrinks into the wall on the other side. `NaN` and zero-size normals are bugs.
- Budget: near models up to 5,600 triangles (hut) … 15,000 (manor) for houses, 14,400 for civic buildings, 41,700 for wonders (exact limits in `tests/models.test.js`); person 700, prop 500; cat, chicken, dove 600.
- Near versions are built with `buildings/fine.js` switched on: round forms made with `Fine.drum, turned, globe, hoop …` get their sides from their real size, boxes carry `aEdge` (place on the face, metres) for worn edges in `surfaces.js`. Far versions come from the plain form. Extra near pieces go into `b.quiet(…)`, which has dice of its own, so that near and far stay alike.
- Plants (`buildings/plants.js`: `crown, tuft, hedge, plume, climbing, sprig, grass, bloom`) are cards with real leaves from `public/textures/foliage/good.webp` and `evil.webp`: one atlas in two forms, drawn by `scripts/textures/foliage.py`, material `buildings/leaf.js`. A crown is a closed dark heart with twigs around it, normals are those of the crown. On `low` and in far versions only the closed volume remains, in the normal material. Leaf parts have no `aEdge`.
- `fires`: torches and hearths (warm when good, pale when evil), drawn by the game. `spots`: places where people sit, pray or work.
- `people`: `lindra` plaster, tiles, blue · `fjell` dark timber, turf roofs, green · `seidin` curved roofs, red posts, blossom · `ash` stepped black stone, feathers · `kambara` earthen terraces, indigo and gold, a chain of painted diamonds (see `buildings/adobe.js`).

| File | Types |
|---|---|
| `buildings/arch.js` | shared materials, walls, doors, windows, stairs, roofs per people |
| `buildings/homes.js` | villa, house, hut, cottage, manor, tower (level = storeys), centre (level 0–4 = height of the pedestal, 0.66–1.98 m, same ground) |
| `buildings/civic.js` | tavern, graveyard, prison, nursery, retirement, university, baths, amphitheatre, pen |
| `buildings/economy.js` | field_tile (level 0–3 = growth), field_scarecrow (free sizes: `fieldLayout(w, d, seed)`), storehouse, market_pottery, market_plants, market_statues, granary, sawmill, smelter, mine |
| `buildings/sacred.js`, `buildings/siren.js` | altar, temple, wonder_siren, wonder_quake, wonder_storm, wonder_worldtree |
| `buildings/decor.js` | lamp, spike, meadow, fountain, fertility, column, name_fountain, torture, well |
| `buildings/war.js` | armoury, archery, siegeworks, wall, wall_strong (10 m pieces), wall_corner, gate, gatehouse, tent, catapult, banner |
| `props.js` with `props/*.js` | pile_food, pile_wood, pile_ore (0–4), handful_food, handful_wood, handful_ore, waterdrop, toy_ball, toy_teddy, toy_doll, flag_migrants, flag_role (0–4), flag_site, scaffold (0–3), blueprint_post, rubble (0–2), orb_water, orb_heal, orb_shield, orb_fire, orb_lightning, orb_overgrowth, scroll_gold, scroll_silver, scroll_bronze, chest, crate, barrel, amphora, basket, cart, boat, ship (0, 1 grey), jetty, fence, signpost, campfire, beehive, bucket, laundry, driftwood, shells, step, stage, lane, mouth, tomato, cat, dove, crow, chicken |
| `props/relics.js` | story pieces for the hand: relic_table (0–3 = peoples who joined), relic_bowl, relic_spoon, relic_bench, relic_sign, relic_drum, relic_snowman, relic_letter, relic_mirror, relic_plan_a and relic_plan_b (b fits to a when it stands 1.9 m further along +z), relic_boat, relic_pillows, relic_pot, relic_ladder, relic_keystone |
| `folk.js`, `hand.js` | people and soldiers · hand of the god |

The Siren's head is a still pose of the adult campaign character, baked with `node scripts/people/siren.mjs` into `buildings/siren.data.js`. The two channels in its face UVs carry lip and brow weights. The building needs no rig or additional texture at runtime.

Each building file exports `TYPES` (type → builder `(people, level, rnd) => model`). `buildings/index.js` finds and caches them.
A type without a model yet gives a plain labelled block so that the game keeps running.

## Without hitches: `buildingAsync`

`building()` works 130 to 900 ms in the main thread. `buildingAsync()` gives the same model bit for bit from `buildings/worker.js`; the main thread only wraps the arrays (0.2 to 2 ms, once more for the first model that needs a material or a far picture). Both share one cache: after the promise has settled `building()` with the same arguments returns that model at once. Without workers (Node, old browsers, worker that fails to load) the model is made in the main thread. An unknown type gives the plain block as in `building()`; a builder that throws rejects the promise.

```js
const ready = await buildingAsync('temple', 'lindra', 0);           // near
buildingAsync('temple', 'lindra', 0, { far: true }).then(show);     // far, in the order asked
```

- For the game: `modelSource.js` can call it as soon as a building is planned, show `stand()` until then, and fill its own cache with the result. One worker works through the requests in order, so ask for what is in view first.
- A texture or shader must be used once before it costs nothing: that is the renderer's part, not measured here.
- `sortPieces` in `town/thinning.js`, called by `TownBatch.shape()`, still takes 25 to 105 ms per near model in the main thread. It needs nothing but arrays and could run in the same worker.
- Leaf shadows in town: `TownBatch` and `TownPool` give everything the shared `townDepth()`, which has no picture, so whole cards cast shadows. For the material named `leaf` use `leafDepth(make)` of `buildings/leaf.js` instead, where `make(m)` adds the same patches as `townDepth()` does.

Look at them: `preview/models.html#villa`. Tests: `tests/models.test.js` checks every type for all peoples.
