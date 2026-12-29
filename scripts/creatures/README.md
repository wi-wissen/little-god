# Hero creatures: from the drawing into the game

One mesh per species with three shapes (baby, teenager, adult), fitted to the outlines of its drawing, painted from it, with fur layers, long hair,
moist eyes behind real lids, one skeleton. The lion is the pattern. **One species = one data file, one behaviour file, one set of pictures, one baked file**, so
four people can build side by side without touching the same file.

| Yours (`<kind>` = wolf, cow, tiger, ape) | What |
|---|---|
| `scripts/creatures/species/<kind>.mjs` | measures of the drawing, blobs of the body, hair, claws, teeth, horns, eye colours |
| `src/render/models/creature/hero/species/<kind>.js` | wicked colours, posture, habits, jewellery. |
| `public/creatures/<kind>*` | written by the scripts, never by hand |

Everything else (`*.mjs` here, `hero/*.js`) is shared. If you need something there, keep the lion's result unchanged, add it as an option with the lion's value as
default, and commit it on its own; `tests/hero-creature.test.js` runs over all species that are not `null`.

## Steps for a new species
1. `python3 scripts/creatures/grid.py` puts a measuring grid on a piece of the drawing. Read off, per age: ground line, middle of each view, joints, radii. Units are
   pixels of the drawing: x to its left from the middle of the front view, y up from the ground, z ahead from the hip in the side view. `metres` = size in the game / height in pixels.
2. Copy `species/lion.mjs`, replace the numbers. All three ages must give **the same blobs in the same order**. `hairy` boxes: parts of the outline that are long hair, not body.
3. `bake.mjs <kind> shape` writes `shots/creatures/<kind>-shape.png` (body over the drawing, all views) and prints the mean miss at the outline. Below 5 px is good. Repeat until front, side and back fit.
4. `bake.mjs <kind> mesh paint look` → `<kind>-painted.png`: the skin with the colours of the drawing, without light. Look for eyes or background smeared on the body: `nod`, `level`, `mid`, `k` of a view are off.
5. `bake.mjs <kind> hair pack`, then `null` → the behaviour object in `hero/species/<kind>.js`. From here on it stands in the game.
6. Pictures, compare enlarged beside the drawing, correct, repeat. Every age, good and evil, front, side, head.
7. `npx vitest run tests/hero-creature.test.js tests/creature-model.test.js`

```bash
scripts/people/heavy.sh node --max-old-space-size=6000 scripts/creatures/bake.mjs lion                 # all steps, about 70 s
scripts/people/heavy.sh node --max-old-space-size=6000 scripts/creatures/bake.mjs lion hair pack       # only what changed: 12 s
scripts/people/browser.sh node scripts/creatures/shot.mjs out.png 620 620 3 lion,0,1,0,1.5,idle@1,0.68 draw:creature-lion,1490,10,540,470 ...
scripts/people/browser.sh node scripts/creatures/shot.mjs out.png 100 100 1 cost lion                  # frame cost
```
Cells: `kind,growth,alignment,angle,zoom[,action@seconds[,height[,quality[,options]]]]`, options `pet`, `eye`, `bare` (no fur and hair: shows whether a fault lies in the skin), `hull` (volume without locks), `dry`, `go` (runs on from the cell before), `girl`, `house` (beside him, for the size), `far1`…`far3`, `x0.2` (moves the view), `up0.7` (from above, radians), or `draw:file,x,y,w,h`.
Start pictures in the background: there is a queue for the whole machine. Put no `timeout` before `browser.sh`, it would count the waiting.

| Step | Does | Changes to … need it again |
|---|---|---|
| `shape` | blobs → mesh of the adult → the same points at the other ages → fitted to the outlines | joints, radii, blobs |
| `mesh` | eye openings, four levels (same points, other index lists), atlas, bone shares, length and stroke of the fur | `dense`, `furry`, eye measures |
| `paint` | every texel takes the views that look at it most directly | views, `nod`, `level` |
| `hair` | hair volume and curved locks, coloured from the drawing | `mane` |
| `pack` | claws, teeth, horns, whiskers, seats of the lids; writes `public/creatures/` | `hard`, `eyes` |

## Fields of `mane` (per age; all ages the same lists in the same order)
`hull` volume (eggs), `middle` its rays start here, `part` the hair flows away from here, `face` egg without hair, `long(p)` length, `lift`, `wide`, `sweep` to one side ·
`fit` the views whose drawn outline the volume is stretched onto (all by default, `[]` = none, right for a head almost without mane; the bake prints the miss before and after, below 10 px is good) ·
`crown` lower top of the volume, so that the tuft stands above it · `keep(p)` share 0..1 of the lock width at a root: 0 keeps shoulders and chest free ·
`wreath { n, brow: [from, to, share], from, to, len, deep, wide }` locks at the edge of the face, angles 0 = top … π = chin, `wide: 0` hides them · `quiff` curls of the tuft, traced on the picture of the head ·
`tufts [{ bone, at, spread, dir, len, wide, n }]` on the short fur, mirrored · `tail { len, wide, open }`. A lock has 32 triangles; about 900 are the limit (`S.locks`: directions tried).
Locks show the drawn hair itself: each lies as one piece in `<kind>-<age>-hair.webp` (`strokes.mjs`), bent along the drawn strokes. A changed value in `views` therefore needs `hair pack` again.

## Fields of the behaviour file `hero/species/<kind>.js`
`wicked { tone, blot, mane: [root, tip] }` linear colours · optional `pale` tone of fur without colour, `stay` 1 = locks keep their drawn stripes, `shag [small, grown]` strands of `kind: 5`, `glow` colour of the cracks, `squint`, `smirk`, `cheeky` (one brow up) · `rises [first try, for good]` · `down` actions on four legs when grown · `build(o)` jewellery, see `hero/jewel.js`
(`blossoms(o, …)`: place relative to a bone, so that it grows along) · `actions` own habits: `{ len, rate, up(t), quad(t) }`, both postures needed.
`hue` corrects the colours of the good one, `wicked.keep` 0 … 1 lets the wicked hair stay the drawn colour (light chest, dark back), `wicked.young`, `full` share in the baby and growth at which it is
full, `wicked.grin` parted lips · `scar { at, grows, bites }` · `habits [instead of breeze, of groom]`, `bedtime` action before he sleeps.
Water, wind and drops work for every species (`setWet`, `setWind`), the eye opening is cut out of skin and fur in the shader.

## Further options of `scripts/creatures/species/<kind>.mjs`
`lopsided` parts that are not mirrored · `finer` [name, factor] finer blobs · `seat` how far from the ball the lids end · `eyes { cross, smile }` look turned to the nose, strength of the smile · view `blank` box
that is not painted (drawn eye of the side view) · `mane`: `below`, `above` heights between which the drawn outline counts as hair (else ears and hanging arms do), `top` no roots higher, `bare` balls without locks.

## What differs between the species
- **No long hair at the head** (cow, tiger): leave out `mane` or give a small one; tufts at chest, cheeks and elbows are a `mane` with a small volume, `quiff` are curls traced on the picture of the head.
- **Ape:** no tail: leave out the `tail…` joints, the bones stay unused. His adult pose on the knuckles is simply the drawn one; `down` in the behaviour file lists actions for which he goes on all fours, `rises: [2, 3]` = never stands for good; his standing pose then comes from the actions that need hands.
- **Cow:** hooves are blobs in place of `paw`; `claws` are not used. Collar and bell: `build()` in the behaviour file, returns `grow`, `align`, `detail`, `update`.
- **Tiger:** stripes come from the drawing. If a view lacks them, the neighbour views fill in; check the inner legs.
- **Wolf:** the good drawings have no scar, so it is not a blob: `scar` in the behaviour file bites it out in the shader, more with age and wickedness; its shreds are hard parts.
- **Grey fur** is hardly warmer than the paper: `paper` = red minus blue that tells them apart [skin, more where bright, long hair], `lidfur` the same for the lids. `<drawing>:fill` closes holes in the mask.

`lip.ink` widens the painted line of the mouth of an age (1 = fine line, the baby needs more under its fur).

## Options of `species/<kind>.mjs` for all (left out = as the lion)
`unfold` rounds that smooth folds after the shapes were carried to the other ages (shoulders of baby and teenager) · `even` rounds that calm the surface after the fit (6) ·
`wrap` weight of the side view straight through the body where no view looks: stripes run on over back, belly and inner legs · `pale { k, c }` paler inner legs ·
`views.<v>.veil [[x0, y0, x1, y1]]` boxes of the sheet that show the tail and paint nothing else (only with `wrap`) · `lidfur [least red, least, most]` how light and how warm (red minus blue) a colour must be to count as the fur of the lids (0.55, 0.24, any) ·
`glow [{ line: [[x, y, side]], both, wide }]` cracks of light on the grown body, side 1 front, -1 back, 2 left flank (x is z); kept in the alpha of the picture ·
`tufts`: `kind: 5` strands that only the wicked one shows, `lift` how far a tuft stands off (0.32), `view` the only view it takes its colours from, `from` the place on the body it takes them from, `hollowed: true` the hollow behind the upper lip counts as inside of the mouth too: `gullet`, no fur, no tufts, `skin: true` a tuft near the mouth moves with the skin it grows from (head, jaw, neck, chest), else it would come through the opened jaw ·
species-wide `crown` the top of the head, seen by no view, takes the outline of the side view (with `wrap`) · per age `blind [middle, radii]` a hidden place that takes the colours around it (under the chin) ·
`belly [middle, radii]` per age and `cream` the colour of unseen skin there ·
`lip.arch` height of the middle of the lips, `lip.over`, `lip.below` factor of the distance above and below it (small = wider), a tuft or blob `mid` under the nose closes the middle ·
strands of `hard`: `furrow` (0 … 1) fine dark grooves across in shape and colour at every other step, instead of `ring` or `rings`; `wicked.rust` [from, to] share of colour from which fur counts as coloured (`tone`) instead of `pale`; `wicked.scowl` may be [baby, grown]; `wicked.raise` lifts and widens the corners of the grown one's grin; in `eyes`: `lidPlain` lids in the colour of the fur around the eye without drawn rows, `lidLight` (0 … 1) lighter upper lids, `point` shape of the corners (0.5 round), `straight` share of `cross` that goes when wicked, `liner` dark line out of the outer corner, `seam` rows of the lids with drawn colours, `free [from, to]` ring around the eye, in radii, where the drawing is not used.
- `hero/species/<kind>.js`: `soft` soft tips at the outline · `smile [baby, grown]` added to every smile, below 0 when the drawn mouth smiles already · `bow [baby, grown]` head bent at rest · in `wicked`: `pale` tone of pale fur, `stay` locks stay striped,
  `shag [baby, grown]` strength of the strands of kind 5, `glow` colour of the light in the cracks, `squint`, `scowl`, `cheeky`, `smirk`.

## Options that came with the ape (left out = as the lion)
- `species/<kind>.mjs`: `shag` locks all over the body (options below, at the wolf); `mane.rise`, `bangs`, `big` hair that stands up, over the forehead, wider; tufts with `kind: 4` = grey brows of a wicked one, from growth 0.55; `veins` traced glowing
  cracks; `gullet` colour inside the mouth; `ink: 0` no added lip line; `bold` paints also from slanting views; `lip.loose`; `eye.reach`; in `eyes`: `lids: 'skin'`, `wide`, `cross`, `smile`, `grin`, `squint`.
- **Two coats, shaggy all over** (wolf), all off by default: `species/<kind>.mjs`: `shag { where, tight, size, way, match, colour }` where locks sit, how close, how large, which way they lie and whose colour they take (head of the
  step in `step-hair.mjs`); `pieces` parts per lock (fewer = fewer triangles); `rootwide` a lock takes a strip of the drawing that is as wide all along as its first third; `mane.throat` below this height the face lets locks through; `rim [skin, soft, locks]` how far inside the outline colour is taken (bright rim light stays out);
  `lipline` no drawn mouth line, only the added one, fading at the corners; `tame [[{ bone, c, k }] …]` calm colour for a part seen only at its rim; `smaller { nose }`; `eyes { straight, even }` upright pupils, even change to wicked.
  `hero/species/<kind>.js`: `hue`, `warm { hue, split }` colour of the dark and of the light coat; `calm` softer colour of the locks; `fluff` lighter roots; `even`; `wicked.brow`. Page option `game`: sky light and tone mapping of the game.
- `hero/species/<kind>.js`: `stands` actions for which he gets up, on his knuckles otherwise; `hands` holds things in the hand; `press: 0` closed lips are not pressed together; `planted` between teenager and adult the front feet stand flat on the ground (radians by which his hanging hands turn); `gape` share of the opening of the mouth of the baby; `fray`, `matt`, `thin` look of the locks; in `wicked`: `bare` colour of naked skin, `wild` locks stand off.

## Eyes without a black ring
In `eyes` of `species/<kind>.mjs`: `edge: 'soft'` = the upper lid gets darker towards its edge as in the drawings, the lower one hardly, no ring; the lids go under the skin beside a narrow nose. `wide` = radius of the iris (angle on the ball,
0.66 if left out), `pupil` = factor for the pupil. Bare faces: also `lids: 'skin'`. Then `bake.mjs <kind> pack`. Left out = ring as before.

## Muzzle and brows
A clean smile needs a muzzle without fur: `furry` with `pad: 0, lobe: 0, under: 0.1`; the fur also ends by itself at the line of the lips. A blob `lobe` closes the notch under the nose. `lip.arch: 0` no rise of the line in the middle.
`brows` of an age: `[[x, y, half width] …]` from the nose outwards on the picture of the head, painted as an arc on both sides. `eyes.cross` below 0 moves the iris outwards, away from the nose.
Every lock takes its picture along one drawn stroke (`comb` in `strokes.mjs`), so nothing drawn crosses it.

Open mouth: `gullet` = its colour, `cheeks: [from, to]` = share of the way to the corner where that colour fades (0.72, 0.9; long snouts, seen into from the side, need more), `palate` = how far above the lips the wall at the very back still counts (small ages of a long snout), `gulletOfAdult: true` = the walls are found on the adult as well, gaps closed, no fur in there (then bake from `mesh`), `gulletInHead: true` = not on points the neck carries. Look at `roar` and `yawn` at all ages: locks right under the chin come through the opening jaw, `keep` them away (`chin()` in the lion).

## Mouth corners, hairline, layers
`lip.taper` (0.5): from this share of the way to the corner the mouth narrows to a point instead of being cut off (no notches when closed). `mane.wreath.edge: [first, last]` = how far the rows of the wreath lie from the rim of the face (1.12 if left out).
`tufts[].lift` = how steeply tufts stand (0.32); tufts at forehead and temples make a hairline, the wreath cannot reach there. In `hero/species/<kind>.js`: `layers: { high: 4 }` = fewer layers of short fur, frees triangles for locks.

## Slender drawn locks (`flow`)
The first way of building long hair (above) gives broad leaves. The second one, switched on per species, gives slender locks: `step-mane.mjs` in place of the lock part of `step-hair.mjs`. Left out = first way, byte for byte.
- The **volume shows the drawing itself** (every triangle takes the view that sees it best). Locks lie on it for depth, a soft outline and movement; they need not cover it.
- A lock takes its **strands** from `public/creatures/strands.webp` (locks cut out of the drawing of the lion and laid straight by `strands.mjs`; above brightness, below how much hair there is) and only its **colour** from the drawing of its own species. So the picture serves all species.
- Broad locks first, the finer ones split off from them. `info.hair.order` keeps the broad ones when quality and distance take locks away.

**Convert a species**
1. `species/<kind>.mjs`: `export const flow = { seg: 10, n: 440, own: 0.6, wide: [[0.3, 1.75, 1.1], [0.6, 1.3, 1], [1, 0.62, 0.95]], strands: 4, crest: 3, tail: 60, calm: 0.75 };`
   (`n` locks on the volume, `own` share of them that starts by itself, `wide` see the lion, `strands` / `crest` locks per curl, `tail` locks of the brush.) A lock has `seg * 4` triangles.
2. `hero/species/<kind>.js`: `drawn: true`, `locks: { high: [near, .., .., far], medium: […], low: […] }` = share of the locks per distance.
3. In every age of `mane`: `behind: [6, 16]` (ears free in front, hair behind them) and `over: 0.2` (the volume reaches the drawn outline). Longer `long`, narrower `wide` than before.
4. `bake.mjs <kind> hair pack`. Look at it with the cell option `hull` first: it must already read like the drawing. Then with locks: front, side, back, `up0.7`, `roar`, `yawn`, `far3`, all ages, good and wicked.

`shag` works with both ways (its locks then have `seg` pieces: lower `n`, mind the triangles). `bangs`, `rise` and tufts with `kind: 4` (ape) belong to the first way only and would have to be added in `step-mane.mjs`.

More fields of `mane`, only read with `flow`: `crest` curls traced on the side view, `[half width, [x of each copy], spreading outwards, [x, y] …]` · `flick` how far tips stand off · `curl` S of a lock (0.3) · `lean` curls of the crest bend to one side · `tall` stretches quiff and crest upwards.
Also: `gather: [0, 0.8, …]` how far each curl of the quiff joins the first one, so that they read as one tuft · `comb` height of the crest apart from `tall` · `droop` locks beside the face that stand off sideways hang down.
Fields of the volume (both ways, off if left out): `behind`, `over` (0.8), `puff` wider at the sides, or `[share, from, full, to, gone]` in heights of the direction (-1 … 1) · `out` seen from the front the ears stand out of the volume, which ends at so many radii from their middle · `brow` below this height the forehead stays free · `slope: [low, high, share]` the volume sinks into the forehead instead of ending as a shelf.
In `hero/species/<kind>.js`: `drops: { count, thread, big }` more water, every second drop drawn out to a thread; in `wicked`: `young` = how much of the wicked colours a baby shows (0.2). In `eyes`: `tender` = share of the smile a baby shows (1).

For a species with long fur all over (wolf): `flow.rim` (1.32) how much brighter than the middle a lock behind the face may be before it counts as rim light · `shag.plain` with `match`: every lock of the body has one colour, the place of the drawing closest to the painted skin at its root, never much brighter than the rest of that bone · `shag.colour` also holds for the brush of the tail · tufts take `kind: 4` (wicked brows) here too. `shag.even(bone, place, age)` → [least, most] brightness of a lock against the middle of its bone (at most 1.22 if left out) · fifth value of `shag.size` = height of the root above the skin (-2; 5 to 8 lets thick tails and ears show layers instead of a smooth coat) · `shag.extra { n, where(bone, place), size(age, bone) }` = further locks that grow only with the wickedness (kind 5), for wet strands on limbs that are smooth when good; needs `wicked.build`.
In `wicked` of `hero/species/<kind>.js`: `build: { coal, reach, bones: { chest: [ink, thick], … } }` a wicked one that is darker and broader than the good one. `ink` 0 .. 1: share of the wet dark colour `coal` on that bone (the front of the trunk and the muzzle stay light, the forehead is darkest); `thick`: how far skin, fur and locks stand out, in heights; `reach`: how far the arms stand further out. Off if left out: the shaders of the others stay as they are.

**Farthest level, all species:** the eyeballs are gone there; the skin closes the openings with a fan and paints a simple eye on it, good and wicked colour, in the same draw call.

## Face without leftovers (options, off if left out)
`species/<kind>.mjs`: `clean: true` = the eye and brow drawn in the side view stay off the temples · `softBrow: { <age>: px }` = brows as one soft arc on short fur, so many pixels of the drawing nearer to the eyes · `gulletWide: true` = the inside of the mouth is coloured up to its corners · in `eyes`: `leer` = how much further a grown wicked one pulls up the corners of his mouth and his nose,
`rim` = from how flat an angle an eye opening is still cut (0.12) · in `flow`: `dense(p)` = more locks near a place of the adult. `hero/species/<kind>.js`: `mouth: true` = dark red mouth without the grey gloss in slanting light. With `drawn: true` the volume that looks forwards gets the drawn strands, combed away from the face. After `clean` / `gulletWide` bake from `mesh`.

## Bare skin, a shell, a wicked side with a shape of its own (turtle; off if left out)
`species/<kind>.mjs`: `bald: true` no fur, no locks: leather with relief from the painting · `wicked` a second list of three ages with the same blobs in the same order: the head gets another shape and pictures of its own (`<kind>-<age>-bad.webp`), the body
stays; the game mixes six shapes · `lips: true` points at the mouth keep their distance to the line of the lips in every shape, the lower lip measured with the mouth closed · `snug` how near the edge of the eye opening comes to the drawn one when a second head pulls it long ·
`press(age, points, share)` pushes the body under something that is built in the game (shell) · `extra(age)` such parts for the pictures of the bake · `pack(ages, skeletons)` fields that go into the file · `touch(age, skeleton, grab)` → function that changes a painted point (leather where no view looks) ·
`eyes`: `same` both sides of a wicked face frown alike, `white`, `sallow` the white of good and wicked eyes, `small` radius of the wicked iris. `fierce` 1 = the upper lid of a wicked one slants down to the nose. `touch` gets the mean colour of the place as last argument.
A view: `to`, `at`, `k` where a point of the drawing lies on the body and how much larger it is drawn · `part` 'head' or 'body' · `like` its weight · `rim` how far inside the outline colour is taken · `hide` outlines of things drawn over the skin.
`hero/species/<kind>.js`: `bald` · `stiff` how much of the bending of the back a shell takes away · `swap` [from, to] when the picture of the adult replaces that of the teenager · `wicked.slack` share of `press` that stays when wicked · `tuck` in a pose: head and limbs draw into the shell.
The shell (`hero/shell.js`) is numbers only, tested in `tests/shell.test.js`; its colours are computed from the place on the unrolled dome. The wicked one is wider (`WILD`), its thorns stand in the plates and on the rim (`EDGE`).
Frame cost: `shot.mjs x 1 1 1 cost <kind> [alignment]`.

## Traps
- `files … hair.webp` missing in the game: `pack` was run without `hair` after merging. After every merge of shared changes run all steps once.
- A strip of hair at the hip or thigh: a lock rooted too low at the volume. `keep` it away. Skin that moves with the wrong limb: `weights` lets no bone more than two joints away have a share.
- The **rest pose** is half way between standing and four legs, every bone unrotated. Blobs are written in the drawn pose; the scripts move them.
- **Jaw:** modelled open, closed by the game. Teeth must lie behind the lips, else they shine through the closed mouth.
- **Eyes:** `wide`, `up`, `low` are angles on the ball. Take them from the drawing: half width = r·sin(wide). Too tall = staring, iris too small = frightened. The seat of the lids is measured per age on the uncut surface, because rays fall through the opening.
- **Brows and mouth:** neutral is the drawn face. Inner brow up or corners of the mouth down looks sad at once; the author wants that never.
- **Coverage:** materials with soft edges must use `COVER` (shade.js), else the alpha of the fur makes holes in the canvas and everything gets a grey veil.
- **Dark things turn grey** when the triangles are wound the wrong way round: you see the inside.
- **Colours** in the file are those of the drawing (sRGB), they become linear while loading.
- Wicked = same mesh, same posture. Only `wicked`, teeth, horns, claws, look. `species/<kind>.mjs` gives every hard part two sizes: good and wicked, per age.

Options for a species, all left out for the lion: `rest` directions of the limbs in the rest pose · `views.*.hide` / `tail` outlines on the drawing that belong to jewellery, horns or the tail and give no colour to the skin ·
`firm` tufts sit only on the limb they move with · `bow` · `bad` wicked shape of a hard strand · `lip.pull` where the smile pulls · `lidfur` [least red, least red over blue] what counts as fur around the eye, `eyes.sly` lowers the lids of the small wicked one,
`eyes.smile` share of the smile on the good side · `wicked.tufts` in the behaviour file: tufts keep the colour of the skin, `wicked.grey` pale fur turns grey and hangs in wet strands.

### Playable species and existing companions

`CREATURE.species` is the menu and network roster. Use `CREATURE.allSpecies` to validate scripted opponents and preserved companions. The rendering registry also contains the turtle, which is outside the simulation roster. The deer, panda and penguin projection sheets live in `scripts/drawings/tiere/`. Run `node scripts/creatures/bake.mjs <kind>` for each one. The penguin uses the same bones for its flippers, with the two-foot solver (`biped`) keeping the flippers free even when the chick slides on its belly, `keepHard` for the distant bill and a grip between the tips. The panda rises at the same age as the lion. Its teenage projection shows it on all fours, so its scale is set by the upright rig. Its eye mask is controlled by `wicked.build.mask`.

For the two faces used by the menus and HUD, run `python3 scripts/key/beasts.py`. The new sheet is available without Git LFS. The older portraits are only rebuilt when their original is checked out.
