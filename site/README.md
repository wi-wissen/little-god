# The website

Static pages in English and German, made at build time by `scripts/site/plugin.js` from plain functions; no framework, no game code, no request to another host.

## Home page, creatures, world: pages that fill the window
Built like the page of a game of today (`KONZEPT.md`): one picture out of the game, one heading, two sentences at most, and one turn of the wheel is one page. A page may be `long` (home, the creature): it stands still while one scrolls through it, four notches from one end to the other, and only then the next page comes (`deck/deck.js`).

| | |
|---|---|
| `deck/deck.css`, `deck/deck.js` | the pages: `.deck > section.page > .shot + .say`; wheel, keys, dots; `.pick` is a page with a row of names, each with its picture and its words |
| `pages/home.js`, `text/home.js` | markup and words |
| `home/home.js`, `home/home.css` | what only the home page has: the creature that changes between good and evil, as one scrolls or with the slider |
| `home/soul.js`, `home/view.js` | the living creature: the model of the game in front of a picture out of the game, both seen by one camera. Loaded when it comes near; without WebGL `home/reel.js` shows pictures of it (`scripts/site/take.mjs`; take them again when the lion has changed) |
| `home/promo.js` | the large pictures (`p-*`, 3840 × 2160): land, hour, camera, who stands where. `SPLASH` in `pictures.js` has those of the lands |

- The words stand at the bottom left, on the shade that `.shot::after` brings, so the subject of a picture belongs to the right of the middle and into the upper two thirds. `.end` and `.sail` are the other way round.
- Sizes of type in a deck grow with the window (`--huge`, `--big`, `--lead`, `--act` in `deck.css`).
- **Turning a page is not a movement.** Reduced motion takes away what glides and drifts, never the pages. Fingers have the snapping of the browser. A window lower than 520 px shows its pages as high as their words.
- Everything stands in the page without script, one below the other. The first view on a phone stays below 700 kB.
- The trailer (`raw/trailer/`, Git LFS, one film per language) is put into the build by `scripts/site/plugin.js` and fetched only when somebody asks for it.
- `node scripts/site/home.mjs --draft p-lion` shows a picture small and soon, `--raw` takes it, `--again` writes the files from what was taken.

## The other pages: one idea each
No template. Every page takes one thing out of the game and lets it carry the page (`pages/<name>.js`, its styles stand together in `site.css`):

| Page | Idea |
|---|---|
| Creatures | A deck: five cubs, the same five grown up, the same five under a bad god, then each at what it does best, how they learn and work, the lion at the sea |
| The world | A deck of sights: castles in the snow, gardens in bloom, cities, wonders, giants; five peoples, the editor |
| Controls (`how`) | No idea at all, on purpose: whoever comes here looks for a key. Mouse, fingers, keyboard, signs, out of the lists of the game |
| Together | Four hands of four gods over one village; the code of a room, the greetings, sun and moon as large signs |
| Blog | News from above: headlines, large. Paintings are labelled as illustrations |
| Extras | The DVD case stands there and can be turned; wallpapers straight out of the game |
| Press | Numbers to quote, words to copy, pictures to use |
| Privacy, legal | Quiet type and nothing else |
| 404 | The open sea |

- No page compares good and evil side by side, except the special issue: a handbook has to show both shapes of a thing.
- **Give nothing away.** Outside the walkthrough no page tells what happens in a land or lists the lands one after the other. Pictures show how varied the world is, and say no more.
- **What is read stands in the middle of the window**, on 32 inches as well. A reference begins with what people look up, not with pictures.
- An address that has changed goes into `MOVED` (`routes.js`); the build leaves a page there that sends on.
- **No shade behind words** outside the decks. Pictures are taken with a calm part for them (`shots.js`): ink on a bright sky, cream on a night. `node scripts/site/contrast.mjs` measures every word on every page against what really lies behind it.

## Where is what
| | |
|---|---|
| `routes.js` | all addresses in both languages; links, language switch, hreflang, sitemap, build and tests follow |
| `text/` | texts per page and language, `text/common.js` for all pages |
| `blog/` | `posts.js` list of the posts, one file per post. News are for players: what is new for them, no technology. Comparison: rules in `compare.js` |
| `pages/` | markup per page; `parts.js` the few pieces that several pages share, `chart.js` names of the lands |
| `shell.js`, `html.js` | frame of a page, head, foot, 404; pictures with all sizes |
| `base.css`, `bar.js` | what all pages share: fonts, colours, the gold button, head and foot, remembered language |
| `site.css`, `main.js` | looks and movement of the pages below the home page |
| `shots.js` | their stills and the wallpapers out of the running game: `node scripts/site/home.mjs [name …]` |
| `pictures.js` | all other pictures: figures out of the models, lands from above, the interface, paintings |

## Look: what a new page needs to know
A page is `{ text: { en, de }, body(c) }`, entered in `PAGES` (`shell.js`) and `ROUTES` (`routes.js`). Everything around it comes by itself. It may also bring `head(c)`, `entry` (a script of its own in place of `main.js`; import `bar.js` and `base.css` or `site.css` there), `cls` (more classes for `<body>`) and `under` (the entry of the head it belongs to, for example `guide` for a chapter of the handbook).

**Tokens** (top of `base.css`, light and dark after the browser; never write these colours again):

| | |
|---|---|
| `--ground`, `--mist` | the page · a second, quieter ground for a section in between |
| `--text`, `--muted`, `--line` | words · less important words · fine lines |
| `--plate` | buttons that are not gold |
| `--ink`, `--cream`, `--night` | the same on both sides: words on a bright picture, words on a dark one, the night as a ground |
| `--gold` | only for `.play`, and for the ring around what has the focus |
| `--side` | distance of the words to the edge of the window; from 1920 px on it grows, so that they keep 1744 px in the middle. Do not give it another value on `<body>`, head and foot use it |
| `--rim` | the same without growing (20 to 88 px), for the inside of a column |
| `--hover`, `--press`, `--plate-hover` | what a button does under the pointer, as in the game: a little darker (a plate on dark ground: lighter), smaller while pressed |
| `--huge`, `--big`, `--lead` | sizes: `h1` of a page, `h2`, first lines under a heading |
| `--soft` | the curve of every movement |

**Type:** Besley 780 for `h1` to `h3`, large and close (`--huge`, `--big`), 1.4 to 1.9 rem for `h3`. Figtree for all the rest, 17 px and up, 400 for text and 650 to 760 for what is pressed. One `h1` per page. Lines of text up to about 40em.

**Head** (`.bar`, `bar.js`): always there. On a deck it lies on the pictures; elsewhere it is transparent over the first view, in the colour of the text, and dark after that. If the first view is a picture, say on the page in which colour: `.p-name { --top: var(--ink); }`. Leave 104 px free at the top (`.title` does so). Anchors keep 88 px free (`scroll-padding-top`), so a rail that sticks starts at 88 px. Below 860 px the ways are in a menu.

**Entries of head and foot:** `NAV` and `FOOT` in `shell.js`, words `nav.<id>` in `text/common.js`, a shorter one for the head as `nav.<id>.top`. An entry shows only if `routes.js` has an address for it and the build has what it `needs`. `guide` and `walkthrough` are prepared: add their addresses and they stand in head, menu and foot.

**Words on pictures** outside the decks: never on roofs, trees, fur or faces, and never with a dark cloud or a gradient behind them. In this order: take a picture with a calm part (`shots.js`: the camera looks a little higher) and write in ink on a bright sky or in cream on a night; put the words beside or under the picture; put a light plate behind them (`--ground`, 8 px round), as the answers in the sky of "How to play". `node scripts/site/contrast.mjs en <page>` measures against what really lies there, 4.5 at least.

**Parts** (`html.js`, `pages/parts.js`, looks in the first block of `site.css`):

| | |
|---|---|
| `pic(root, name, o)` | a picture in all sizes and both formats; `tall` for upright windows, `eager` only for the first one |
| `scene(c, name, o)` | the same over the whole window; takes `name-tall` by itself |
| `screen(c, name, alt)` | the interface, in the language of the page |
| `aside(c, who, mood, words)`, `face` | one of the two advisors has something to say |
| `play(c)` | the gold button |
| `drawn(c)` | label for what is painted |
| `.title` | first view of words alone: `h1` and a paragraph |
| `.plate`, `.load`, `.acts` | other buttons, large and small; buttons side by side, equally wide |
| `.words` | long text in one column: headings, lists, figures, `.pull` |
| `.quiet` | heading on the left, text on the right, a line above |
| `.last` | end of a page with the button |

- Gold at most once in a first view. What stands side by side is equally wide.
- **Everything is flat.** Buttons are one shape in one colour: no shadow, no gloss, no edge, no frame, and all of them answer the pointer in the same way. No shadow behind pictures either. `tests/site.test.js` looks. Frames only around fields one writes in, and in forced colours.
- **Pictures that fill the window stand in a deck**, never two of them in the ordinary flow of a page, so no window rests on two halves. `e2e/site.spec.js` turns the wheel, with and without motion, and looks.
- **While something is loaded** the island rises out of the sea (`src/key/rise.js`): on the first page of the game, over the picture of the start screen and between two lands. Only `transform` moves in it, because the page itself is busy.
- **Every width counts,** from the phone to 32 inches (2560 × 1300 inside the browser). In a larger window pictures may fill it, but words in columns keep their width. A deck grows as a whole. From 2100 px on things that stood one below the other stand side by side.
- No brown, no orange, no wood on surfaces; no wavy or split edges. `tests/site.test.js` checks colours and contrasts.
- What is painted carries the label `drawn`. Everything else comes out of the running game or its models.

## Pictures
`node scripts/site/home.mjs [name …]` takes the stills, `npm run site:pictures [name …]` everything in `pictures.js`. After new models run both. The interface (`SCREENS`: lobby and world editor, in both languages) is photographed by `scripts/site/screens.mjs`; the lobby needs the server from the repository game-rooms (`ROOMS_DIR`). Case, leaflet, label, press kit: `node scripts/site/extras.mjs`, after the wallpapers.

## Building
- `VITE_SITE_URL=https://example.org/` whole addresses for search engines and previews, sitemap, robots.txt
- `VITE_ROOMS=…` the page about playing together (without it neither page nor link)
- `LEGAL_NAME`, `LEGAL_ADDRESS` (parts separated by `|`), `LEGAL_EMAIL`, `LEGAL_HOST`: name and address for the legal notice, from `.env.local` or the environment of the build, never in the repository. Without them this page and the one on privacy are left out and nothing links to them; the build says so.

Language: the address decides. Only `/` sends visitors to `/de/`, once, if they chose German before or their browser prefers it; whoever comes from another page of the site stays.

## The special issue: handbook and walkthrough
Two books in the same frame, `site/guide/` and `site/walkthrough/`. A chapter is a page `{ text: { de, en }, body(c) }` like every other one.

| | |
|---|---|
| `guide/chapters.js` | books, chapters, addresses. `ready: 1` makes the page and its links; before that the chapter only stands in the list |
| `guide/words.js` | words of the frame, names of the chapters in the list (no spoilers there) |
| `guide/pages.js` | id of the chapter → its page |
| `guide/parts.js` | the pieces below, `chapter()` around them |
| `guide/kit.js` | the same pieces bound to a page, for the chapters of the handbook: `chapterOf(text, numbers, top)` makes a page out of `guide/text/<chapter>.js`. There `f` are the numbers, `p` the pieces, `p.ch('goods', words, heading)` links into another chapter, `p.b('temple')` to a building |
| `guide/az.js` | the index: buildings, miracles, animals and weapons by themselves, the other words in `guide/text/az.js` |
| `guide/book.css`, `guide/book.js` | looks, print, list, search, tables; only loaded on pages of the issue |

**A new chapter:** line in `chapters.js` with `ready: 1`, name in `words.js`, page in `pages.js`. Texts `title` (up to 65 characters), `description` (120 to 190), `h`, `intro`, then `body: (c) => chapter(c, html, { top, alt, caption })`. `top` is one strong picture, 2:1, of its own for every chapter; `jump: [address, words]` links to what most people come for.

| Piece | For |
|---|---|
| `h2(title, lead)`, `h3(title)` | headings; the address follows from the words, list and search find them |
| `glance(c, [[value, what it is], …])` | "At a glance", once, at the top |
| `steps([[what, why], …])` | numbered steps |
| `map(c, picture, alt, [{ x, y, h, p, side }], caption)` | picture with numbers (percent from the left, from the top) and their legend |
| `tip(c, …)`, `mistake(c, …)`, `aside(title, …)` | boxes; `beside(text, box)` puts one into the margin |
| `sides(c, { h, p, pic, alt }, { … })` | good way and evil way next to each other |
| `table(c, name, head, rows, { sort, find })` | becomes cards on a phone. A cell may be `{ v: 1300, s: '1.300' }`, so that it sorts |
| `photo`, `pair`, `cut`, `strip` | one picture; good and evil side by side; one cut down the middle; a row to compare |
| `spoiler(c, title, …)` | closed until opened, open on paper |
| `facts([[label, value], …])`, `pull(text)` | small numbers under a name; a pulled line |
| `game(c, key)`, `num(c, n)`, `time(ticks)` | words of the game, numbers the way the language writes them, minutes:seconds |

- Everything stands in the column of the text; what has `wide` goes over its margin as well.
- Never type a number of the game. Read it from `src/sim/data/`, see `numbers()` in `guide/buildings.js`.
- Pictures `heft-*` in `pictures.js`: `npm run site:pictures heft-villa`. `build: 'villa'` photographs a building alone on a meadow. `act` stages a scene (hand, creature, battle, people at work …, `site/studio/acts.js`), `effect` a miracle.
- The interface in both languages: `heft-ui-*`, `scripts/site/heft-ui.mjs`. Without a graphics card a large picture takes two to three minutes; `SITE_PORT` lets two runs go side by side, `SITE_RAW` keeps the raw ones.
- Picture for sharing: a line in `guide/cards.json`, then `npm run site:pictures card`.
- Look at a whole page: `node scripts/site/book-look.mjs <folder> dist guide-buildings de,en desk,phone light,dark`.

## The special issue on paper
`node scripts/site/extras.mjs issue [--read] [--de|--en]` sets handbook and walkthrough as a magazine (A4) and writes PDFs to `shots/extras/`: one to read, one with 3 mm beyond the edge for a printer. Only for an edition; nothing of it is checked in before.
`site/extras/issue.js` takes the pages of the website as they are and makes them ready for paper (words of its own: `TEXT`), `site/extras/issue-pages.js` lays them into pages of three columns. Large pictures for print live in `site/extras/paper/` and are never served: the title (`PAPER` in `shots.js`) is checked in, the ten openings are drawn before an edition with `npm run site:pictures 'print-*'` (20 to 40 minutes); without them the pictures of the website stand in.
