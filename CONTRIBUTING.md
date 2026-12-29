# Contributing

Thank you for looking under the hood. The code, its comments and commit messages are in English, the documents in `docs/` in German; a README next to the code may be either. Issues are welcome in both.

## Run it
Node 22 or newer.

```bash
npm install
npx playwright install chromium   # once, for the browser tests
npm run dev                       # http://localhost:5173, the game itself at /play/ and /spielen/
npm run check                     # unit tests, build and browser tests
```

How much to run (times without a graphics card, on four cores):

- **While working:** the tests of what you touched, `npx vitest run tests/sim/army.test.js` or `npx playwright test stage1 --trace off`.
- **Before merging into `main`:** `npm run check -- --no-e2e`, all unit tests and the build, about 25 minutes.
- **Before a larger change goes to `main`:** `npm run check`, with all browser tests about an hour more. `main` is published at once.

Tests that need the multiplayer server are skipped when it is not there (`ROOMS_DIR` names its folder).

## What it is made of
Plain JavaScript with JSDoc, no TypeScript. Vite, Vue 3 (Options API), Three.js, Vitest, Playwright. [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md) shows where things are, [site/README.md](site/README.md) explains the website.

## Rules
These are binding. All other documents describe how things are; where they differ from the code, the code is right and the document gets corrected.

- **Nothing from the original.** No files, texts, names, characters, maps, sounds or decompiled code of *Black & White*.
- **The simulation is deterministic.** `src/sim` and `src/ai` keep whole numbers, a fixed tick and a random generator of their own: no `Math.random`, no `Date`, no DOM, no Three.js. Commands are the only input, everything that is drawn only reads. Multiplayer, saved games and tests depend on it.
- **Saved games stay readable.** New fields are optional; what old games cannot do without gets a new version and a migration.
- **Numbers of the game live in `src/sim/data/`.** If one stands in [docs/SPIELREGELN.md](docs/SPIELREGELN.md) too, change it there in the same pull request.
- **Everything a player reads exists in German and English.** The name of the game stands in `src/brand.js` only.
- **Phones count.** Everything works by touch and without hovering, targets are at least 44 px.
- **New logic comes with tests.** If behaviour changes on purpose, its test changes with it. A test is never skipped or loosened just to get green.

## How to help
Bug reports, ideas and questions are welcome as issues. Please send no pull requests for now.

A good bug report says what you did, what you expected and what happened, with browser and device; a picture helps.
