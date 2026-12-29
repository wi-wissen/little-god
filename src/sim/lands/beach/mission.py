# The story of land 1, in the order of docs/kampagne/heimkehr/v2/drehbuch.md; its lines stand in docs/kampagne/texte.md (l1.…).
# Whoever does something early is not asked for it again: what was said for the sake of a step (of=) falls silent with it.

# The steps come one after the other: each waits for all before it, and no clock ever begins one. Whoever takes long gets help instead
# (.tip, misplaced, planks). At most three lines are said in a row; what is left waits for a pause or for the next thing the player does.
first2 = all_of(done("t1"), done("t2"))
first3 = all_of(first2, done("t3"))
first4 = all_of(first3, done("t4"))
first5 = all_of(first4, done("t5"))
# Nobody begins something of his own while everybody is being called home
quiet = any_of(not done("call"), since("sail") >= "15s")

# ---------- how to get about: pull, turn, come closer. Whoever takes the table right away, or presses "skip", needs none of it ----------
step("t01", steered("move") >= 15, when=all_of(not done("lifted"), not done("t1"), open_for("t1") < 0), until=done("lifted"), skip=True)
event("soot", say("l1.in4"), when=any_of(done("t01"), all_of(done("lifted"), not done("t1"))))
step("t02", steered("turn") >= 30, when=all_of(done("t01"), not done("lifted")), until=done("lifted"), skip=True)
step("t03", steered("zoom") >= 30, when=all_of(done("t01"), done("t02"), not done("lifted")), until=done("lifted"), skip=True)

# ---------- on the beach: Mira prays, the creature behind the dune wakes up ----------
event("nap", deed("firewood"))
event("asleep", not done("woken"), deed("nap"), again="5s")
# Mira stays with the table until it is lifted, but nobody calls her out of bed again and again
event("alone", all_of(not done("lifted"), not night()), deed("stay", "mira", "Ptable"), again="2s")
event("pray", not done("lifted"), say("l1.in1"), when=all_of(done("t01"), done("t02"), done("t03")))
event("woken", any_of(heard("l1.in1"), done("lifted"), since("pray") >= "12s"), chime(), deed("wake"))
# From the first touch she runs up to Oda and the creature trots after her
event("lifted", held("relic:table") == 1, react("l1.lift"), keep("relic:table"), deed("invite"), deed("go", "mira", "who:oda"))
event("heel", deed("heel"), when=done("lifted"), again=0.5)
# Carried past does not count: it has to stand in the open square, which the picture shows as a bright circle of the same size. Oda hears of it
# from Mira, so Mira has to be with her first, unless something holds her up
event("tells", all_of(not done("t1"), not night(), far("who:mira", "who:oda") > 4), deed("go", "mira", "who:oda"), when=done("lifted"), again="2s")
event("stands", near("relic:table", "Psquare", 9) == 1)
# (said the other way round, so that the book does not count two parts)
step("t1", not any_of(near("relic:table", "Psquare", 9) == 0, all_of(near("who:mira", "who:oda", 5) == 0, since("stands") < "5s")), give_tribute(1000, "bronze"), spawn("relic:bowl", "relic:table"), scene("l1.return"),
     deed("go", "mira", "relic:table"), deed("go", "oda", "relic:table"), when=any_of(done("pray"), done("lifted")), at="relic:table", to="Psquare", stuck=near("relic:table", "Ptable", 8) == 1)
event("misplaced", lasting(all_of(not held("relic:table"), near("relic:table", "Psquare", 9) == 0), "20s"), say("l1.astray", of="t1"), when=done("lifted"), until=done("t1"), again="90s")

# ---------- wood for the new house ----------
event("told", any_of(heard("l1.return3"), since("t1") >= "25s"), when=done("t1"))
event("bench", say("l1.bench1", of="t2"), when=all_of(since("told") >= "6s", not done("t2")))
step("t2", total("stored", "amount", res="wood") >= 400, give_tribute(1000, "bronze"), when=since("told") >= "6s", at="town", stuck=any_of(held("tree"), held("pile")))
event("timber", say("l1.timber1", of="t2"), when=open_for("t2") >= 0)
event("planks", say("l1.bench2", of="t2"), say("l1.bench3", of="t2"), say("l1.timber2", of="t2"), when=open_for("t2") >= "25s")
# The firewood of the two villas: whoever puts it into the store takes the fire from that household for two minutes
event("cold1", count("stored", pile="firewood1") >= 1, deed("cold", 1))
event("cold2", count("stored", pile="firewood2") >= 1, deed("cold", 2))
event("theft", any_of(done("cold1"), done("cold2")), react("l1.cold"), add_alignment(-18))
event("warm1", all_of(done("cold1"), since("cold1") <= "2m"), deed("gather", 1), again="3s")
event("warm2", all_of(done("cold2"), since("cold2") <= "2m"), deed("gather", 2), again="3s")
event("honest", not done("theft"), add_alignment(6), when=done("t2"))

# ---------- a house for the families ----------
event("harvest", deed("crew"), when=all_of(first2, not done("t3")))
step("t3", count("built", building="villa") >= 1, give_tribute(2000, "bronze"), deed("go", "mira", "town"), when=first2, at="town", stuck=sites("town", "villa") == 0)
# The family talks about it as soon as it can be seen where the house will stand
event("beds", sites("town", "villa") >= 1, scene("l1.beds", of="t3"), when=first2, until=done("t3"))
# The harvest can wait, says Russ: offered while somebody works on the field and the villa is being built
event("labour", all_of(sites("town", "villa") >= 1, working("town", "farmer") >= 1), when=done("t2"), until=done("t3"))
event("forced", in_turn(count("grabbed", kind="person", job="farmer") >= 1, all_of(count("disciple", job="builder") >= 1, working("town", "farmer") == 0)),
      add_alignment(-12), when=done("labour"), until=done("t3"))
event("willing", not done("forced"), add_alignment(6), when=done("t3"))

# ---------- the creature ----------
event("lesson", deed("invite"), when=first3)
# Mira stops, goes on, stops: twice it sits down beside her. Whoever does not look hears nothing of it, and at night she is asleep
event("show", all_of(not done("sit"), not done("t4"), not night(), since("lesson") <= "25s"), deed("stroll"), when=done("lesson"), again="1s")
event("seated", time() < 0)  # only the deed heel finishes this one
event("sit", watching("who:mira"), when=done("seated"), until=any_of(done("t4"), open_for("t4") >= 0))
step("t4", total("stroked", "amount") >= 60, give_tribute(2000, "bronze"), deed("free"),
     when=all_of(done("lesson"), any_of(done("sit"), night(), since("lesson") >= "25s")), at="creature")
event("touch", any_of(near("hand", "creature", 6) == 1, total("stroked", "amount") >= 1), react("l1.bond", of="t4"), chime(), when=open_for("t4") >= 0, until=done("t4"))

# ---------- who looks after the village? ----------
event("chores", say("l1.work", of="t5"), when=all_of(first4, not done("t5")))
# With a task of her own Oda does not go back to her oven, and does not say so either
event("helps", deed("hush", "oda", "t5"), when=first4, until=done("t5"), again=0.1)
step("t5", all_of(disciples("town", "farmer") >= 1, disciples("town", "forester") >= 1), give_tribute(2000, "bronze"), deed("go", "oda", "Poven"), when=first4, at="town",
     stuck=any_of(disciples("town", "farmer") >= 1, disciples("town", "forester") >= 1))

# ---------- at the altar ----------
event("kneel", all_of(not done("t6"), not night(), since("t5") <= "30s"), deed("stay", "mira", "altar", "pray"), when=first5, again="2s")
event("whisper", all_of(not done("t6"), any_of(near("who:mira", "altar", 10) == 1, since("t5") >= "15s")), say("l1.prayer", of="t6"), when=first5, until=done("t6"))
event("answer", any_of(heard("l1.prayer"), since("whisper") >= "7s"), chime(), when=done("whisper"), until=done("t6"))
# Whoever is ready to sail before anybody has prayed is asked in the square instead, and only once
event("ready", any_of(
    all_of(people("town") >= 31, mood("town") >= 60),
    all_of(people("town") >= 26, stock("town", "food") >= 1200, stock("town", "wood") >= 4000, mana() >= 8000)), when=done("t1"))
step("t6", not any_of(not done("t1"), all_of(disciples("town", "worshipper") == 0, not done("ready"))), give_tribute(2000, "bronze"), deed("go", "oda", "altar"),
     when=all_of(first5, any_of(done("answer"), since("t5") >= "30s")), at="altar")

# ---------- to Lindra! ----------
# Somebody may pray long before it is asked for: nobody is called home for that until the other steps are done, or everything for the voyage is ready
event("call", say("l1.home1"), say("l1.home2"), when=all_of(done("t6"), any_of(first5, done("ready"))))
event("hailed", any_of(heard("l1.home2"), since("call") >= "20s"), when=done("call"))
event("doubts", say("l1.home3"), say("l1.home4"), when=all_of(since("hailed") >= "8s", open_for("goal") < 0, not done("goal")))
# Both ways stand in the book as soon as everybody knows where they are going; what has been reached counts
objective("goal", any_of(
    all_of(people("town") >= 31, mood("town") >= 60),
    all_of(people("town") >= 26, stock("town", "food") >= 1200, stock("town", "wood") >= 4000, mana() >= 8000)), win(),
    when=all_of(done("doubts"), any_of(heard("l1.home4"), since("doubts") >= "15s")), at="town")
# Whoever is ready to sail without the lesson catches up on it in the next land (l2.catchup), unless there is still time for it here
event("untaught", not done("t4"), set_flag("missed"), when=done("call"))
event("taught", done("t4"), set_flag("missed", 0), when=done("untaught"))
event("sail", not done("goal"), scene("l1.sail", of="goal"), when=open_for("goal") >= "10s")

# ---------- what happens meanwhile ----------
event("boat", arrive("town", 4, "Pbeach"), when=all_of(since("t1") >= "5m", quiet))
# They set sail five minutes after the table has flown, not before
event("e1", when=done("boat"))
event("e3", stock("town", "food") < 200, when=done("t1"))
# After the last lesson nobody asks for anything any more: say what the goal still lacks
event("e4", all_of(lasting(homeless() >= 1, "5s"), since("t6") >= "60s"), when=done("t6"))
event("e5", all_of(mood("town") < 60, since("t6") >= "90s"), when=done("t6"))
# Three trees into the sea: a fish dives, then it leaps, and the third time it does not wait for the splash
event("tree1", count("splash", kind="tree") >= 1, deed("leap", "low"))
event("tree2", count("splash", kind="tree") >= 1, deed("leap"), when=done("tree1"))
event("tree3", held("tree"), deed("eager", "leapt"), when=done("tree2"), until=done("leapt"), again=0.5)
event("leapt", time() < 0)
event("joke2", near("who:mira", "Ppeak", 10) == 1, deed("go", "mira", "town"))
# Nobody can lose here: another boat lands when hardly anybody is left
event("relief", people("town") <= 9, arrive("town", 6, "Pbeach"), give("town", "food", 300), again="2m")

# ---------- quests ----------
quest("q2", when=all_of(done("t1"), since("t1") >= "4m", quiet),
      good=way(near("rock", "Poven", 8) >= 1, give_tribute(2000), add_alignment(12), give("town", "food", 300), deed("go", "bero", "Poven")))
# Bero pushes the stone into the oven in the place of the cracked plate
event("baked", any_of(near("who:bero", "Poven", 6) == 1, since("q2.g") >= "20s"), deed("plate"), when=done("q2.g"))
quest("q1", when=all_of(since("t4") >= "40s", quiet),
      good=way(in_turn(all_of(held("who:bero"), lasting(height("who:bero") >= 15, "5s")), count("setDown", who="bero") >= 1),
               give_tribute(3000), add_alignment(12), set_job("bero", "builder"), set_flag("beroBrave"), at="who:bero", to="Phill"))
event("reached", all_of(held("who:bero"), height("who:bero") >= 15), react("l1.roof", of="q1"), when=open_for("q1") >= 0, until=done("q1"))
# … and after five quiet seconds he says what he sees, before he is set down
event("aloft", all_of(held("who:bero"), lasting(height("who:bero") >= 15, "5s")), react("l1.q1.g", of="q1"), when=open_for("q1") >= 0, until=done("q1"))
# At the next house he climbs up by himself
event("climbs", deed("climbs", "roofer"), when=done("q1.g"), until=done("roofer"), again="1s")
event("roofer", time() < 0)
event("builder", when=done("roofer"))
# A little dish of its own stands ready, and from 600 food on the basket for the crossing, tied up. Whatever is not used stays where it belongs
event("served", deed("serve", "dish", 1), when=open_for("q3") >= 0, until=done("q3"))
event("pot", stock("town", "food") >= 600, deed("serve", "ration", 5), when=open_for("q3") >= 0, until=done("q3"))
quest("q3", when=all_of(since("t4") >= "20s", night(), quiet),
      good=way(in_turn(held("relic:dish"), near("relic:dish", "creature", 8) == 1), give_tribute(5000), add_alignment(12), deed("feed"), deed("go", "mira", "relic:table"), at="relic:dish", to="creature"),
      evil=way(in_turn(held("relic:ration"), near("relic:ration", "creature", 8) == 1), give_tribute(5000), add_alignment(-20), deed("feast"), grow(10), when=stock("town", "food") >= 400,
               at="relic:ration", to="creature"))
event("eats", since("q3") <= "9s", deed("eats"), when=done("q3"), again=0.5)
event("unpot", remove("relic:ration"), when=since("q3") >= "9s")

# ---------- small hidden things ----------
# A child looks for the others. Behind a bush a foot sticks out
trifle("k1", spawn("relic:bush", "Pbush"), spawn("relic:bush2", "Pbush2"),
       deed("extra", "hider", 8, 0, "hide", "Pfoot"), deed("extra", "hider2", 6, 1, "hide", "Pbehind"),
       deed("extra", "seeker", 9, 1, "seek", "Pseek1", "Pseek2", "Pseek3", "Pseek4"),
       good=way(any_of(held("relic:bush"), held("relic:bush2")), give_tribute(1000), add_alignment(1),
                deed("turn", "hider", "romp", "Pseek2", "Pseek1", "Pseek3"), deed("turn", "hider2", "romp", "Pseek1", "Pseek4", "Pseek2"),
                deed("turn", "seeker", "romp", "Pseek3", "Pseek2", "Pseek4")),
       evil=way(all_of(count("setDown", who="seeker") >= 1, not held("who:seeker"), far("who:seeker", "Pbush") >= 45), give_tribute(1000), add_alignment(-1)))
# Found after all
event("k1_free", any_of(held("relic:bush"), held("relic:bush2")), deed("turn", "hider", "romp", "Pseek2", "Pseek1", "Pseek3"),
      deed("turn", "hider2", "romp", "Pseek1", "Pseek4", "Pseek2"), when=done("k1"))
# For Gran: a bottle has rolled out of Mira's luggage, once everybody knows that they are going home. Beside the table it is safe, in the sea it
# is gone for now: letterSafe and bottle go along into lands 5 and 8
trifle("k2", spawn("relic:bottle", "Pbottle"), when=all_of(done("call"), any_of(heard("l1.home2"), since("call") >= "20s")),
       good=way(in_turn(held("relic:bottle"), near("relic:bottle", "relic:luggage", 5) == 1), give_tribute(1000), add_alignment(1), set_flag("letterSafe"),
                deed("go", "mira", "relic:luggage"), at="Pbottle"),
       evil=way(in_turn(held("relic:bottle"), count("splash", relic="bottle") >= 1), give_tribute(1000), add_alignment(-1), set_flag("bottle"), remove("relic:bottle"),
                deed("go", "mira", "Pbeach"), at="Pbottle"))
event("packed", spawn("relic:luggage", "relic:table"), deed("pack"), when=done("call"))
event("caught", held("relic:bottle"), react("l1.turn", of="k2"), when=open_for("k2") >= 0, until=done("k2"))
event("stowed", since("k2.g") >= "4s", remove("relic:bottle"), when=done("k2.g"))
