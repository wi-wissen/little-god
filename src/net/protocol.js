// Playing together: the numbers of this game. See README.md for how a game runs. The server is a repository of its own and knows
// nothing about gods or towns; it gets these numbers with the first message and holds them against its own limits.

/** Name of the game at the server; players of different versions never meet. Raise `v` whenever a message or a rule of the simulation changes. */
export const GAME = { id: 'little-god', v: 3 };

/** What the server is asked for when a room is opened. */
export const RULES = {
  seats: 4, // computer gods included, at least 2 play
  tickMs: 100, // length of a turn at normal speed
  delay: 3, // turns between giving a command and its effect at the start
  hashEvery: 50, // every so many turns everybody tells the hash of the world
  awayMs: 30_000, // so long the others wait for somebody who is gone; then a computer god takes over
  pauses: 3, // per player and game
  speeds: [1, 2, 4],
};
/** The delay follows the line: limits in turns, and how much time in hand (ms) is wanted. */
export const DELAY = { least: 2, most: 12, spare: 40 };
/** Greetings with the hand instead of a chat: no text of a player is ever shown. */
export const GREETINGS = ['wave', 'thanks', 'help', 'attack', 'peace', 'bow'];
/** Pictures of the foreign hands per second. */
export const HANDS_PER_S = 10;
/** Own commands per turn; more wait for the next turn. */
export const COMMANDS = 24;
/** A world of somebody's own on its way through the room, as casts: bytes of the whole and of a piece (in base64 it has to fit into a message
 *  of 4 kB); pieces asked for at once (a slow line loses casts from 16 kB on); ms until they are asked for again, and how often before
 *  somebody else is asked; what a giver sends per second and at once, and ms before the same piece goes out again. */
export const CARGO = { most: 1e6, piece: 2850, window: 3, patience: 2000, misses: 3, perSecond: 40, burst: 12, again: 400 };
