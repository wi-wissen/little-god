// A small world to look into: two banks of a river, a lost drum, stones in the ford, a good and an evil ending. It is made with the very
// operations the editor has: nothing in it that a player could not build as well.

import { M } from '../fixed.js';
import { place, sow } from './edit.js';
import { Stroke } from './ground.js';
import { emptyWorld, gridsOf, readWorld, writeWorld } from './world.js';

/** Metres → place in mm */
export const at = (x, z) => ({ x: x * M, z: z * M });
/** What a player does at the editor, one after the other: a round island, form its ground, put things down, sow groves. Used by all our examples. */
export class Builder {
  /** @param {any} o fields of the world */
  constructor(o) {
    this.world = emptyWorld({ shapes: [{ type: 'island', x: 256 * M, z: 256 * M, r: 170 * M, h: 4 * M, fray: 26 * M, beach: 56 * M }, { type: 'hills', h: 6 * M, cell: 64 * M }], ...o });
    this.grids = gridsOf(this.world);
    this.ground = new Stroke(this.grids);
  }
  /** Level the ground for a town (r in metres) */
  site(p, r, y = 5 * M) { for (let i = 0; i < 8; i++) this.ground.level({ ...p, r: r * M, y, amount: 600 }); }
  /** Trodden path along points in metres */
  path(points, r = 1500) { this.ground.paint({ points: points.map(([x, z]) => [x * M, z * M]), r, value: 1 }); }
  put(o) { const p = place(this.world, o); if (p.code) throw new Error(p.code); this.world = p.world; return p.id; }
  /** [kind, species, x, z, radius, how many] in metres */
  groves(list) {
    const terrain = (x, z) => this.grids.heights[Math.round(z / 2000) * 257 + Math.round(x / 2000)];
    for (const [kind, species, x, z, r, n] of list) this.world = sow(this.world, { kind, species, ...at(x, z), r: r * M, n }, terrain);
  }
  /** @returns {{ world: any, grids: any }} */
  finish(story, weather) { this.ground.end(); return readWorld(writeWorld({ ...this.world, story, weather }, this.grids)); }
}

const HOME = at(210, 300), ALDER = at(322, 236), FORD = at(268, 268), REEDS = at(250, 336);

export const EXAMPLE_STORY = `# Two banks of a river. Every quest has a good way (Flaum) and an evil one (Ruß); how it ends depends on which of them you took.

intro(
    line("mira", "Drüben in Erlenhof haben sie früher getrommelt. Seit dem Hochwasser ist es still.", "Over in Alderstead they used to drum. Since the flood it has been quiet."),
    line("flaum", "Vielleicht fehlt ihnen nur jemand, der etwas aufhebt. Ich hebe gern auf, ich falle nur dabei um.", "Maybe they only need somebody to pick something up. I love picking up, I just fall over."),
    line("russ", "Oder jemand, der ihnen sagt, für wen sie trommeln.", "Or somebody to tell them whom they are drumming for."))

quest("q1", when=after("15s"),
      title=text("Die Trommel im Schilf", "The drum in the reeds"),
      ask=line("bero", "Unsere Trommel ist davongeschwommen. Ohne sie weiß niemand, wann das Fest beginnt.", "Our drum has floated away. Without it nobody knows when the feast begins."),
      good=way(near("relic:drum", "dance_square", 9) == 1, give_tribute(5000), add_alignment(20), add_favour("alder", 40), at="relic:drum",
               advice=line("flaum", "Trag sie auf den Dorfplatz, dann tanzt auch der, der sie verloren hat.", "Carry it to the village square, then even the one who lost it will dance."),
               line=line("bero", "Hört ihr das? Bumm! Das Fest beginnt, und zwar jetzt.", "Do you hear that? Boom! The feast begins, and it begins now.")),
      evil=way(near("relic:drum", "altar", 10) == 1, give_tribute(5000), add_alignment(-20), add_fear("alder", 40), at="relic:drum",
               advice=line("russ", "Stell sie vor deinen Altar. Wer feiern will, muss dann zu dir kommen.", "Put it before your altar. Whoever wants to feast must come to you."),
               line=line("bero", "Wir hören sie bis hierher. Es klingt nicht nach Fest.", "We can hear it all the way over here. It does not sound like a feast.")))

quest("q2", when=done("q1"),
      title=text("Steine in der Furt", "Stones in the ford"),
      ask=line("bero", "In der Furt liegen Steine. Hinüber geht es nur noch auf Zehenspitzen.", "There are stones in the ford. You can only cross it on tiptoe."),
      good=way(near("rock", "drum_ford", 9) == 0, give_tribute(5000), add_alignment(20), add_favour("alder", 40), at="drum_ford",
               advice=line("flaum", "Räum sie weg, dann besuchen sie uns. Ich backe Kuchen, oder ich denke wenigstens daran.", "Clear them away, then they will visit us. I shall bake a cake, or at least think of one."),
               line=line("mira", "Sie kommen herüber! Einer trägt sogar die Suppe.", "They are coming over! One of them is even carrying the soup.")),
      evil=way(near("rock", "drum_ford", 9) >= 5, give_tribute(5000), add_alignment(-20), add_fear("alder", 40), at="drum_ford",
               advice=line("russ", "Leg noch ein paar dazu. Wer hinüber will, soll fragen.", "Add a few more. Whoever wants to cross shall ask."),
               line=line("mira", "Jetzt kommt niemand mehr herüber, ohne dich zu bitten.", "Now nobody gets across without asking you.")))

objective("goal", all_of(done("q1"), done("q2")), win(), title=text("Entscheide, wie die Ufer zusammenfinden", "Decide how the two banks come together"), at="drum_ford")

event("oaks", count("grabbed", kind="tree") >= 3, line=line("oda", "Lass ein paar Bäume stehen. An einem hängt meine Wäsche.", "Leave a few trees standing. My washing hangs on one of them."))

outro(
    good=[line("bero", "Heute trommeln beide Ufer. Es ist laut und falsch und sehr schön.", "Today both banks are drumming. It is loud and wrong and very beautiful."),
          line("flaum", "Ich habe mitgetanzt! Also, der Wind und ich.", "I danced along! Well, the wind and I.")],
    evil=[line("bero", "Wir kommen, wenn du trommelst. Wir haben ja gesehen, was du mit Steinen machst.", "We come when you drum. We have seen what you do with stones."),
          line("russ", "Zwei Ufer, ein Takt. So klingt Ordnung.", "Two banks, one beat. That is the sound of order.")],
    middle=[line("mira", "Mal hilfst du, mal nicht. Sie winken trotzdem, aber vorsichtig.", "Sometimes you help, sometimes you do not. They still wave, but carefully.")])
`;

/** @param {{ name?: string, about?: string }} [o] in the language of the player @returns {{ world: any, grids: any }} */
export function exampleWorld({ name = '', about = '' } = {}) {
  const b = new Builder({ name, about, seed: 7 }), { ground } = b;
  b.site(HOME, 46); b.site(ALDER, 34);
  // The river is wide in the north and south; at the ford there is only wet sand
  ground.river({ points: [[232 * M, 70 * M], [256 * M, 150 * M], [262 * M, 226 * M]], r: 6 * M });
  ground.river({ points: [[274 * M, 312 * M], [286 * M, 372 * M], [276 * M, 450 * M]], r: 6 * M });
  for (let i = 0; i < 6; i++) ground.level({ ...FORD, r: 26 * M, y: 1200, amount: 500 });
  ground.raise({ ...at(330, 140), r: 40 * M, amount: 16 * M }); ground.raise({ ...at(352, 156), r: 26 * M, amount: 8 * M });
  b.path([[228, 296], [250, 280], [268, 268], [290, 252], [306, 242]]);

  b.put({ kind: 'town', god: 0, ...HOME, folk: [{ name: 'mira', age: 13, sex: 1, x: -4 * M, z: 13 * M }, { name: 'oda', age: 72, sex: 1, x: 5 * M, z: 13 * M }] });
  b.put({ kind: 'town', god: -1, ...ALDER, name: 'alder', size: 'medium', folk: [{ name: 'bero', age: 34, sex: 0, x: 2 * M, z: 13 * M }] });
  b.put({ kind: 'place', ...FORD, name: 'drum_ford' }); b.put({ kind: 'place', ...at(322, 252), name: 'dance_square' });
  b.put({ kind: 'relic', relic: 'drum', ...REEDS });
  for (const [x, z] of [[266, 266], [271, 270]]) b.put({ kind: 'rock', size: 900, ...at(x, z) });
  b.groves([['tree', 'oak', 150, 270, 24, 26], ['tree', 'oak', 200, 372, 22, 22], ['tree', 'pine', 344, 130, 30, 24], ['tree', 'olive', 372, 276, 20, 14], ['rock', '', 172, 210, 18, 9]]);
  b.put({ kind: 'herd', species: 'sheep', ...at(166, 330), n: 6 }); b.put({ kind: 'prop', type: 'boat', ...at(286, 372), rot: 500 });
  return b.finish(EXAMPLE_STORY, [{ kind: 'clear', strength: 200, seconds: 300 }, { kind: 'cloudy', strength: 550, seconds: 180 }]);
}
