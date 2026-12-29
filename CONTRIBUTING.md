# Contributing

Thank you for looking under the hood. The code, its comments and commit messages are in English, the documents in `docs/` in German. Issues are welcome in both.

## Run it
Node 22 or newer.

```bash
npm install
npx playwright install chromium   # once, for the browser tests
npm run dev                       # http://localhost:5173, the game itself at /play/ and /spielen/
npm run check                     # unit tests, build and browser tests
```

`npm run check -- --no-e2e` leaves the browser tests out, `npm run check -- stage1` runs only those whose file name matches. Without a graphics card the browser tests take about an hour.
Tests that need the multiplayer server are skipped when it is not there (`ROOMS_DIR` names its folder).

## What it is made of
Plain JavaScript with JSDoc, no TypeScript. Vite, Vue 3 (Options API), Three.js, Vitest, Playwright. [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md) shows where things are, [site/README.md](site/README.md) explains the website.

## Rules that hold everywhere
- **Nothing from the original.** No files, texts, names, characters, maps, sounds or decompiled code of *Black & White*.
- **The simulation is deterministic.** `src/sim` and `src/ai` know whole numbers, a fixed tick of 100 ms and a random generator of their own: no `Math.random`, no `Date`, no DOM, no Three.js. Commands are the only input. Everything that is drawn only reads.
- **Numbers live in `src/sim/data/`.** Whoever changes one also changes the table in [docs/SPIELREGELN.md](docs/SPIELREGELN.md), in the same commit. The handbook takes its numbers from there by itself; words like "twice as fast" have to be checked by hand.
- **Everything a player reads exists in German and English** (`src/i18n`, `site/`). The name of the game stands in `src/brand.js` only.
- **Phones count.** Touch works everywhere, nothing depends on hovering, targets are at least 44 px.
- **New logic comes with tests.** A red test is understood and fixed, never skipped or loosened.

## How to help
Bug reports, ideas and questions are welcome as issues. Please send no pull requests for now.

A good bug report says what you did, what you expected and what happened, with browser and device; a picture helps.
