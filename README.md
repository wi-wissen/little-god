# Little God

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo.svg">
  <img src="public/brand/logo-light.svg" alt="Little God" width="420">
</picture>

A god game in the browser, inspired by *Black & White 2*: you are a hand in the sky, lead a people, raise a creature
and win over other peoples with a beautiful city, with miracles or with an army. Desktop and phone, alone or with up to
four people, English and German. Code, graphics, names, texts and story are our own; the repository contains no files or excerpts of the original.

Little God is a game of its own. It has nothing to do with *Black & White 2* or the owners of its rights and is neither supported nor approved by them.

**What is in it:** a story of eight lands, each to be won as a good or as an evil god; five playable peoples in free play and custom worlds, with up to four gods in a game; five creatures that learn from your hand;
a world editor with scripts of its own; a handbook and a complete walkthrough on the website.

```bash
npm install      # Node 22 or newer
npm run dev      # website at http://localhost:5173, game at /play/ (English) and /spielen/ (German)
npm run site:pictures  # all pictures of the website anew, see site/README.md
npm run check    # unit tests, build and browser tests
```

Playing together and saving online need a server: build with `VITE_ROOMS=wss://rooms.example.com/ws` (see [.env.example](.env.example)).
Without it the game is complete for one player and saves in the browser; for trying out, `?rooms=ws://127.0.0.1:8787/ws` leads to a server on the own machine.

How to take part: [CONTRIBUTING.md](CONTRIBUTING.md). The documents are in German; those on the campaign give the whole story away:

| Document | Content |
|---|---|
| [docs/SPIELREGELN.md](docs/SPIELREGELN.md) | Rules and starting values |
| [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md) | Structure, how the simulation works, data model |
| [docs/KAMBARA.md](docs/KAMBARA.md) | Kambari and Nara, notes for a future story |
| [docs/STIL.md](docs/STIL.md) | Art style, colours, procedural models, performance |
| [docs/KAMPAGNE.md](docs/KAMPAGNE.md) | Story, peoples, lands |
| [docs/SKRIPTE.md](docs/SKRIPTE.md), [docs/WELTEN.md](docs/WELTEN.md) | Scripts for lands and worlds, file format of worlds |
| [docs/vorgehen/](docs/vorgehen/) | How the game was made: one person and several AI agents in one repository |

## Made with AI

The idea and the decisions are human. Most of the code, the texts and the drawings behind the models were made with AI, checked by tests and by eye.
[docs/vorgehen/](docs/vorgehen/) tells how, including what did not work at first.
