# Playing together

Everybody computes the same world; only commands travel. **The server is a repository of its own, made for any game with lockstep.** It knows rooms, seats,
turns, pauses and who is there. Everything of the game (`data`, `setup`, commands, saved state) is sealed luggage for it: it checks size and form, never the meaning.
What a player of a foreign or changed program may send is therefore judged here, by every player alike.

## Turns
- One turn = one tick of the simulation. Turn `n` is the step that brings the world from tick `n − 1` to `n`.
- Every player sends exactly one `turn` message per turn, mostly empty, about `delay` turns ahead. Numbers begin with 1 and have no gaps or doubles
  (a fault: `err message`, closed); right after `start` everybody sends 1 … `rules.delay`. When the delay grows several go at once, when it shrinks one is
  left out for a moment. The server waits until it has the turn of every present player and sends all of them as one bundle. Nobody runs turn `n` before its bundle is there.
- In a bundle everything is ordered by seat, then as it was given. The server puts in the seat of the sender, so nobody can command for another god;
  a `god` inside a command is overwritten here. `null` in place of a command is news of the server itself: `gone` or `back`.
- They are appended to `sim.queue` right before `sim.step()`; computer gods run in every world alike and are not sent.
- The own hand, camera, outlines and previews answer at once; only the effect waits. The delay follows the own line, measured with `ping`
  (the bundles tell only how late the *last* player is): longer at once, shorter slowly. If every player covers his own way there and back, nobody waits.

## Messages (JSON text frames, `t` = type; plus binary frames for a state)
| from player | meaning |
|---|---|
| `hello { game, v, rules, pow? }` | open a room; `rules` from `protocol.js`; `pow`: solution of the challenge, if the server wants one |
| `hello { game, v, room, token?, at? }` | join; with `token`: come back; `at`: the page still has the world after this turn |
| `mine { data }` | own seat in the lobby: people, creature, colour, team |
| `setup { data, bots }` | host only (lowest present seat): land, computer gods; `bots` = their number, they have no seat at the server (with an own world: the places no person can take, so that nobody too many gets in). Takes away the `ready` of the others |
| `ready { on }` | the game starts when all people are ready (2 or more gods, computer gods count) |
| `turn { n, c: [cmd…], h?: [n, hash] }` | commands for turn `n` |
| `pause { on }`, `speed { x }` | speed counts once all people have asked for the same |
| `cast { d }` | to all others at once, never in the simulation, may be dropped: foreign hands `{ x, y, z, p }`, greetings `{ g }`, a new room for the same people `{ r }`, a world on its way `{ w, s, a }`, `{ w, i, d }`. Also in the lobby |
| `ping { k }` | answered at once with `pong { k }`, in every phase, about twice a second |
| `state { n, size }` + binary | answer to `want` |
| `loaded { n, hash }` | the state is loaded; also from the one who sent it |
| `bye {}` | leaving on purpose: in the lobby the seat is free at once, in a game nobody waits (`gone`); the token stays valid |

| from server | meaning |
|---|---|
| `welcome { room, seat, token, rules, left?, speed? }`, `lobby { host, seats: [{ seat, here, ready, data }], setup, bots }` | `token` is told to nobody else; `rules` within the limits of the server, these count; `left` (own pauses that remain) and `speed` of the game for whoever returns to a running one |
| `start { seed, seats: [{ seat, data }], setup, bots, back? }` | people only, rising, gaps possible; everybody makes the options of the land from it (`options.js`) in the same way. `back: 1` for somebody who returns |
| `turn { n, c: [[seat, cmd]… or [seat, null, 'gone'\|'back']] }` | the bundle |
| `hold { why: 'pause'\|'away'\|'state', seat, ms?, left?, free? }` | no bundles until `go`; `ms` left (clocks differ), `left` pauses of that seat, `free` ms until everybody may end the pause. With `state` the seat is the one that hands the world over; `session.state.hold.seat` is the one that gets it. A new hold replaces the running one |
| `go { n, speed }` | nothing holds any more, `n` = last bundle sent; also without a hold when the speed changes |
| `want { n }`, `state { n, size }` + binary | save after turn `n` / load this |
| `cast { seat, d }`, `speed { seat, x }`, `left { seat }`, `pong { k }` | foreign hand or greeting, a vote, somebody is replaced |
| `err { code }` | version, room, full, started, message, busy, seat, state, pow. The connection stays only for `seat` (host only), `full` (computer gods) and `busy` (no pauses left) during a game or in the lobby |

## When something goes wrong
- **Different hashes:** the server stops and asks for the state after the last bundle it has sent: with three or more players the lowest seat of the largest
  group with the same hash (one broken or lying world never wins), otherwise the lowest present one. Everybody else loads it, all send `loaded`,
  the game goes on. Whoever does not deliver in time counts as gone and the next one is asked; the same for a `loaded` that is missing or
  has another hash than the sender's. The players keep a note of tick and the first part that differs (`hashParts` in `state.js`).
- **Turn numbers after a state:** whoever was there goes on counting; turns he has already sent stay valid. Whoever came back begins with `n + 1`. Bundles that
  were sent before a hold are still run during it.
- **The line broke for a moment** (also for all at once): `hello { token, at }`, then `welcome`, `start { back }`, the missed bundles, `go { n }`. No state is
  needed; own turns begin anew with `n + 1`, commands that are in no bundle are given again. If too much was missed, the way is the next one.
- **Somebody is gone** (closed, or connected but no turn for 3 s): `hold away` for `awayMs`, then `[seat, null, 'gone']` in the next bundle: every world gives the
  god to a computer mind (command `seat { on: 'computer' }`), and the server closes a socket that is still open. Whoever returns with the token gets `welcome`,
  `start { back }`, the state, then `[seat, null, 'back']` follows (`seat { on: 'human' }`). A command `seat` from a player is thrown away.
  All waits for one seat last at most 3 × `awayMs` per game, after that it is replaced after the 3 s.
- **A hidden tab** may sleep. While the others still wait it runs the waiting bundles quickly (`runSteps`, 45 ms per frame); after that it returns over the state,
  as soon as the page is visible again (`link.js`), so that it does not come and go while asleep.
- **A pause** ends by whoever paused, by anybody after 60 s, when he is gone, or after 5 minutes.

## Judging what comes in (`trust.js`, `state.js`)
Every bundle may come from a hostile program. Commands: flat, known type, whole numbers, short words, never `seat`, at most `COMMANDS` per seat and turn; what does
not fit is dropped, in every world alike. Casts: hands inside the land, known greetings, codes of rooms (never shown as text, only a button "once more"). States: bounded when unpacked, same land, options and
tick, only plain values, no free names, and they must run for a moment before they are taken; otherwise the session leaves with `err state`.

## Gods
The seat at the server is not the id of the god: people in the order of their seats become gods 0, 1 …, computer gods follow (`castOf` in `options.js`).

## A world of somebody's own (`world.js`, docs/WELTEN.md)
- The host puts a few numbers into the setup: `world: { format, checksum, size, seats: [[person?, people, mind, skill]…], story, free }`. The rest of the setup waits
  until the world is taken away. Never its name: words are shown only out of the world itself, as plain text.
- Whoever has no world with this checksum asks: `cast { w: key, s: seat, a: [up to 3 numbers of pieces] }` (key: first 16 signs of the checksum). The one with that
  seat answers `cast { w, i, d }` with 2850 bytes each in base64; everybody in the room may use them. The limits (`CARGO`) keep both sides within 100 messages
  per second and below the 16 kB from which the server drops casts; what is lost is asked for again after 2 s, and after three times somebody else is asked.
  1 MB is the most; the picture stays at home.
- Only `unpackWorld` reads it. Then checksum **and** what the host has said about it must be right, the script must run, and two people must have a place.
  Before that nobody can be ready. Damaged pieces of one person: everything anew from the next one, if there is one.
- The page keeps one world (`keep`, name `world`), so a reload has it at once; without it the world comes over the same way while the others hold.
  A page that is in the game without the world fetches it and comes in anew.
- People take the places of the world in the order of their seats, everything else plays the computer. All on one side is allowed when the story has a goal of its own (`free: 0`).
- States of such a world may contain the words of its land besides the usual ones. Variables of its functions may be sentences, but only such as can be put together
  from the texts of this script, its names, numbers and the words of the game (`speechOf`): a player cannot make its people say something else. A script that cuts texts into letters
  (slices, `join` of single ones) and keeps them can therefore not be handed over; whoever comes back is told that the world could not be restored.

## Seats in the simulation
`options.seats` of the land `skirmish`: 2 to 4 of `{ kind: 'human'|'computer', people, species, colour: 0 … 5, team: 0 … 3, mind, skill }`, index = seat = god.
`seatsOf(options)` (`lands/skirmish.js`) cleans them alike everywhere: colours stay unique, all in one team counts as everybody alone. `mind` and `skill` of a
person are those of the stand-in. Colours of the seats: `BANNERS` in `banners.js`, the only source. `new Engine(canvas, { …, god: seat })`, `engine.load(sim, extra, seat)`;
`resultOf(sim, god)` is the result of any god. Commands may hold anything flat, `sim.check` never throws (`tests/sim/commandFuzz.test.js`); a command that is no
object is refused.

## Files
`protocol.js` numbers of this game · `options.js` lobby → options of the land `skirmish` (cleans every value, deterministic) · `lockstep.js` turns of one player, without any
network · `trust.js` cleaning of commands and casts · `state.js` packing, checking and comparing worlds · `banners.js` colours of the gods · `session.js` a game over a link (lobby, holds, state, hashes) · `link.js` WebSocket with reconnecting. `address.js` where the server is: `serverOf()` →
`{ ws, http }` or null, from `VITE_ROOMS`; `?rooms=` counts only for a server on the own machine or on the dev server. Null: nothing of all this is offered, loaded or requested. Tests here use a small stand-in for the server (`tests/net/relay.js`).

A **link** is `{ send(object | Uint8Array), close(), again(), onmessage, onclose, onopen }`. Tests use links with delay and without a network.

## Saved games on the server
`account.js` an account that is nothing but a passkey, and the games in it (REST, same server; token only in memory) · `proof.js`, `proofSolve.js`, `proof.worker.js` the proof of
work (ALTCHA 2), `proofOf(http)` gives the `pow` for a room as well. Loaded only when the player opens the window for it (`ui/menu/CloudSaves.vue`), so nothing of it is fetched without a server.
The server gets `{ version, head, data }` and may hold it against `schema/save-<SAVE_VERSION>.schema.json`; whoever raises `SAVE_VERSION` writes a new file and gives it to the server.
What comes back is checked like a file from a stranger (`game/saveFile.js`). Stand-in for tests: `tests/net/saveServer.js`; against a real one: `ROOMS_URL=ws://127.0.0.1:8787/ws npx playwright test saves`.

## What the game sees
```js
engine.net            // null when playing alone, else the Session
new Session({ link, now?, every?, keep?: { get(room), set(room, token) }, proof?: () => Promise<string> })
session.open() / session.join(room)
session.mine(data), .setup(data), .prepared(on)   // lobby
session.onworld = (sim, why) => …   // 'start' | 'state': this is the world from now on, also session.sim
session.onchange = (state) => …     // something in session.state is new
session.ongreet = (god, key) => …
session.command(cmd)  // instead of sim.command
session.ready()       // may the next tick run now?
session.pace          // factor for the game time of a frame (times state.speed); no bundle there: keep one tick of time, drop the rest
session.behind        // bundles waiting
session.begin(sim)    // right before sim.step(): appends the bundle to sim.queue
session.ended(sim)    // right after it: hash, next own turn, saving when asked
session.waits(cmd)    // is an own command still on its way?
session.unsent(cmd)   // does it still lie here, so that it may be changed (place of the hand, time of day)?
session.hand(x, y, z, p), session.hands     // own hand out (at most HANDS_PER_S), Map god → { x, y, z, p, at }
session.oninvite = (god, room) => … // the others want to play again: join that room
session.greet(key), .invite(room), .pause(on), .speed(x), .leave()
session.notes         // [{ tick, part, mine, theirs }] where worlds differed
session.state         // plain object for the UI: { phase, room, seat, god, host, seats, setup, bots, hold, delay, ping, speed, votes, pauses, error, working }
```
`working`: the browser solves the proof before a room is opened; that may take longer than the server waits for a `hello` (10 s), then the line is dialled anew.
`phase`: `joining`, `lobby`, `game`, `over`. The engine waits for nothing but `session.ready()`; `begin`, `step`, `ended` belong together;
`ended` may bring a new world (`onworld`), so a loop over several steps asks for `session.sim` anew each time.

The engine side: `new Engine(canvas, { sim, net, god })` is all it needs, a new world in the middle it takes over by itself (`Engine.load(sim)` does the same).
`engine.pause(on)`, `engine.speed = x` and `engine.greet(key)` are wishes to the session; `hud.paused`, menus and scenes never stop a shared world. `hud.net` is null or
`{ phase, error, hold, votes, speed, ping, delay, seats, pauses, god }`. A world that throws again and again: `session.recover()` drops it and comes
back for that of the others, once; the second time, or when nobody has one that runs, the session ends with `state`. What the own hand shows before its command has run: `src/game/handAhead.js`.
