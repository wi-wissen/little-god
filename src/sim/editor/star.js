// The third example, for two to four people at one table: four towns, one star. It shows what everybody has for himself (quests, talks, an
// ending) and what happens once for all of them (the star). Alone it works as well; computers lead the other towns.

import { M } from '../fixed.js';
import { Builder, at } from './example.js';

/** Four towns, all as far away from the middle; Crumb lies between two of them */
const TOWNS = [{ god: 0, ...at(256, 140) }, { god: 1, name: 'east', called: 'vella', people: 'seidin', mind: 'splendid', ...at(372, 256) }, { god: 2, name: 'south', called: 'otto', people: 'fjell', mind: 'splendid', ...at(256, 372) }, { god: 3, name: 'west', called: 'bruna', people: 'ash', mind: 'cunning', ...at(140, 256) }];
const MIDDLE = at(256, 256), CRUMB = at(296, 216);

export const STAR_STORY = `# A star falls, and there is only one of it. For one to four people.
# The rule: what is about you, everybody has for himself. What changes the world happens once.

intro(
    line("bero", "Willkommen in Krümel. Heute Abend fällt ein Stern, es steht im Kalender, zwischen Waschtag und Markt.", "Welcome to Crumb. This evening a star will fall, it is in the calendar, between washing day and market."),
    line("flaum", "Einer für alle! Dann muss man ihn nur noch teilen.", "One for all! Then it only has to be shared."),
    line("russ", "Einer. Ihr habt sie gehört.", "One. You heard her."))

# --- For everybody: "home" and "altar" are your own, your neighbour can solve the same quest in the other way ---
quest("q1", when=after("15s"),
      title=text("Damit der Stern euch findet", "So that the star will find you"),
      ask=line("bero", "Der Stern muss wissen, wohin er fallen soll. Ihr könnt ihm leuchten, oder ihr ruft ihn.", "The star has to know where to fall. You can light the way, or you can call it."),
      good=way(gained(stock("home", "wood")) >= 300, give_tribute(5000), add_alignment(20), at="home",
               advice=line("flaum", "Leg 300 Holz für ein großes Feuer zurück. Trag einfach Bäume ins Lager, die Eichhörnchen wissen Bescheid.", "Put 300 wood aside for a big fire. Just carry trees to the store, the squirrels have been told."),
               line=line("bero", "Euer Feuer sieht man bis Krümel. Wir haben Würstchen hineingehalten.", "Your fire can be seen from Crumb. We have been holding sausages into it.")),
      evil=way(disciples("home", job="worshipper") >= 4, give_tribute(5000), add_alignment(-20), at="altar",
               advice=line("russ", "Vier Leute an den Altar. Sie sollen um den Stern bitten, und zwar mit Adresse.", "Four people to the altar. Let them ask for the star, and give the address."),
               line=line("bero", "Sie beten so laut, dass der Stern jetzt vermutlich rot ist.", "They are praying so loudly that the star is probably blushing by now.")))

# --- Once for the whole world: spawn() and set_weather() make this event shared. All hear the line, all look there ---
event("starfall", spawn("relic:pot", "star_place"), set_weather("clear", strength=10, time="3m"), look_at("star_place"), when=after("5m"),
      line=line("bero", "Da ist er! Er ist rund, er hat zwei Henkel. Es ist ein Topf.", "There it is! It is round, it has two handles. It is a pot."))

quest("q2", when=all_of(done("starfall"), since("starfall") >= 10),
      title=text("Steinsuppe", "Stone soup"),
      ask=line("oda", "Ein Topf vom Himmel, und keiner hat etwas dabei. Dann gibt es Steinsuppe, jeder bringt einen Stein.", "A pot from the sky, and nobody has brought anything. Stone soup it is, then: everybody brings a stone."),
      # count() only counts your own deeds: your stone has to come down in the hollow where the pot lies
      good=way(count("impact", kind="rock", at="star_place", r=20) >= 1, give_tribute(5000), add_alignment(20), at="star_place",
               advice=line("flaum", "Lass den Topf stehen und einen Felsen daneben fallen. Oder hinein, ich gucke weg.", "Leave the pot where it is and drop a rock beside it. Or into it, I am not looking."),
               line=line("oda", "Ein guter Stein. Kräftig im Abgang.", "A good stone. Robust, with a long finish.")),
      evil=way(near("relic:pot", "altar", 12) == 1, say("oda", "Der Topf ist weg! Er steht jetzt vor einem Altar, und zwar nicht vor unserem.", "The pot is gone! It is standing before an altar now, and it is not ours.", god="*"), give_tribute(5000), add_alignment(-20), at="relic:pot",
               advice=line("russ", "Stell den Topf vor deinen Altar, ehe es jemand anderes tut. Teilen kann man später, theoretisch.", "Put the pot before your altar before somebody else does. You can share later, in theory.")))

# --- Two endings. This one is for everybody: god="*" ---
objective("goal", all_of(near("relic:pot", "star_place", 20) == 1, near("rock", "star_place", 20) >= 4), win(god="*"), when=done("starfall"),
          title=text("Suppe für alle: der Topf bleibt, vier Steine dazu", "Soup for all: the pot stays, four stones beside it"), at="star_place")
# --- … and this one for whoever keeps the pot for a minute, and for his allies. The others may fetch it back until then ---
objective("hold", lasting(near("relic:pot", "altar", 12) == 1, "60s"), add_alignment(-15), win(), when=done("starfall"),
          title=text("Oder: der Topf bleibt eine Minute an deinem Altar", "Or: the pot stays at your altar for a minute"), at="altar")

outro(
    good=[line("oda", "Sie schmeckt nach Stein. Aber alle haben Nachschlag genommen.", "It tastes of stone. But everybody had a second helping."),
          line("flaum", "Ich habe mir etwas gewünscht! Es war Suppe.", "I made a wish! It was soup.")],
    evil=[line("bero", "Wir verneigen uns vor dem Topf. Man gewöhnt sich an alles.", "We bow to the pot. One gets used to anything."),
          line("russ", "Ein Stern gehört an die Spitze. Dass er Henkel hat, macht es praktischer.", "A star belongs at the top. That it has handles only makes it more practical.")],
    middle=[line("oda", "Ihr habt gebracht und ihr habt genommen. In der Suppe gleicht sich das aus.", "You have given and you have taken. In the soup it evens out.")])


# Once for the world, without each=True: the sky before the star. Everybody hears what is said here.
@on("start")
def evening():
    wait("210s")
    set_weather("cloudy", strength=90, time="85s")
    wait("45s")
    say("bero", "Wolken. Der Kalender hat nichts von Wolken gesagt.", "Clouds. The calendar said nothing about clouds.")


# For each person, with each=True: a talk about him, with an answer of his own.
@on("start", each=True)
def crumb_is_worried():
    wait("90s")
    say("oda", "Wir liegen genau in der Mitte. Wenn der Stern danebenfällt, fällt er auf uns.", "We are right in the middle. If the star misses, it will hit us.")
    answer = choice(
        good=(lambda: near("creature", "crumb", 26) == 1, line("flaum", "Schick deine Kreatur nach Krümel. Wer unter ihr sitzt, bleibt trocken und sternfrei.", "Send your creature to Crumb. Whoever sits under it stays dry and starless.")),
        evil=(lambda: fear("crumb") >= 2, line("russ", "Lass neben ihrem Dorfplatz einen Felsen fallen. Dann wissen sie, wie sich das anfühlt.", "Drop a rock beside their village square. Then they will know what it feels like.")),
        timeout="3m")
    if answer == "good":
        add_favour("crumb", 20)
        add_alignment(10)
        say("oda", "Sie hat sich auf die Bank gesetzt. Die Bank war alt.", "It sat down on the bench. The bench was old.")
    elif answer == "evil":
        add_fear("crumb", 20)
        add_alignment(-10)
        say("oda", "Danke, jetzt haben wir keine Angst mehr vor dem Stern. Nur noch vor euch.", "Thank you, now we are no longer afraid of the star. Only of you.")
    else:
        say("oda", "Gut, wir haben Töpfe aufgesetzt. Vom Himmel wird ja kaum noch einer kommen.", "Fine, we have put pots on our heads. The sky will hardly send another one.")
`;

/** @param {{ name?: string, about?: string }} [o] in the language of the player @returns {{ world: any, grids: any }} */
export function starWorld({ name = '', about = '' } = {}) {
  const b = new Builder({ name, about, seed: 33, shapes: [{ type: 'island', x: 256 * M, z: 256 * M, r: 186 * M, h: 4 * M, fray: 18 * M, beach: 50 * M }, { type: 'hills', h: 5 * M, cell: 64 * M }] });
  for (const t of TOWNS) b.site(t, 46);
  b.site(CRUMB, 32);
  // A hollow for the star: rocks that are thrown too far roll back to the pot
  b.site(MIDDLE, 34, 8 * M); b.ground.raise({ ...MIDDLE, r: 26 * M, amount: -6500 });
  // Low hills in the corners, so that the four coasts look at each other over the middle
  for (const [x, z] of [[170, 170], [342, 342], [170, 342], [352, 160]]) b.ground.raise({ ...at(x, z), r: 30 * M, amount: 9 * M });
  for (const p of [[[256, 160], [256, 246]], [[352, 256], [266, 256]], [[256, 352], [256, 266]], [[160, 256], [246, 256]], [[262, 250], [284, 228]]]) b.path(p);

  // seat: 1 – a place for another person; while nobody sits there, a computer plays it
  for (const { god, ...t } of TOWNS) b.put({ kind: 'town', god, ...t, ...(god ? { skill: 0, seat: 1 } : {}) });
  b.put({ kind: 'town', god: -1, ...CRUMB, name: 'crumb', size: 'small', threshold: 20000, folk: [{ name: 'bero', age: 34, sex: 0, x: -4 * M, z: 13 * M }, { name: 'oda', age: 72, sex: 1, x: 4 * M, z: 13 * M }] });
  b.put({ kind: 'place', ...MIDDLE, name: 'star_place' });
  // The same groves and rocks for everybody, a quarter turn further each time
  const list = [];
  for (const [kind, species, x, z, r, n] of [['tree', 'oak', -52, -14, 18, 16], ['tree', 'pine', 50, -20, 18, 16], ['rock', '', -34, 38, 11, 7], ['rock', '', 48, 18, 11, 7]]) for (const [a, c, d, e] of [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]]) list.push([kind, species, 256 + a * x + c * (z - 116), 256 + d * x + e * (z - 116), r, n]);
  b.groves(list);
  b.put({ kind: 'herd', species: 'deer', ...at(214, 298), n: 4 }); b.put({ kind: 'herd', species: 'sheep', ...at(300, 300), n: 4 });
  return b.finish(STAR_STORY, [{ kind: 'clear', strength: 200, seconds: 600 }, { kind: 'cloudy', strength: 400, seconds: 180 }]);
}
