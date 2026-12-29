// The second example, for one person: a neighbour god who cannot sleep. It shows what "Two Banks" does not: functions with @on and @every, a
// choice() in a talk, weather made by the script, a rival with a mind of his own and a figure who decides for himself when nobody else does.

import { M } from '../fixed.js';
import { Builder, at } from './example.js';
import { PLANS } from './plans.js';

const HOME = at(196, 306), YAWN = at(330, 208), BED = at(290, 238), STONE = at(238, 270), BEACH = at(180, 366);

export const NAP_STORY = `# The god next door cannot sleep, and whatever he feels becomes weather.
# First come blocks, as in "Two Banks". The four functions below them are code: change the numbers in them and see what happens.

intro(
    line("mira", "Auf dem Gähnstein wohnt Olbert. Er ist Gott für Gewitter und hat seit Wochen nicht geschlafen.", "Olbert lives on the Yawnstone. He is the god of thunderstorms and has not slept for weeks."),
    line("flaum", "Der Arme! Ich schlafe manchmal mitten im", "Poor thing! Sometimes I fall asleep in the middle of a"),
    line("russ", "Wer müde ist, macht Fehler. Das ist ein guter Tag für Nachbarn.", "The tired make mistakes. It is a good day to be a neighbour."))

quest("q1", when=after("15s"),
      title=text("Das Kissen am Strand", "The pillow on the beach"),
      ask=line("oda", "Am Strand liegt eine Kissenkiste. Vom Gähnstein ist sie bis hierher geweht, so wälzt er sich.", "There is a box of pillows on the beach. It blew here all the way from the Yawnstone, that is how he tosses and turns."),
      good=way(near("relic:pillows", "olberts_bed", 9) == 1, give_tribute(5000), add_alignment(20), at="relic:pillows",
               advice=line("flaum", "Bring sie an sein Bett. Und klopf sie auf, das macht den Unterschied.", "Take it to his bed. And do plump them up, it makes all the difference."),
               line=line("olbert", "Oh. Kissen. Ich habe zwei Wochen auf einem Schaf gelegen.", "Oh. Pillows. I have been lying on a sheep for two weeks.")),
      evil=way(near("relic:pillows", "altar", 10) == 1, give_tribute(5000), add_alignment(-20), at="relic:pillows",
               advice=line("russ", "Leg sie vor deinen Altar. Wer weich liegen will, soll fragen.", "Put it before your altar. Whoever wants to lie softly shall ask."),
               line=line("olbert", "Ich sehe mein Kissen von hier aus! Ich sehe nachts nämlich alles!", "I can see my pillow from here! At night I see everything, you know!")))

quest("q2", when=all_of(done("q1"), since("q1") >= 40),
      title=text("Schlaftee für einen Gott", "Bedtime tea for a god"),
      ask=line("mira", "Er dreht sich noch immer um. Jedes Mal, wenn er sich umdreht, wechselt das Wetter.", "He is still tossing and turning. Every time he turns over, the weather changes."),
      good=way(gained(stock("home", "food")) >= 400, give("yawn", "food", 300), give_tribute(5000), add_alignment(20), at="home",
               advice=line("flaum", "Lass Kamille ernten, 400 Bündel ins Lager. Den Rest mache ich, falls ich den Rest noch weiß.", "Have camomile harvested, 400 bundles into the store. I shall do the rest, if I can remember the rest."),
               line=line("oda", "Ein Fass Schlaftee ist unterwegs. Der Träger gähnt schon.", "A barrel of bedtime tea is on its way. The carrier is yawning already.")),
      evil=way(disciples("home", job="worshipper") >= 4, give_tribute(5000), add_alignment(-20), at="altar",
               advice=line("russ", "Setz vier Leute an deinen Altar, sie sollen laut beten. Er hört sehr gut, das ist sein Problem.", "Put four people at your altar and let them pray loudly. His hearing is excellent, that is his problem."),
               line=line("olbert", "Könnt ihr das bitte auch leise glauben?", "Could you please believe that quietly?")))

# q3 waits for a flag that a function sets: Fips has found a place to stay
quest("q3", when=flag("fips") >= 1,
      title=text("Die letzte wache Nacht", "The last night awake"),
      ask=line("olbert", "Jetzt ist es so still, dass ich mich denken höre. Das ist noch schlimmer.", "Now it is so quiet that I can hear myself think. That is even worse."),
      good=way(lasting(near("creature", "olberts_bed", 16) == 1, "40s"), give_tribute(5000), add_alignment(20), at="olberts_bed",
               advice=line("flaum", "Schick deine Kreatur an sein Bett. Neben jemandem, der atmet, schläft es sich leichter.", "Send your creature to his bed. It is easier to sleep beside somebody who breathes."),
               line=line("mira", "Sie schnarchen zweistimmig. Es klingt wie ein Sägewerk mit Gefühl.", "They are snoring in two parts. It sounds like a sawmill with feelings.")),
      evil=way(flag("knocks") >= 3, give_tribute(5000), add_alignment(-20), at="olberts_bed",
               advice=line("russ", "Wirf drei Felsen neben sein Bett. Wer nie schläft, unterschreibt alles.", "Throw three rocks beside his bed. Whoever never sleeps will sign anything."),
               line=line("russ", "Dreimal geklopft. Jetzt ist er wach bis zum Winter.", "Three knocks. Now he is awake until winter.")))

objective("goal", all_of(done("q1"), done("q2"), done("q3"), flag("morning") == 1), win(), title=text("Bring die Nacht mit Olbert zu Ende", "See the night with Olbert through"), at="olberts_bed")

outro(
    good=[line("olbert", "Ich habe geträumt, ich hätte nette Nachbarn. Dann bin ich aufgewacht, und es stimmte.", "I dreamed that I had nice neighbours. Then I woke up, and it was true."),
          line("flaum", "Wir müssen ganz leise sein! ICH SAG ES ALLEN!", "We must be very quiet! I SHALL TELL EVERYBODY!")],
    evil=[line("olbert", "Nehmt den Donner. Ich bin zu müde, um ihn zu halten.", "Take the thunder. I am too tired to hold it."),
          line("russ", "Ab heute gewittert es nach Plan. Er darf das Kissen besuchen, sonntags.", "From today on it thunders by timetable. He may visit the pillow, on Sundays.")],
    middle=[line("olbert", "Ich habe geschlafen, aber mit einem offenen Auge. Es galt euch.", "I slept, but with one eye open. It was meant for you.")])


# How cross is Olbert? 0: he sleeps, 5: nobody sleeps
cross = 2
mood = ""


# 1. Weather out of a feeling. Every 100 seconds he turns over; the weather lasts 90, so it has gone when the next one comes.
@every("100s")
def olbert_turns_over():
    global cross, mood
    cross += -1 if done("q1.g") else 1
    cross = max(0, min(cross, 5))
    if cross <= 1:
        now = "calm"
        set_weather("rain", strength=35, time="90s")
    elif cross <= 3:
        now = "sulky"
        set_weather("fog", strength=60, time="90s")
    else:
        now = "wild"
        set_weather("storm", strength=80, time="90s")
    # He only says something when his mood has changed
    if now != mood:
        mood = now
        if now == "calm":
            say("olbert", "Ich regne nur ein bisschen. Das ist bei mir wie Schnurren.", "I am only raining a little. With me that is like purring.")
        elif now == "sulky":
            say("olbert", "Ich ziehe mir die Decke über den Kopf. Ihr nennt es Nebel.", "I am pulling the blanket over my head. You call it fog.")
        else:
            say("olbert", "Schäfchen zählen hilft nicht! Es sind ZU WENIGE!", "Counting sheep does not help! There are TOO FEW!")


# 2. He notices rocks: this function runs for every one that comes down near his bed. A rock bounces, so each one counts only once.
knocks = []

@on("impact", kind="rock", at="olberts_bed", r=22)
def knock(hit):
    global cross
    if hit["id"] in knocks:
        return
    knocks.append(hit["id"])
    set_flag("knocks", len(knocks))
    cross = 5
    if len(knocks) == 1:
        say("olbert", "Herein!", "Come in!")
    elif len(knocks) == 2:
        say("olbert", "Es ist offen! Ich habe gar keine Tür!", "It is open! I do not even have a door!")


# 3. A talk with a choice. If you do nothing for four minutes, Fips makes up his own mind.
# Walking past the altar on his own is not an answer from the player.
carried = False

def brought_to(place, radius):
    global carried
    if held("who:fips"):
        carried = True
        return False
    return carried and near("who:fips", place, radius) == 1

@on("start")
def fips_has_had_enough():
    wait_until(lambda: done("q2"))
    wait("30s")
    look_at("who:fips")
    say("fips", "Ich bin Olberts Glöckner. Ich läute, damit er einschläft. Seit Wochen frage ich mich, ob es daran liegt.", "I am Olbert's bell-ringer. I ring to help him fall asleep. For weeks I have been wondering whether that is the problem.")
    answer = choice(
        good=(lambda: brought_to("olberts_bed", 14), line("flaum", "Trag ihn nach Hause. Olbert braucht jemanden, der nicht läutet.", "Carry him home. Olbert needs somebody who does not ring.")),
        evil=(lambda: brought_to("altar", 12), line("russ", "Stell ihn an deinen Altar. Ein Glöckner, der abends für dich läutet, das hat etwas.", "Put him at your altar. A bell-ringer who rings for you at night, that has a certain something.")),
        timeout="4m")
    if answer == "good":
        add_alignment(10)
        say("fips", "Er sagt, ich darf bleiben. Ohne Glocke. Ich glaube, wir haben beide geweint.", "He says I may stay. Without the bell. I think we both cried.")
    elif answer == "evil":
        add_alignment(-10)
        say("fips", "Bei euch läute ich die ganze Nacht! Drüben hört man es hervorragend.", "Over here I shall ring all night! They can hear it splendidly on the other side.")
    else:
        settle("fips", "home")
        say("fips", "Es hat niemand etwas gesagt, also ziehe ich beim Bäcker ein. Der Bäcker weiß es noch nicht.", "Nobody said anything, so I am moving in with the baker. The baker does not know yet.")
    wait("15s")
    set_flag("fips")


# 4. The end. A good neighbour hears him snore for a while; the other one gets a visit first.
@on("start")
def the_last_night():
    global cross
    wait_until(lambda: done("q3"))
    wait("10s")
    if done("q3.g"):
        say("olbert", "Nur … fünf … Minuten.", "Just … five … minutes.")
        # He has to be calm first. Whoever kept the pillow waits longer: after four minutes he sleeps anyway.
        cross = min(cross, 3)
        wait_until(lambda: cross == 0, timeout="4m")
        wait("40s")
    else:
        say("olbert", "Gut. Wenn ich nicht schlafen kann, komme ich eben rüber.", "Fine. If I cannot sleep, I might as well come over.")
        attack("yawn", "home", 12, "sword", "olbert", 0)
        wait("70s")
        wait_until(lambda: not attacked(), timeout="5m")
        truce("olbert", "60m")
        say("olbert", "Ich hatte vergessen, was ich wollte. Schönes Zimmer habt ihr.", "I had forgotten what I came for. Nice room you have.")
        wait("10s")
    set_flag("morning")
`;

/** @param {{ name?: string, about?: string }} [o] in the language of the player @returns {{ world: any, grids: any }} */
export function napWorld({ name = '', about = '' } = {}) {
  const b = new Builder({ name, about, seed: 21 }), { ground } = b;
  // The Yawnstone behind his town, a small rise for the bed
  ground.raise({ ...at(376, 160), r: 52 * M, amount: 30 * M }); ground.raise({ ...at(388, 176), r: 26 * M, amount: 12 * M });
  b.site(HOME, 46); b.site(YAWN, 46, 7 * M); b.site(BED, 14, 9 * M);
  b.path([[212, 296], [238, 272], [266, 252], [288, 242]]); b.path([[292, 234], [312, 220]]);

  b.put({ kind: 'town', god: 0, ...HOME, folk: [{ name: 'mira', age: 13, sex: 1, x: -4 * M, z: 13 * M }, { name: 'oda', age: 72, sex: 1, x: 5 * M, z: 13 * M }] });
  // A god of his own mind: he builds and prays as he likes; the story only makes him cross. The armoury is for the last night of the evil way.
  b.put({ kind: 'town', god: 1, ...YAWN, name: 'yawn', called: 'olbert', people: 'fjell', mind: 'splendid', skill: 0, buildings: [...PLANS.god.medium.buildings, ['armoury', 36, -6, 3072]] });
  b.put({ kind: 'place', ...BED, name: 'olberts_bed' });
  b.put({ kind: 'guest', ...STONE, name: 'fips', age: 41, sex: 0 });
  b.put({ kind: 'relic', relic: 'pillows', ...BEACH });
  b.groves([['tree', 'pine', 356, 268, 26, 24], ['tree', 'pine', 300, 158, 22, 18], ['tree', 'oak', 136, 268, 24, 26], ['tree', 'oak', 236, 356, 24, 22], ['rock', '', 160, 330, 12, 8], ['rock', '', 232, 312, 12, 7], ['rock', '', 372, 232, 12, 6]]);
  b.put({ kind: 'herd', species: 'sheep', ...at(316, 262), n: 3 }); b.put({ kind: 'prop', type: 'boat', ...at(160, 414), rot: 700 });
  return b.finish(NAP_STORY, [{ kind: 'clear', strength: 200, seconds: 180 }, { kind: 'cloudy', strength: 500, seconds: 120 }]);
}
