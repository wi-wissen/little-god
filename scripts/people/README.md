# People from drawings

This folder turns two drawings of a person (a head sheet and a body sheet) into a finished, moving person for the game: warm when the player is good, cold and elegant when he is evil, on the same mesh. Everything runs from the repository; no image model, no 3D service and no downloads are needed. Node (with `node_modules`), Playwright's Chromium for the pictures, and Python 3 with numpy and Pillow.

Finished examples: the landlady (`landlady.mjs`: grown-up, pinned hair, apron, embroidery) and the girl (`girl.mjs`: child, wild hair, braids, pinafore, stockings). Their drawings are `scripts/drawings/menschen/<name>-head.webp` and `<name>-body.webp`. Further: the porter (`porter.mjs`: broad man, short beard, curls, waistcoat, sash, trousers) and the elder (`elder.mjs`: full beard, light hair, robe, cloak, bag). Copy the data file of the nearest one.

## A new person

Run from the root of the repository. Times are those of the programs on four slow cores with nothing else running; `paint.py` takes nearly a minute, so give it time.

1. **Measure.** Copy `girl.mjs` or `landlady.mjs` to `<name>.mjs` and replace the numbers, see "What to measure". Without `gives`; with `drawnAs` if the head sheet smiles.
2. **Enter** the person in `people.mjs` and in `HUMANS` of `src/render/models/preview/scene.js`.
3. `python3 -I scripts/people/dye.py <name> folds` (2 s) → `<name>-folds.bin`: folds of the skirt out of the light of the drawing.
4. `node scripts/people/bake.mjs <name>` (15 s) → `public/folk/human-<name>.bin` for dialogue and `-1.bin` for nearby gameplay, `work/<name>-dress.json`.
5. `node scripts/people/shot.mjs <name> head`, then `body`: the third row lays drawing and render on top of each other and must show **one** person. Correct the numbers and repeat 4 and 5 until it does. Do not go on before; everything later is projected through this shape.
6. `python3 -I scripts/people/hair.py <name>` (26 s) → `<name>-hair.bin`, `<name>-loops.json`, pictures `hair_`, `loops_`; then bake again (15 s), now with hair.
7. `python3 -I scripts/people/paint.py <name>` (45–55 s) → `skin_head_`, `mask_`, `folds_`.
8. `python3 -I scripts/people/dye.py <name>` (17 s) → `dress_<name>.webp`, `dress_<name>_cold.webp`.
9. Look: `shot.mjs <name> body`, `body 0`, `turn`, `faces`, `scene`, `scene 0`, `move` (10–50 s each), then `python3 -I scripts/people/sheet.py <name>` → `shots/people/<name>-sheet.png`, one sheet with everything beside the drawings. It needs body, body 0, faces, scene and scene 0.
10. Tests: `npx vitest run tests/folk-scene.test.js tests/folk-model.test.js tests/models.test.js` (about 1 min); set the triangle limit of the new person in `folk-scene.test.js`.
11. When all is well: `node scripts/people/far.mjs <name>` (20 s) → the two light versions for the distance in `public/folk/far.bin` and the small file `far-1.bin` for the lowest quality, and the faces of all in `far-faces.webp` (`far-faces.mjs`, 1.5 minutes); with `LOOK=1` also `shots/people/far-<name>.png`. Again after every later bake, paint or dye. In the game: `far-look.mjs`.
    After the last change to a batch run `bash scripts/people/far-atlas.sh` (Blender 4.3, Python 3, Pillow). It projects hair, faces, garments and shields from the upright detailed models. The heads are stored under `scripts/people/work/far/heads/`. Blender rebuilds selected head contours inside the existing 1,000-triangle allowance. The shared `far-cloth.webp` follows the order of `far.bin`. It must be rebuilt after changing this order. The 220-triangle meshes keep the original colouring. For parallel builds, run `node scripts/people/far-head.mjs 0 2` and `node scripts/people/far-head.mjs 1 2` concurrently, then run `node scripts/people/far-shell.mjs` and `node scripts/people/far-cloth.mjs` once in that order.
    Last of all `python3 -I scripts/people/slim.py <name>`: pictures in the size the game shows, half as wide as painted (a test compares). Painting again starts from 2048 by itself; whoever derives from a dress (`children.py`) dyes that one first.

After a change repeat only what depends on it: shape of the head → 4, 6, 4, 7; clothes → 4, 8; colours of the clothes → 8; teeth, lids, movements, braids → 4. `hair.py`, `paint.py` and `dye.py` read the last bake, so bake first.

In the running game: `village.mjs` (the small scenes, good and evil, after `npx vite build`) and `dolls.mjs` (who is still a figure of the crowd from near, and why).

Kinds of pictures (`shot.mjs <name> <kind> [goodness 0..1]`): `head` and `body` (drawing, render, both), `eyes`, `turn` (24 directions), `faces` (16 expressions beside the drawings; `MOODS=laugh,work` picks some), `dress` (from near; `NEAR=height/turn/metres,…` picks own views), `move` (`WHAT=walk,wave`), `far` (both levels), `scene` (before the tavern; `AT=2,19` picks seconds). Goodness 0 in the scene is lit by the game's moon. Always look at 1 and 0.

**Time it took.** Only the commits are recorded: the landlady grew together with all the tools, so her time says nothing. The girl took 37 minutes from the landlady's last commit to her first complete one, with braids, stockings, pinafore and the cold second dress written on the way, and about 25 more minutes for corrections and the scene. Single steps were not timed.

## Gameplay models at 6–17 m

After the last geometry bake or mouth update, run `node scripts/people/middle.mjs <name>` in the repository root. Omit the names to rebuild the whole cast in `public/folk/mid/`. To verify reproducibility, run `node scripts/people/middle.mjs --check` with the same Node and zlib versions as the bake. Use the source name for a variant. For example, `boy` also supplies `fjell-boy`, while `boy-2` has a model of his own. For Mira, generate the intermediate ages with between.mjs, then run mouths.mjs before middle.mjs so all eight ages inherit the moving eyelids. The two advisors have a separate pipeline.

The script reads the finished `human-<name>-1.bin` file. Meshoptimizer simplifies each garment and hairstyle separately while retaining normal and UV information. The hands, eyelashes, mouth cavity and teeth keep their near geometry. Moving eyelids are locked during face reduction, and the mouth shapes contribute to the simplification error. The packer drops unused points together with their animation data and compares every retained triangle with the source.

Run `npx vitest run tests/render/middle.test.js` to check files, joints, eyelids and 7,000–10,000 visible triangles with both alignments, a closed and an open mouth, and soldiers at three ranks. Check the transition in motion in the [game camera](../../docs/vorgehen/fernstufen.md).

## Oda at play distance (issue #3)

The distant Oda models use her original skeleton, face atlas and animations. The two distant meshes are authored in `far-oda.mjs`, measured in the straight pose of `human-oda-1.bin`. The two palettes are hand-picked for that costume. Recheck the profiles and colours if the original changes. The other people still go through the automatic simplifier.

- `KEEP_FACES=1 node scripts/people/far.mjs oda` repacks just the geometry change into both shared files. Use this only when the source faces and their poses are unchanged. The packer checks the cast order and the presence of face coordinates. It cannot detect repainting. Omit the flag after a bake, paint or dye.
- `PIECE=scripts/people/work/oda.bin node scripts/people/far.mjs oda` writes an isolated piece for review (create the parent directory first). It has no face metadata. For a batch, give one parent process the comma-separated names. It already runs three workers and merges in cast order. Do not have separate processes write the two shared files.
- `node scripts/people/far-review.mjs shots/people/oda` draws three Odas at 80, 40, 20 and 10 m, in both alignments, and twenty at 60 m. Run from the project root. `CHROMIUM` can point at a local Chromium executable. Set `BASE` to a directory with the previous far.bin and far-1.bin to repeat the run against them, using the current face atlas. Use separate output folders.
- Append `high zoom` or `high walk` after the output folder for a zoom or walking sequence with a fixed 1/30 s step. The output is a central crop at 40° vertical field of view, 1920 × 1080. The counters cover the main people pass only, under fixed lighting without markers, scenery, post-processing or shadow rendering. `cast` counts people queued for shadows. Check the full scene with `far-look.mjs` as well.

`far-profiles.mjs` joins rings for a continuous silhouette and places panels such as the apron over it. A profile provides both colours, normals and joint weights for each vertex. Keep both meshes within the fixed limits in `farFile.js`. For another person, first check whether the existing simplifier already works. Review distinctive details in motion before sharing a profile across costumes.

## What to measure

"Grid" is the few lines of Python under "Measuring the data file"; "overlay" is the third row of `shot.mjs <name> head` or `body`.

| Value in `<name>.mjs` | What | Read from | Check with |
|---|---|---|---|
| `K`, `EYE`, `lean`, `LEVEL` | scale, height of the pupils, tilt of the drawn head, table from side heights to front heights | grid on the head sheet | overlay head |
| `views.*.beard` | a short beard: painted on the skin; `SKIN`, `profile` and `outlines` run around it | grid | `faces`, `turn` |
| `views` (`c`, `yaw`, `tilt`, `roll`) | the four drawings as cameras | grid | overlay head |
| `SKIN`, `COVER` | outlines of all that is not loose hair; what hangs before the skin (braids, collar) | grid | `turn`: no cloth colour on skin, no skin colour in hair |
| `profile`, `outlines`, `depths`, `marks` | profile line, outlines, single points | grid on side and front | overlay head |
| `eye`, `mouth`, `brow`, `ear` | lid lines, ball, lips, brow, ear | grid, enlarged 4 times | `eyes`, `faces` |
| `rest.anchors` | heights of brow, eyes, base of the nose, mouth, chin | same points as above | `faces`: folds lie where the face folds |
| `maw`, `teeth` | hollow of the mouth, rows of teeth | from the mouth, see below | `faces`: laugh, ah, hearty |
| `hair` (`middle`, `back`, `low`, `flat`, `cut`, `tendrils`, `braid`) | volume, nape, where hair lies flat, single locks, way of the braids | grid on side and back | `turn` |
| `shoulders` (`people.mjs`) | [further out, higher] in metres: moves arm joints and arms of the base to the drawn shoulder | first point of `BODY.garments.arm`; the joint of the base lies near x 0.20, y 0.80 of the height | overlay body: sleeves on sleeves |
| `BODY.k`, `front`, `side`, `rear`, `floor` | height in metres ÷ height in points; middle lines; ground | grid on the body sheet | overlay body |
| `BODY.garments.*` | widths and edges at some heights | grid on the body sheet | overlay body, `dress` |
| `BODY.seen` | what is visible of each garment, two points inside | grid | `dress`: no skin or background colour on cloth |
| `BODY.boxes` | places on the shared picture | copy; must not overlap | `dress` |
| `BODY.cold` | ground colours of the cold side | cold row of the body sheet or `set-*` pictures | `body 0` |
| `LIDS`, `LIPS`, `PROFILE`, `INSIDE` (`head.mjs`) | point numbers of the base mesh | **never change**, same for everybody | |

## Files

- `base.mjs` reads the CC0 base (`data/`, see `data/SOURCES.md`) and builds a body from age, height, muscle, weight and named shapes. `pack-data.mjs` made `data/` once; it is not needed again.
- `sculpt.mjs` pulls the base head onto the measured lines; `refine.mjs`, `mesh.mjs` split, smooth, clip, hem and thin meshes.
- `moves.mjs` movements of the face; `updo.mjs` hair volume, loops and tendrils; `garments.mjs` clothes; `jewel.mjs` pin and earrings.
- `views.py` the drawings as cameras; `hair.py`, `paint.py`, `dye.py` project the drawings.
- `head.mjs` what all heads share: numbers of the base points, share of fine triangles. `braid.mjs` plaited braids. `sheet.py` the sheet of one person.
- In the game: `src/render/models/folk/scene/human.js` (loads and poses), `skin.js`, `dress.js` (materials), `acting.js` (faces over time), `doing.js` (walk, carry, wave, laugh, talk), `variants.js` (people derived from finished ones).

## The drawings

- Head sheet: front, three-quarter, right profile and back, same head, same size, plain background.
- Body sheet: front, side (looking right), back in one row on one ground line, arms away from the body; the cold version may stand below.
- `set-expressions.webp`: sixteen expressions of the landlady. They are measured already and serve **everybody**; no other person needs an expression sheet.

## Measuring the data file

Enlarge the drawing with a grid and read points; never guess from the small picture: `FROM=0,1010 python3 -I scripts/people/grid.py porter-head 220 60 620 760 2 out.png` (`FROM` = corner of the quarter, then x, y, width, height, zoom). By hand:

```python
from PIL import Image, ImageDraw
im = Image.open('scripts/drawings/menschen/landlady-head.webp').convert('RGB').crop((x, y, x + w, y + h)).resize((w * 4, h * 4), 3)
d = ImageDraw.Draw(im)   # then a line with its number every 10 points
```

**Scales first.** Height in metres divided by the height in points of the front view gives `k` of the body sheet. For the head choose `K` so that the distance of the pupils and the height from chin to hairline agree in both sheets. `Y`, `F`, `X`, `Z` in the data file turn points into metres: `EYE` is the height of the pupils, x = 0 the middle of the face, z = 0 the axis of the body, +z forward. Check with `shot.mjs <name> head`: the third row must show one face, not two.

**Head** (front points as distance from the middle, profile points as seen):
- `views`: corner of each quarter, turn, tilt, scale, the point where `at` lies, and `skin` = outlines of skin and clothes. What is neither skin nor background counts as hair, so draw these outlines a little generously along the hairline.
- `profile`: the line from forehead over nose, lips and chin to the throat, in six pieces. `v` are the numbers of the base mesh points on the middle line; they stay the same for every person, only `line` changes.
- `eye`: upper and lower lid line from the inner to the outer corner, centre and radius of the ball (`r` stays larger than a real eye), `iris`. `rings` are the rows of base points around the opening: keep the numbers.
- `mouth`: `line` (where the lips meet), `upper` and `lower` edge, `depth`; measured at rest, not from a smiling picture. `rings` keep their numbers.
- `outlines` (cheek, neck, skull; `axis` 0 = front, 2 = side), `depths` and `marks` (nostrils, wings of the nose, single points: base point, x, y, z).
- `rest`: the picture of the calm face from the expression sheet. Everybody else borrows expressions and folds from there: copy `rest` from `girl.mjs` and measure `anchors`; `strength` 0.5 for a child, 1 for a grown-up. If the own head sheet smiles, measure the mouth as drawn and set `drawnAs: { smile: 0.9 }`: this share of the common smile is taken back for the face at rest.
- `ear.wide` how far the ear stands off, `earCalm` share of the red taken out of a drawn ear, `eye.long` length of the drawn lashes that are painted over.
- `teeth.wide` reaches the corners of the widest laugh but not the cheeks; the side radius of `maw` stays at or below 0.031.
- `gives: true` belongs only to the landlady: from her the shared movements are measured. Never set it for others.

**Hair as a painted volume.** Not strands, not cards: one closed volume around `hair.middle`, stored as a distance for every direction on a disc whose centre looks to the back (`back`, `wide`). `hair.py` finds the volume whose outline agrees with all four drawings, raises it by the light and dark of the drawn locks (`relief`), and gives every place the colour of the drawing that looks at it most directly. Loose loops along the outline are cut out of the drawings and stand in their own plane; `tendrils` are single locks with a line in one view and their depth from another. The skin under the hairline carries painted hair, so the volume may end softly there. `low` is the height of the nape. `wild` lets the background show between single hairs, `flat` marks where hair lies flat on the temples. Braids are strands of their own: `braid.way` is the line of her left one, `tie` where the cord sits, and a tendril with `only: 'braid'` gives the picture of its hair.

**Clothes** (`BODY` in `landlady.mjs`), all in points of the body sheet:
- `skirt`: half width of the front view and front and back edge of the side view at some heights. `bodice` likewise, with neckline, straps and armhole. `collar`: opening of the blouse. `sleeve`: way along the arm, half width, half depth, distance from the bone; `cuff`; `forearm` thickness from elbow to wrist.
- `apron` with left and right edge and layers, `band`, `ribbons` (middle line and width; `back` = middle of the back view), `lacing`, `boot`, `stand` (collar of the cold side). Leave out what a person does not wear: apron, band, ribbons, lacing, stand, stockings, buttons and `jewel` are optional.
- `bodice.slim` for a slim or childlike trunk: blouse and bodice follow the drawn outline instead of the smoothed body. `strapTop`, `notch`, `top` for a pinafore. `stocking` rows: height, middle, half width, middle and half depth from the side. `boot.place` puts feet and ankles where they are drawn. `skirt.plain` height down to which folds stay as drawn. `even` how far the light of the drawn skirt is levelled (low keeps a patch). `embroidery` only for the landlady's border.
- `cold.arm`, `cold.hem`: long sleeves and a longer hem that show only on the cold side.
- `seen`: polygons of what is visible of each garment in each view. Stay two points inside; leave out hands, bows and laces that lie on top. Hidden parts are filled from their surroundings.
- `boxes`: the place of each garment on the shared picture. They must not overlap.

`garments.mjs` also exports for every point where it lies *in the drawing* (`q`), because the arms of the mesh rest in another pose than the drawn ones. `dye.py` projects through that place.

**Cold side.** Same mesh, second picture: `dye.py` keeps light and folds, replaces the ground colour (`base` per garment: midnight blue, grey) and embroiders in silver (`vine`). The skin turns pale, hair black, iris grey-blue in the materials (`skin.js`); collar, pin and earrings are shown only when cold. Evil is proud and elegant, never dirty, no monsters.

## Faces and acting (for all people)

`moves.mjs` holds nine movements (blink, smile, grin, ah, oh, up, worry, frown, sly) as shifts of the points of the **base mesh**, in shares of the distance of the eyes. Every person bakes them onto the own head. One movement is always a whole face: a smile takes cheeks, lower lids, nose wings and jaw along. The folds (`folds_`: red with a grin, green with worry, blue = flush) appear with the movement.

`acting.js` plays them. Rules, please keep:
- The face at rest is calm, not a smile. Moods are named mixes (`MOODS`), after the pictures of the sheet.
- The eyes lead, the mouth follows about 80 ms later; 5–8 % difference between left and right.
- A blink takes 120–180 ms, every 2–6 s, sometimes twice; tiny leaps of the gaze about once a second.
- A full smile lasts at most about 2 s, then it sinks to a small one.
- While speaking the lips change between ah and oh in uneven syllables with rests; the brows go along.
- Evil uses the moods of row 4: cold, half, smirk, stern.

`doing.js` gives poses for any height from the time alone; feet stay on the ground where they step.

## New garments

`garments.mjs` builds skirt, bodice, blouse, sleeves and boots. Every further garment is a file of its own, `parts-<part>.mjs`, entered by name in `parts.mjs`: a function `(kit, options)`. A person wears it by writing `BODY.garments.wear = { trousers: {…}, sash: {…} }`; a list `[{…}, {…}]` wears it several times.

- **Files that others may be changing** (`parts.mjs`): only add a line.
- `kit` (end of `garments.mjs`): `put(part, mesh, { box, kind, dye, loose, q })`, `sheet(cols, rows, at(u, v), bind(p, u, v), { turn, ends, flip })`, `X Y Z` (points of the body sheet → metres), `tableY(rows, unit, soft)`, `J` joints, `P all W` points, triangles and weights of the base, `torso(low, times)` + `fit(mesh, off)` (smoothed trunk stretched to the drawn outline), `lift`, `caster`, `limb`, `hung` and `fall` (bones and looseness of hanging cloth), `arms`, `armAt`, `drawnArm`, `ring half back fore` (hull of the lower body), `on` (neck edge), `zAt` (front of the bodice), `button`, `waist hip chestY size k`.
- `part` is the name of the mesh; every part name that `human.js` does not know gets the dyed cloth. Several garments may share one. Limit its triangles in `FEW` (`bake.mjs`).
- `dye` is the class: the same name in `BODY.seen`, `BODY.cold`; `box` a place in `BODY.boxes`. In `dye.py`: `BODY.round = { class: z }` decides the drawing by the round and not by folds, `BODY.flatter = { class: 0..1 }` share of the drawn light taken out, `BODY.vines = [{ box, line: [[u, v], …], size, plain? }]` silver embroidery (or a plain line) on the cold side, `BODY.fringe = { box: [share of the height, threads] }`.
- No skirt: write its three tables as `hull` instead (sash, ribbons and `hung` need the round of the hips). No bodice: `bodice.none: true`. `collar.shirt: true` shows the shirt itself from the drawing (boxes and classes `shirt`, `shirtBack`), `collar.slit` its open front; `bodice.open` the open front of a waistcoat.

| Part | File | What it is |
|---|---|---|
| `band` | `parts-band.mjs` | upright shirt collar, open in front: a closed wall that keeps `clear` of the neck and sinks into the cloth below (`sink`) |
| `cloak` | `parts-cloak.mjs` | any of `body` (long cloth, open in front, hem at different heights), `cowl` (rolls around neck and shoulders), `clasp` (brooch) |
| `pouch` | `parts-pouch.mjs` | soft or square bag, case or satchel at any point (x, y, z) of the sheet, turned by `turn` |
| `bag` | `parts-bag.mjs` | flat satchel at the belt, found by its direction |
| `drops` | `parts-bag.mjs` | hanging earrings |
| `strap` | `parts-pouch.mjs` | strap or cord along points in space, across the chest or down from a belt |
| `buckle` | `parts-pouch.mjs` | square metal ring |
| `scarf` | `parts-scarf.mjs` | see the head of the file |
| `trousers` | `parts-trousers.mjs` | both legs, wide or narrow, parted from the crotch down |
| `tail` | `parts-tail.mjs` | open ring from waist or shoulders: tails of a waistcoat, coat skirt, cloak |
| `hoop` | `parts-hoop.mjs` | band of metal or cloth over the hair with clasp and end at both sides; needs the baked hair, mask the drawn one with `hair.over` |
| `spoon` | `parts-spoon.mjs` | wooden spoon hanging from a belt |
| `tube` | `parts-tube.mjs` | map case, quiver, rolled blanket between two points, with raised bands |
| `sash` | `parts-sash.mjs` | wound cloth with knot and hanging ends |

Options of the common garments that men needed: `bodice.hem` (lower edge of a waistcoat), `bodice.reachZ` (height up to which the depth is fitted), `boot.blunt` (round toe cap), `sleeve.long` (reaches the forearm and bends with it), `sleeve.cuff.deep` (how far skin reaches into the sleeve, share of the forearm; negative = less), `collar.within` (half width of the shirt on the shoulders, for people under a cowl), `collar.slit`.

Colours: `BODY.flat = { class: [r, g, b] }` for what no drawing shows, `BODY.weave` borrow the weave of a seen place for unseen ones (`true`), `BODY.thread = [classes]` light yarn on dark cloth turns silver on the cold side.

Smeared places and dark cloth (all off by default):
- `BODY.patch = { class: 0.5 }` quilts the weave of a clean piece of the same garment over places no drawing sees well; the number is the share its colour takes there as well. `dye.py` chooses the piece and prints it; `[x0, y0, x1, y1, share, lo, hi]` names one on the body sheet, `lo hi` the certainty from which the drawing itself counts. Do not use together with `weave`.
- `BODY.rough = 0.5` more visible weave on the cold side, thread of tarnished silver instead of white. The drawn midnight blue is about `[.10, .11, .19]`; darker cloth is a black mass in the game.
- `BODY.cloth = { class: { from: [x, y, w, h], sees: [a, b], rows, size, turn, match, even, sheet, all } }` lays a named clean piece of cloth over the smeared places by arc length, so the weave keeps its size around the body; `match: 0` keeps the colour of the piece (needed on strong colours), `even: 30` takes folds out of skin.
- `BODY.coldFrom = { class: [x, y, w, h] }` cloth of the cold side from the cold figure on the same drawing (`sheet` for another), `pale: { class: [lo, hi] }` turns light threads into silver, `silverTone` its colour, `vines` with `knots` a plaited band, `tufts` fur tips instead of fringe threads.
- `hair.lend = { view: [[outline, [dx, dy]]] }` (`hair.py`): strands for a place the drawing hides, for example under feathers, from a clean place of the same view. Look for ears in the source.
- `BODY.bare = { class: [radius, lo, hi] }` clean contours for the silver; single stitches vanish (`lo` = -1 keeps them).
- `BODY.plain = { class: 1.15 }` pale pattern of the good side stays below this light on the cold side.
- `BODY.duo = { class: [[lo, hi], dark, pale] }` cloth in two colours: what is red in the drawing becomes the dark one, what is linen the pale one.

Starting points for what does not exist yet:

| Garment | Start from | Differs in |
|---|---|---|
| coat | `tail` from the waist down, `bodice` with `open` above, `sleeve.long` | several layers: 5 mm outside the shirt |
| headscarf | nothing: `hair.cloth` in the data file | painted and shaped with the hair; the outlines in the four views raise it above the hair with an edge of its own (`oda.mjs`) |
| hat | hair volume of `updo.mjs` (`mane`) as inner shape; brim like `ruffle` | bone `head` only; add the hat to `COVER` in the head sheet and cut hair above it |
| armour | `bodice` and shaft of the `boot` (stiff shells) | no smoothing, one bone per plate; material `filigree` in `skin.js` is a silver to start from |

Silver ornaments on the cold side that stay unbroken lines. `thread: ['cloak']` turns yellow thread of the drawing into silver; thin or pale thread falls apart into dots. Two ways out:
1. The drawing is sharp there (Mira's coat, Oda's skirt): `lines: ['tail']` beside `thread` for the same class. It also takes the pale thread, but only where there is much of it and only where a drawing was seen.
2. The drawing is too blurred (elder's cloak, capes, kilts seen small): take the class out of `thread` and draw the ornament with `vines`, in shares (u, v) of the box of the garment. Tendril with leaves: `{ box: 'cloak', size: 46, line: [[.035, .1], [.037, .5], [.05, .9]] }` (size = height in points of the picture, 40 to 50 for a hem); plain border line: `{ box: 'cloak', plain: true, size: 4, line: [[0, .982], [1, .982]] }`. One tendril between two plain lines reads as a woven border from afar. Look at `public/textures/folk/dress_<name>.webp` to see where the hem lies in the box; an example is `vines` in `elder.mjs`. Good and evil keep the same mesh, only `dress_<name>_cold.webp` changes.

Small levers added with the first men: `bodice.openAt` (points by which the open front lies beside the middle), `BODY.sideLevel` (the side view is drawn taller by this factor; divide the measured heights by it too), `BODY.weave: true` (weave of the drawing kept in the cloth), `cut.py` `roll` (turns a head that is drawn askew).

## Quick look without a browser

`node scripts/people/quick.mjs <name,name…> <head|body|row> [goodness]` draws the baked person in about a minute (shape, pose, face and pictures are the real ones, light only roughly) into `shots/people/quick-*.png`. `NEAR=height/turn/metres,…` picks own views, `MOOD=laugh`, `DOING=carry@1.2`. For everybody side by side in the real light: `WHO=a,b,c node scripts/people/shot.mjs a row 0`.

## The cold face

One face for everybody: `COLD_REST` (children: `CHEEKY`) in `src/render/models/folk/scene/acting.js` lies under every expression as soon as the god turns evil: lids a good quarter down (`sly` adds to it), one brow raised, half a smile, chin up. `coldRest: { lids: 0.25 }` in `look` of `people.mjs` changes single amounts for one person. The test "cold people" measures it on every finished person.

## Variants and relatives of a finished person

**Variant without a bake** (other height, colours, set of the face), in `src/render/models/folk/scene/variants.js`:

```js
export const VARIANTS = { niece: { from: 'girl', height: 1.28, face: { frown: 0.15, smile: -0.1 },
  look: { dress: 'niece', hairTone: [0.6, 0.55, 0.5], iris: ['#5b7a4a', '#6f8290', 0.5] } } };
```

The children of Fjell, Seidin and Ash are variants of `boy` and `girl`: `children.py` recolours the two finished pictures and draws the border of the people on tunic or skirt. Run it after every `dye.py boy` or `dye.py girl`. For other skin and dark hair `look.skinTone` and `look.ground` (see variants.js). `shot.mjs` knows every variant without an entry in `people.mjs`.

For the dress add to `BODY` of the first person `dresses: { niece: { skirt: [.22, .36, .30], bodice: [.22, .36, .30], bodiceBack: [.22, .36, .30], band: [.2, .33, .28] } }` and run `python3 -I scripts/people/dye.py girl as niece`. Garments that are not named keep their colour; folds, weave and stitches stay. Then `loadHuman('niece')`. This was tried with exactly these numbers. For pictures enter the name in `HUMANS` and, only for `shot.mjs`, `niece: { height: 1.28, sheet: GIRL }` in `people.mjs` (never bake that entry). Limits: height within about 8 %; `hairTone` between 0.6 and 1.2, because braids and the painted hairline keep their colour; `face` up to about 0.2.

**Relative with an own face:** copy the data file, keep `body`, `views` and scales, and change a few numbers in `profile` (nose, chin), `outlines` (cheek, jaw), `eye` and `brow` by at most about 4 mm; larger steps pull the projected drawing off its place. Copy `<name>-folds.bin` too, then steps 4 to 9. This way has not been tried yet.

### Ages between two finished ones

`mira-ages.mjs` lists them (`AGES`: the two neighbours, the share, whose clothes and pictures are worn). `heavy.sh node scripts/people/between.mjs [name]` bends the finished file of the one that is worn to the blended shape of the base mesh; no pictures of their own, so never bake, paint or dye them. **After every bake of a neighbour run it again.** `WHO=a,b WHOLE=1 shot.mjs <name> row` shows them head to foot at one distance.

## Men, broad and old people

- **Beard, short or full** = `views.*.beard`: part of the head. `profile`, `outlines` and `depths` run around the beard as if it were a big jaw; the drawing paints it and it follows the jaw by itself. `SKIN` runs around it too. A full beard leaves the mouth free with `views.*.bare` (polygons taken out of it).
- **Light hair** before a light ground: `pale: true`. Then only what is even counts as background, and grey places of the face (beard, brows) keep their colour on the cold side.
- `look`: `pale` 0..1 how far the cold side takes the warmth out of the skin (men 0.3–0.6, else a beard looks dead), `coldHair` factor on hair and beard there, `keepHair`, `hairTone`.
- `look.build` [half width, front, back] of the hips in metres: poses keep the hands outside. `look.robe`: hands folded before the belly instead of hanging inside a cloak. `look.stride` how far apart the feet stand.
- `BODY.stout` metres added to the hands. `chest` how far below the neck skin is kept (open shirt 0.24; default 0.13).
- `maw` half as wide as the mouth is drawn plus a little: too narrow and one looks past it into the head (grey-blue corners), too wide and it sticks out of the cheeks.

## Soldiers
Examples: `soldier-lindra-sword.mjs` (own sheets), `soldier-lindra-bow.mjs` (no sheets of her own: body cut from the set, finished head of the weaver). Copy one for the next one; plan 90 minutes: 25 measuring, 15 head, 20 armour, 15 picture, 15 moves and lists.

**Order.** Body data first (`wear`), bake, overlay; then head data, `hair.py`, bake, `paint.py`; last `dye.py`. Helmet and crest are in the file from the first bake on: `hair.py` leaves the hair out under them.

**No own sheet**: a line in `SOLDIERS` of `cut.py`, then `python3 -I scripts/people/cut.py <name>` puts the views of the set side by side into `work/<name>-body.png` (not in the repository; needed for `dye.py`). A new person is baked once before `hair.py`, which reads the .bin. `SHEET = { ...WEAVER, body: BODY }` takes a head unchanged.

**A finished head as a base.** Take `eye`, `mouth`, `ear`, `marks`, `depths` of a finished person of the same sex and age (lindra-sword came from the porter, women from the landlady) and map them, do not measure them new:
1. Measure ten landmarks in both head sheets (top, hair line, brow, eye, ear, nose tip, mouth, lower lip, beard, chin): the list `NOSE` pairs them, `fromPorter(y)` maps any height in between.
2. `marks`: x times the ratio of the nose widths, z as distance from the tip of the nose. `depths`: x times the ratio of the cheek widths, z again from the tip.
3. Really measured are only: both lid curves, the line of the mouth, `profile`, the outline of cheek and chin, the polygons `SKIN` and `COVER`. Views of one sheet stand at different heights (here 12 points): measure the pupil in every view.

**Armour** (every part one entry in `wear`; heights in points of the body sheet unless noted; all parts have `box`, `dye`, `kind`):

| part | module | makes | important options |
|---|---|---|---|
| `plate` | parts-plate | breastplate, fits itself to the shirt below | `top`/`low` edges by angle from the front; `ribs` upright lames (lindra), `lames` rows (seidin), neither = smooth; `rows` of rivets, `roll`, `straps` |
| `pauldron` | parts-plate | overlapping shoulder lames | `lames`, `from`/`to` along the upper arm, `round`, `r`, `d`, `side` for only one |
| `disc` | parts-plate | brooch, boss, medal | `near: [x, y]` lies on the cloth there (enter it after the cloth), `relief`: flower, sun, boss, plain |
| `bracers`, `greaves`, `legs` | parts-guards | forearm, shin, bare knee | `bands`, `studs`, `cuff` with flaps, `cross` straps, `plaque` |
| `belt`, `peplum`, `strip` | parts-belt | stiff belt, cloth under it, hanging strip | `buckle: [x, width, height]`, `studs`, `slope` |
| `kilt`, `lames` | parts-lames | pleated cloth; hard skirt | `lames`: `rows: 1` = leather straps, 3 and more = lamellae; `skip` angles |
| `helmet`, `crest`, `laurel` | parts-helmet | cap with band and discs, crest, wreath | rim as `mid`, `lean`, `reach`; `band` heights and distances [front, side, back]; crest from `base`, `tip`, `wide`; `long` shortens it |
| `bristles` | parts-helmet | crest of single tufts with a parting | as `crest`; `rows`, `gap`, `thick`, `point` (0 pointed), `fan`; own parts `…Tufts`, core and `…Far`, all in `look.ranks`; boxes and classes `crest`, `crestIn` |
| `diadem`, `harness` | parts-helmet, parts-plate | band lying on the hair; crossed straps on the plate | `line`, `middle`, `high`; `lines`, `back`, `wide` |
| `cloak` | parts-cloak | short cloak and shoulder cloth | `part: 'cape'` gives the long cloth a mesh of its own |

- Hard parts take `rigid(bones)`: all points on the same shares. Never give a plate `hung` or `bind`; a skirt over bare knees takes `swing(kit)`. `shell()` turns surfaces outwards by itself (`centre` when the part is far from its own middle).
- A new helmet (horns, fur, turban) is a new function in `parts-helmet.mjs` in the frame `frame({ mid, lean })`, bound to `head`.
- `kind: 'metal' | 'plate' | 'skin' | 'crest'` choose the shine in `dress.js`; evil: `plate` becomes wet polished black, `metal` tarnished silver. Never frost.
- `sheet.body.near` takes a class from the head sheet instead of the body sheet (four times finer); `sheet.body.shift` corrects side and back views that stand higher than the front view.
- Crest: `arch` rounds it from the front, `ragged` notches the edge, `drawn: { base, tip, wide }` keeps the colours of the drawn crest when the real one must be larger to clear the hair.
- Hair under a helmet (`hair.py`): `overHair` for a blue crest that is not hair, `full` for curls standing off the temples.
- Skirt below the knee: `garments.long: true`, then the hem follows the shins; make the hidden `legs` rows slim, else the calves cut through the cloth between the legs.
- Evil key pattern without breaks: entries of `vines` with `key: number of turns`, `wide`.
- `straps` of the plate: one entry per shoulder, `[[34, 30], [-34, 30]]`.
- Bare upper arms need `bareArm: true`, else the skin of the arm ends at the elbow.

**Weapons** are not in the .bin: `src/render/models/folk/scene/arms.js` makes them from `look.arms: { people, sword, shield, bow, quiver, sheath, back }` and hangs them on the bones, `drill()` adapts the poses (shield low in cheering, sword drawn only in fight and cheer, bow low at the side except in the shot; none in the plain poses of the sheets). To exchange a model change its function in `ARMS`; a new emblem is a function in `EMBLEMS`, colours of the shield a line in `FACE`. The arrow on the string comes from `render/near/loads.js`. In `cast.js` write `arms: 1`.

**Levels of experience**: `look.ranks: { part: [from, to] }`, `human.setRank(1 … 10)`. Lindra: 1 low crest, no cloak · 2–3 cloak · 4 high crest (as drawn) · 5 leather straps over the skirt · 7 wreath. Size never changes. Without a rank level 4 is shown.

**Budget.** Allow 55,000 triangles for a full soldier with weapons. The `few` and `far` settings in the bake control the full and near outfits. The simpler weapons and outfit are the starting point for the 6–17 m model, which keeps the teeth and mouth cavity and fits 10,000 triangles including weapons.

**Tests**: one line in `SOLDIERS` of `tests/render/soldier.test.js` checks triangles, fixed shares, ranks, thighs under the skirt, and shield and blade against head and trunk in march, fight, shot, cheer and fall.

## The two advisors

Both levels reuse the crowns fitted after enlarging the full head. In advisor-face.mjs, the smirk on Ruß fades below the lower lip and the eyelid motion is separated from blinking. Check the neutral, smiling, speaking and closed eyes at both quality levels. At the hand the desktop size now follows the short screen edge (20%, plus 10% while speaking).
Flaum and Ruß are not citizens: their costume, wings and horns are made in `src/render/models/advisors.js`, head, neck, hair and hands come from the chain of the people, measured from `flaum-head.webp` and `russ-head.webp`.
1. `bake.mjs`, `hair.py`, `bake.mjs`, `paint.py` as for everybody (`flaum.mjs`, `russ.mjs`; the body is the weaver's and only gives skeleton and hands). To see them alone with `shot.mjs <name> head`, add their names to `HUMANS` in `src/render/models/preview/scene.js` while you work.
2. `KEEP=1 node scripts/people/advisors.mjs [name]` → `public/folk/advisor-<name>.bin`, `-1.bin` (low level): the head a little larger (`WHO`), eyes a little more so, cheeks slimmer, the drawn neck widened into the small shoulders by `NECK` (the same table as in `advisors.js`). It calls `small-advisors.py`: pictures in the size of the game, shadow and single strands at the edge of the hair, two places of one side taken from the other. Without `KEEP=1` the files of the citizen are removed; they do not belong into the game.
3. `python3 -I scripts/people/dress-advisors.py` → `-dress.webp`: the standing figures from the front and behind, cut out of `set-advisors.webp`. `CLOTH` in `advisors.js` says which height of the figure lies on which row.
- Horns stand in the drawn hair: `hair.gone` takes them out of the outline, `hair.over` closes the hair where they covered it.
- White hair on a grey ground: `hair.warm` tells them apart by how much redder than the ground a point is, and single hairs take the colour of the locks beside them.
- `eye.soft`: many thin lashes, long only at the outer corner. Too large a `long` wipes the ends of the brows out of the skin.
- The red ends of the hair of Ruß are the drawn ones; the shader lets glow what is red.
- Moods `sweet, beam, object, fret, wry, glee, bristle` in `acting.js` are measured by eye from the painted portraits; one brow of Ruß is always higher.
- Half of a citizen's face is dark lining of the mouth; the advisors leave it out and have a dark sheet behind the mouth instead.

## Budget

- Face 15,000–20,000 triangles (face, eyes, lids, lips, ears), densest at eyes and mouth (`fine`, `faceTriangles`): people look there first.
- Save on boots, inside of the skirt, back, everything hidden. `FEW` in `bake.mjs` limits each garment.
- The whole person near 50,000 (landlady 55,755; girl 66,377, of which 4,240 only on the cold side and 8,736 for the braids: the first place to save), far level 20,000–25,000. `LEAST` protects parts that fall apart when thinned too much.
- Pictures: 2048 points, webp, 0.2–0.5 MB each.

## Rules

- People are always dressed. Skin under clothes is removed in the bake; never store or render it.
- Invented faces only: no likeness to real people or film characters.
- Only CC0 data and our own drawings; write every source into `public/textures/folk/SOURCES.md`.
- Tests: `npx vitest run tests/folk-scene.test.js` (dressed, light, all movements without a torn joint), then `tests/folk-model.test.js` and `tests/models.test.js`.

## Known weaknesses

- Girl: in a wide laugh the corners of the mouth are still a little angular; ears a little large; hair at the crown wobbly from above, a seam in it at the back; the ruffle at the neck shows small gaps from behind; leather of the boots smeared from near; the cold hem looks like a second skirt.
- Hands are plain, without own drawing. Teeth are one row without gums.

## Mistakes already made

- Black dots beside the nose are the inside of the mouth, pale specks at its corners are teeth. `bake.mjs` pushes it behind the face at rest and in every movement; a new hollow must go through the same place.
- An ear that shows must not lie in `COVER`: it is filled from its surroundings and turns into a brown patch. Cover only the earring and the strand.
- A flap, a second box or a new `dye` name without its own entry in `BODY.seen` stays grey.
- `views` of `BODY` stand on the floor of the drawing: when the side view is taller, only its own `k` changes.

Head and hair
- Strands and cards never looked like the drawing. The painted volume did at once.
- The relief must not decide which drawing a place is coloured from; use the calm volume for that, or the picture breaks into patches.
- The drawn head smiles. As skin at rest it puts smile folds into every other expression: take the calm picture for the middle of the face and leave three-quarter and side view out there.
- Drawn lashes and lid lines must not be painted on lids that move.
- Limit how deep the hair may sink and how far it may rise at the temple, else a dark ledge stands off the face.
- Braids and clothes before the neck colour the skin unless they are in `COVER`; dark brown patches at the temple mean hair is painted where no drawing knows it; the drawn lean of the head has to be turned back (`roll`); nose and mouth sit lower in the side drawing than in front (`LEVEL`).
- Loops along the outline must only be seen from near their own direction. A tendril whose cut-out is mostly background becomes a row of dashes: leave it out.
- Single patches of hair on the neck: only the connected hair around the middle is kept.

Mouth and eyes
- The seam of the mouth tears when clipped points lose their movements; copy them along.
- Lips and lids must stay in front of teeth and ball in **every** movement, so give the ball and the hollow of the mouth room. Look at all 16 faces after each change.
- Large eyes poke through half shut lids: `recess` in `look` moves them back meanwhile.
- More `smile` on top of `grin` tears the corners of the mouth.
- Pictures on mirrored or doubled points need their own coordinates at the seam.

Clothes
- Cloth taken from the body surface shows the body. Smooth it strongly, then stretch it back to the drawn outline (`fit`).
- Smoothing pulls open edges in: start the piece well below the later hem and cut afterwards. Cutting along bone weights gives torn armholes; cut along measured lines.
- The light of the drawing contains rim light. Divide it out (`FLATTER`, and per colour on the skirt), the real folds bring their own.
- Decide the drawing by the round of the skirt, not by its folds.
- Sharpening before projecting makes bright borders; keep it low and stay inside the outlines.
- What an arm hides in the side drawing is filled from the back.
- All heights in `garments.mjs` are relative to the height of the person; a fixed 2 cm is too much on a child.
- Two layers of cloth need the same folds and at least 5 mm distance, more where the mesh is thinned.
- Closed surfaces are turned outwards by themselves (`sheet`); open ones need the right `flip`, else they look grey.
- The free space between garments on the shared picture must carry the colour of its own garment, else light dots appear along the seams.
- `flip` wrong shows as black or grey cloth, or as `nowhere seen: <class>` from `dye.py`: no drawing looks at the outside. The same line comes when a `seen` polygon misses the garment.
- Sleeves that lie outside of the drawn ones by more than their width: not the sleeve is wrong but the joint, see `shoulders`.
- A cloak or cowl hides less than drawn when its half widths come from the back view; over spread arms measure them in front.
- Hands before cloth in the side view colour it: keep the outlines two points away from fingers.
- Check that finished people stay the same: bake them again and run `python3 -I scripts/people/same.py landlady girl`. A handful of bytes that differ by a few units is rounding; do not commit those, and never re-dyed pictures of others.

### Soldiers without a head sheet
Example: `soldier-fjell-sword.mjs`. The set `set-soldiers.webp` shows them small, and only as whole figures.

1. `python3 -I scripts/people/cut-soldiers.py <name>` → `work/<name>-body.png`: front, right side, back and cold front in cells of 560 points, 1080 points tall, ground at 1149 (`tall: 1180`, `zoom: 2`, views `w: 700, y: 42`). `work/` is not kept in git: cut again after a fresh clone.
2. **Head:** `relative(SHEET of a finished person, { eye, size, ahead, body, change })` (`relative.mjs`) moves a finished head to another height and size; `change` for a few last numbers. Own hair, skin and masks are painted under the new name. The three-quarter smile of the set is ignored.
3. **Hair beyond the head:** `fall` (curtain down the back), `locks` (single ones, tail of a beard, tassel), `bun` (`parts-locks.mjs`). The set is too coarse for hair: take a plain colour with drawn strands, `flat: { locksF: [r, g, b] }, strands: { locksF: [turns, strands] }`. **Fur:** `fur` (`parts-fur.mjs`), mantle or, with `open: [0, 0]`, a closed ring; its colour does come from the set.
4. The drawing is not quite symmetrical: check mirrored polygons of legs and arms, grey stripes on the cloth are background.
5. Several sessions on one machine: bake and paint through `heavy.sh <command>`, browsers through `browser.sh`. `round.sh <name> [0]` = bake, dye, body and dress picture; `show.sh <name> <height of the head>` = `shots/people/<name>-compare.png` for the author. The preview shows rank 10.
6. Budget: near ≤ 55,000 with weapons, so about 50,000 in the file; far ≤ 10,000 with weapons and eyes, so about 7,700 in the file (`far`; small closed pieces cannot be thinned, leave them out). `look.ranks` needs five different looks at the ranks 1, 2, 4, 5, 7.
7. Emblems of the shields: `EMBLEMS` in `arms.js`. A brooch on a slope: `disc.upright`.

**Arms at the middle level.** The open end of the bare arm (`hands`) keeps seven points when the middle level is thinned, else it becomes a spike below the sleeve. `bake.mjs` does so by itself; `node scripts/people/arms.mjs [name…]` mends files baked before.

## Hands

Nobody bakes a grip. `scene/grip.js` bends every finger until its flesh lies on what is held and puts the thumb opposite; it needs only the bones of the hand and `hold: { kind, r }` in the pose (`grip` a shaft or mug, `lay` the palm on something large, `pinch` a thread, `hook` a bowstring; `r` metres). `hands.L.p` is then the middle of the thing (for `lay` the place the palm touches), so a tool simply stands at `p`. Tools have their radius in `HOLDS`. Without `hold` the hand rests by `curl` and `spread`.

- `fingers.mjs` thins the hands with an eye on bent poses; the usual `thin` leaves slivers across the joints that stand up as spikes in a fist.
- `HANDS=1 heavy.sh node bake.mjs [name]` puts new hands into finished files, everything else is only packed again (about 30 s each); afterwards `HANDS=1 node between.mjs` for the ages between. Do so after merging a file that was baked before this.
- Look: `browser.sh node hands.mjs <out.png> landlady:pour:2:R porter:carry:1:B:1:log landlady@1:walk+:1:R …`

## Portraits of the speakers

`browser.sh node scripts/people/portraits.mjs [ids|all] [calm,happy,worried|all] [folder]` → `public/portraits/people/<id>-<tone>.webp` (512 × 512, 2 s each). Light, camera and the crown of spoons are in `portrait-scene.js`, one line per speaker in `SITTERS`. Who sits for whom is `src/render/near/speakers.js`; the game shows the same person in town. A new speaker: a line there, then run the script for that id. A model name instead of an id shows a candidate; give a folder of your own then. After a bake of a person run it again for whoever wears it.

## Kambari

The [population](../drawings/kambara/people.webp) and [army](../drawings/kambara/army.webp) sheets guide the sixteen fitted variants in `src/render/models/folk/scene/kambari.js`. They share the original body rigs, head paintings and facial movements. A variant fits a new dress, complexion and hair to the dialogue, near and middle models. `headwear.js` attaches the curls, beadwork, head cloths and fluted helmets to the head bone. `arms.js` supplies the round sun shield, sword and wrapped bow. Building the two smaller crowd levels uses these same fittings.

Run from the root after changing a source garment, its UV boxes or a Kambari variant. The first command weaves the warm and cold textures in their final size. The second bakes both distance meshes and the face atlas. The third rebuilds the shared clothing and head atlas.

```sh
python3 -I scripts/people/kambara.py
node scripts/people/far.mjs "$(node --input-type=module -e "import { KAMBARI } from './src/render/models/folk/scene/kambari.js'; console.log(Object.keys(KAMBARI).join(','))")"
bash scripts/people/far-atlas.sh
node scripts/people/far-review.mjs shots/people/kambara high village kambara
WHO=kambara-weaver,kambara-mason,kambara-trader node scripts/people/shot.mjs kambara-mason row
node scripts/people/shot.mjs soldier-kambara-sword far
```

For a single garment, the first two commands accept a name such as `kambara-trader`. Only the new dress textures need the strip of eight swatches at the bottom. The variant maps the original UVs into the remaining seven eighths before attaching the new ornaments.

The `village` review uses the game's casting and camera with five citizens at 52, 24, 10 and 5.25 m, for good, neutral and evil alignment. Change the final argument to another people to compare them in the same light and at the same scale.
