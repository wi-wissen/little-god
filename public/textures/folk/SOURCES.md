# Textures of the people

| File | Source |
|---|---|
| cloth.webp, cloth_n.webp, wood.webp, wood_n.webp | own: cut by scripts/textures/folk.py from our sheet of building materials (../cloth, ../wood) |

## Base of the realistic people (everybody of scripts/people)

All from the MakeHuman community (MPFB2 data and the "makehuman system assets" package). Only data files, no program code. Each source file carries the line "released as CC0 in september 2020" or the licence field "CC0" (bone weights).

| File here | Source |
|---|---|
| ../../folk/human-*.bin | base mesh, shape files, bone weights and joints (packed in scripts/people/data, see SOURCES.md there). Head, hair, lashes, movements, clothes and jewels are our own (scripts/people) |
| skin_landlady.webp | skin middleage_lightskinned_female, reduced to neck, forearms and hands and evened out; every grown-up can use it |
| skin_head_*.webp, mask_*.webp, folds_*.webp | own: skin of the head, masks and folds, projected by scripts/people/paint.py from our own drawings <name>-head.webp and set-expressions.webp (scripts/drawings/menschen) |
| hair_*.webp, loops_*.webp | own: hair projected by scripts/people/hair.py from <name>-head.webp |
| dress_*.webp, dress_*_cold.webp | own: clothes dyed by scripts/people/dye.py from <name>-body.webp, the cold embroidery drawn by the script |
| *_oda* | own: as above, from column 5 of set-people-heads.webp and set-people-bodies.webp, cut out by scripts/people/cut.py |
| *_mira-9*, *_mira-13*, *_mira-18*, *_bero*, *_ash-quarryman* | own: as above, from set-people-heads.webp and set-people-bodies.webp, cut out by scripts/people/cut.py |
| *_boy* | own: head as mira-9, hair shortened and dyed by scripts/people/cut-head.py, clothes put together from mira-9 and bero (both set-people-bodies.webp) by scripts/people/cut-boy.py |
| dress_fjell-boy, -girl, dress_seidin-boy, -girl, dress_ash-boy, -girl (.webp, _cold.webp) | own: recoloured from dress_boy and dress_girl, borders drawn by scripts/people/children.py, colours from peoples.webp |
| skin_head_, mask_, folds_, hair_, loops_ of girl-2, boy-2, fjell-, seidin-, ash-girl-2 and -boy-2 | own: painted by hair.py and paint.py from set-children-heads.webp (front and side; the back put together by scripts/people/cut-children.py) |
| dress_ of the same eight (.webp, _cold.webp) | own: recoloured from dress_boy and dress_girl, borders, blossoms and feathers drawn by scripts/people/children.py; fur from set-children-heads.webp |
| human-mira-11, -15, -21, -24 (no pictures of their own) | shape between two of mira-9, -13, -18, -27 by scripts/people/between.mjs; pictures of mira-9, -13, -18 and -27 |
| *_soldier-fjell-sword* | own: head as elder-head.webp (relative.mjs), clothes from set-soldiers.webp, cut out by scripts/people/cut-soldiers.py |
| *_soldier-ash-sword* | own: head from soldier-ash-sword-head.webp, feathers before the background taken off by scripts/people/cut-head.py, clothes from set-soldiers.webp, cut out by scripts/people/cut-soldiers.py |
| *_soldier-ash-bow* | own: head from soldier-ash-bow-head.webp, feathers before the background taken off by scripts/people/cut-head.py, clothes from set-soldiers.webp, cut out by scripts/people/cut-soldiers.py |
| *_soldier-lindra-bow* | own: head as soldier-lindra-bow-head.webp, clothes from set-soldiers.webp, cut out by scripts/people/cut.py |
| *_soldier-seidin-sword* | own: head as soldier-seidin-sword-head.webp, clothes from set-soldiers.webp, cut out by scripts/people/cut-soldiers.py |
| *_soldier-seidin-bow* | own: head as soldier-seidin-bow-head.webp, clothes from set-soldiers.webp, cut out by scripts/people/cut-soldiers.py |
| *_soldier-fjell-bow* | own: head as landlady-head.webp (relative.mjs), clothes from set-soldiers.webp, cut out by scripts/people/cut-soldiers.py |
| *_fjell-herder*, *_seidin-teamaster* | own: head as elder-head.webp (hair of the first dyed by scripts/people/dye-head.py), clothes as fjell-knitter-body.webp and seidin-calligrapher-body.webp (refit.mjs) |
| *_lindra-spinner*, *_seidin-flowerwife*, *_ash-storyteller* | own: head as fjell-knitter-head.webp (hair dyed by scripts/people/dye-head.py), clothes as landlady-body.webp, seidin-calligrapher-body.webp and ash-stargazer-body.webp (refit.mjs) |
| *_ash-braider*, *_ash-shellwife*, *_fjell-singer*, *_fjell-steadwife*, *_seidin-orchardwife*, *_seidin-silkwife* | own: heads and collars from set-women-heads.webp, cut out by scripts/people/cut-women.py; clothes as ash-potter-, ash-stargazer-, fjell-knitter-, fjell-shepherdess-, seidin-gardener- and seidin-calligrapher-body.webp (refit.mjs, dye.py) |
| *_lindra-priest*, *_fjell-priest*, *_seidin-priest*, *_ash-priest*, *_fjell-priestess*, *_seidin-priestess*, *_ash-priestess* | own: heads as fjell-carpenter, porter, smith, seidin-calligrapher, landlady and weaver (hair and skin dyed by scripts/people/dye-head.py), clothes as elder, fjell-knitter, seidin-calligrapher and ash-stargazer (refit.mjs, dye.py) |
| skin_girl.webp | skin young_lightskinned_female, reduced the same way; for children |
