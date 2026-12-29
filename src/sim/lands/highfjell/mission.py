# The story of land 4, row by row as in docs/kampagne/heimkehr/v2/drehbuch.md; its lines stand in docs/kampagne/texte.md (l4.…).
# The deeds in deed(…) stand in lands/cast.js; index.js adds those of the ring, the messenger and the marching book.


def later(id):
    """A row that only a deed can finish: its condition never comes true."""
    event(id, time() < 0)


def post(who, where, quest=None):
    """Somebody of the story returns to this place after straying, with a quest only as long as that is open."""
    event("post_" + who, all_of(not held("who:" + who), far("who:" + who, where) > 6), deed("post", who, where),
          when=open_for(quest) >= 0 if quest else None, until=done(quest) if quest else None, again="15s")


objective("goal", all_of(gone("thun"), gone("high")), win(), at="high")

event("e1", look_at("high"), deed("beast", "hromm", "Pgrass"), when=after("2m"))
event("march", stance("hromm", "war"), deed("plunder", "thun", "town", 15, "sword"), when=after("15m"))
# He says it when they really come up the western ramp
event("e2", any_of(near("enemy", "Pwest", 45) >= 4, foes() >= 4), when=done("march"))
event("e3", count("built", building="siegeworks") >= 1)
# Thunderstead is lost. What he says depends on the ring: a friend asks to look after his people, an extorted one has said and given everything already.
# Without a decision there are three minutes for the wounded, once; a later friendship is answered later
# Games from before Homecoming 2.0 remember the ring by other names
event("was_good", flag("hrommGood") >= 1, set_flag("friend"))
event("was_bad", flag("hrommBad") >= 1, set_flag("vassal"), deed("disarm", "high", 50))
event("taken", count("townTaken", town="thun") >= 1)
event("e4g", all_of(flag("friend"), not done("taken")), set_stance("hromm", "friend"), deed("disarm", "high"), deed("beast", "hromm", "Pgrass"), when=gone("thun"), until=any_of(done("conquered"), flag("vassal")))
event("conquered", all_of(flag("friend"), done("taken")), set_stance("hromm", "friend"), deed("disarm", "high"), deed("beast", "hromm", "Pgrass"), when=gone("thun"), until=any_of(done("e4g"), flag("vassal")))
event("yields", flag("vassal"), set_stance("hromm", "vassal"), deed("beast", "hromm", "Pgrass"), when=gone("thun"), until=flag("friend"))
event("e4n", all_of(not flag("friend"), not flag("vassal"), stance("hromm", "war")), delay_attack("hromm", "3m"), when=gone("thun"), until=any_of(flag("friend"), flag("vassal")))
# Thunderstead stays with whoever has it, however large High Hromm is
event("kept", deed("keep", "thun", 2 * BALANCE["thun"]["threshold"]), when=gone("thun"), again="5s")

# ---------- the match ----------
quest("q1", deed("beast", "hromm", "Pduel", 10), when=all_of(after("11m"), any_of(not gone("thun"), not gone("high"))),
      # Help for whoever lies there, or a stroke for one's own: also after a defeat. The first answer that binds comes before everything else
      good=way(all_of(since("after") >= 0, since("after") <= "2m", since("held") < 0, any_of(done("healed"), since("kind") >= 0)),
               give_tribute(40000), add_alignment(6), add_favour("high", 20), set_flag("friend"), at="Pduel"),
      # Only after a victory, only on a second order at the cow that lies there, and only when it is not called back for three more seconds
      evil=way(all_of(since("down") >= "4s", since("held") >= "3s"),
               give_tribute(40000), add_alignment(-12), add_fear("high", 20), set_flag("vassal"), deed("disarm", "high", 50), deed("disarm", "thun", 50), deed("spare", "hromm", 18), say("l4.e4b"), at="Pduel"))
# Whoever comes later is met again
event("call", all_of(near("creature", "Pduel", 30) == 1, near("creature:hromm", "Pduel", 16) == 0), deed("beast", "hromm", "Pduel", 10),
      when=open_for("q1") >= 0, until=done("q1"), again="20s")
event("ring", all_of(near("creature", "Pduel", 16) == 1, near("creature:hromm", "Pduel", 16) == 1, since("crowded") < 0), deed("duel", "hromm", "after", "down", "back", "kind", "held", "healed"),
      when=open_for("q1") >= 0, until=done("q1"), again="10s")
# The arms rest from the first real encounter on, four minutes, and only once
event("pact", truce("hromm", "4m"), when=done("ring"))
# Nobody else in the ring, no miracles: he calls it off, and they may begin anew. More legs come before magic
event("referee", deed("referee", "hromm", "Pduel", 16, "crowded"), when=open_for("q1") >= 0, until=done("q1"), again=0.5)
later("crowded")
event("crowd", done("crowded"), deed("part", "hromm", 14), when=open_for("q1") >= 0, until=done("q1"))
event("crowd2", done("crowded"), deed("part", "hromm", 14), when=since("crowd") >= "3s", until=done("q1"), again="3s")
event("clear", deed("reopen", "crowded"), when=since("crowded") >= "8s", again="1s")
event("magic", all_of(count("miracle", at="Pduel", r=30) >= 1, since("crowded") < 0), deed("part", "hromm", 14), when=since("ring") >= 0, until=any_of(done("after"), done("q1")))
event("magic2", count("miracle", at="Pduel", r=30) >= 1, deed("part", "hromm", 14), when=since("magic") >= "2s", until=any_of(done("after"), done("q1")), again="2s")
event("after", count("creatureFaint", god="*", at="Pduel", r=40) >= 1, when=open_for("q1") >= 0)
event("down", all_of(count("creatureFaint", god="hromm", at="Pduel", r=40) >= 1, count("creatureFaint", at="Pduel", r=40) == 0), when=open_for("q1") >= 0)
event("healed", count("miracleHit", type="heal", at="Pduel", r=40) >= 1, when=since("after") >= 0, until=done("q1"))
# Both down: nobody can hold anybody. The winner steps back; whoever sends it to her again means it
event("back", since("down") <= "10s", deed("lie", "hromm", "90s"), deed("aside", "hromm", 16), when=since("down") >= "1s")
event("pat", near("hand", "creature", 14) == 1, deed("pat", "kind"), when=since("after") >= 0, until=done("q1"), again=0.1)
later("kind")
event("grip", since("down") >= "2s", deed("hold", "hromm", "down", "held"), when=since("down") >= "2s", until=done("q1"), again=0.1)
later("held")
event("stop", when=done("held"))
# One word of advice, about the one who really lies there
event("won", since("down") >= 0, when=since("down") >= "3s", until=done("q1"))
event("lost", since("down") < 0, when=since("after") >= "3s", until=done("q1"))
event("over", deed("beast", "hromm", "Pgrass"), when=done("q1"))

# ---------- letter, spring, bread ----------
# Jorun and the plan in her tube can be lifted one without the other. With the plan she warns Hromm; the plan alone, unrolled at one's own siege works, shows where to aim
quest("q2", deed("guest", "jorun", "Pwest", 34), when=all_of(after("20m"), built("high", "strongWall") >= 1, not gone("high")), until=gone("high"),
      good=way(all_of(count("setDown", who="jorun") >= 1, near("who:jorun", "Paltar", 14) == 1, near("relic:wallplan", "who:jorun", 8) == 1),
               give_tribute(40000), add_alignment(5), add_favour("high", 20), add_favour("thun", 10), deed("clear", "high"), at="who:jorun", to="Paltar"),
      evil=way(done("unrolled"), give_tribute(40000), add_alignment(-8), damage("high", "strongWall", 75, 1), deed("mark", "high"), say("l4.warning"), at="who:jorun",
               when=all_of(built("town", "siegeworks") >= 1, built("high", "strongWall") >= 1)))
post("jorun", "Pwest", "q2")
event("tube", deed("tube", "wallplan", "jorun"), when=open_for("q2") >= 0, again=0.5)
event("unroll", deed("unroll", "relic:wallplan", "siegeworks", 12, "unrolled"), when=open_for("q2") >= 0, until=done("q2"), again=0.5)
later("unrolled")
# Soot has an idea only where there is a place to unroll it
event("noworks", when=all_of(open_for("q2") >= 0, built("town", "siegeworks") == 0), until=done("q2"))
event("works", all_of(built("town", "siegeworks") >= 1, built("high", "strongWall") >= 1), say("l4.q2.r", of="q2"), when=done("noworks"), until=done("q2"))

quest("q3", when=all_of(after("28m"), not gone("high"), any_of(stance("hromm", "war"), stance("hromm", "truce"))), until=gone("high"),
      good=way(near("rock", "Pspring", 8) == 0, give_tribute(40000), add_alignment(5), truce("hromm", "4m"), add_favour("steam", 25), add_favour("high", 10), at="Pspring"))
post("bathkeeper", "Pspring")
# Buttercup lies down in the middle of the boots
event("boots", deed("beast", "hromm", "Pboots", 3), when=since("q3.g") >= "5s")
event("shod", deed("beast", "hromm", "Pgrass"), when=since("q3.g") >= "4m")

# While everybody bathes: the marching book under the coat of a captain. It ends with the truce, and whoever leaves it there has done nothing
quest("q5", spawn("relic:marchbook", "Pbook"), when=all_of(since("q3.g") >= "20s", since("q3.g") <= "200s", stance("hromm", "truce"), not gone("high")), until=any_of(not stance("hromm", "truce"), gone("high")),
      evil=way(near("relic:marchbook", "Pmap", 6) == 1, give_tribute(40000), add_alignment(-10), deed("spurn", "steam"), look_at("Peast"), at="relic:marchbook", to="Pmap"))
event("coat", say("l4.orders", of="q5"), when=open_for("q5") >= "3s", until=done("q5"))
# The next time anybody comes to the spring there is a bolt on the door
event("barred", lasting(any_of(near("creature", "Pspring", 16) == 1, near("hand", "Pspring", 14) == 1, watching("Pspring")), "1s"), when=since("q5.b") >= "20s")

quest("q4", spawn("who:enna", "Penna"), deed("loaf", 400, "Pbread"), deed("loaf", 400, "Penna"), when=all_of(any_of(after("40m"), count("groupComes", god="*", town="high") >= 1), not gone("high")), until=gone("high"),
      # A heap that lands before the doors of the store is carried in at once and leaves no trace but its kind. Laid down softly it counts as well,
      # and so does one that somebody has already eaten from. If the gates open after the first one, they carry the rest inside themselves
      good=way(any_of(count("rest", kind="pile", res="food", min=100, at="high", r=35) + count("rest", kind="pile", res=None, at="high", r=35)
                      + count("setDown", kind="pile", res="food", min=100, at="high", r=35) + count("setDown", kind="pile", res=None, at="high", r=35) >= 2,
                      all_of(gone("high"), count("rest", kind="pile", res="food", min=100, at="high", r=35) + count("rest", kind="pile", res=None, at="high", r=35)
                      + count("setDown", kind="pile", res="food", min=100, at="high", r=35) + count("setDown", kind="pile", res=None, at="high", r=35) >= 1)),
               give_tribute(40000), add_alignment(5), add_favour("high", 30), at="Penna", to="high"))
# Two heaps, wherever there was room for them: what is eaten or lost comes back
event("loaf", near("food", "Pbread", 45) < 600, deed("loaf", 400, "Pbread"), when=all_of(since("q4") < 0, open_for("q4") >= "90s"), until=done("q4"), again="60s")

# ---------- Hromm ----------
# From Thunderstead they come to break something and to be home for supper; from the High Fjell as well, only louder: nobody loses the last town to a raid
event("raids", all_of(not gone("thun"), stance("hromm", "war")), deed("plunder", "thun", "town", 20, "sword"), when=after("23m"), until=gone("thun"), again="16m")
event("raids2", all_of(not gone("thun"), stance("hromm", "war")), deed("plunder", "thun", "town", 25, "bow"), when=after("31m"), until=gone("thun"), again="16m")
event("cow1", stance("hromm", "war"), deed("charge", "hromm", "Pfront"), when=after("40m"))
event("cow2", stance("hromm", "war"), deed("charge", "hromm", "Pfront"), when=after("64m"))
event("home1", deed("beast", "hromm", "Pgrass"), when=since("cow1") >= "4m")
event("home2", deed("beast", "hromm", "Pgrass"), when=since("cow2") >= "4m")
event("host", stance("hromm", "war"), deed("plunder", "high", "town", 40, "sword"), deed("plunder", "high", "town", 1, "catapult"), deed("plunder", "high", "town", 1, "catapult"),
      when=after("49m"))
# Only where somebody lives there now: from an empty place they would march on to the last town
event("retake", all_of(stance("hromm", "war"), people("thun") >= 5), attack("high", "thun", 30, "sword"), when=since("e4n") >= "3m")
event("raidsN", stance("hromm", "war"), deed("plunder", "high", "town", 25, "sword"), when=since("e4n") >= "10m", again="7m")
# Where hardly anybody is left, the soldiers go home as well
event("arms1", all_of(people("thun") <= 30, prosperity("town") >= threshold("thun")), deed("disarm", "thun"))
event("arms2", all_of(people("high") <= 45, prosperity("town") >= threshold("high")), deed("disarm", "high"))
# A vassal who has seen enough of the other god does not call his people to arms again
event("arms3", prosperity("town") >= threshold("high"), deed("disarm", "high"), when=since("yields") >= "8m", again="4m")
event("few1", people("thun") <= 15, deed("weary", "thun", 50))
event("few2", people("high") <= 25, deed("weary", "high", 50))

# Both answer the hand at once
event("snack", all_of(attacked(), near("food", "creature:hromm", 8) >= 100), deed("beast", "hromm", "creature:hromm", 2), react("l4.joke1"))
event("chewed", deed("beast", "hromm", "Pgrass"), when=since("snack") >= "90s")
# He laughs up there only if he got over his fear on the first beach
event("summit", near("who:bero", "Ppeak", 10) == 1, react("l4.joke2"), when=flag("beroBrave") >= 1)

# ---------- what is seen of it; rows that begin with k9 leave the chances and numbers of the land as they are ----------
# Guards on the piece with the crack; when Hromm shouts they come down and walk off
event("k9_watch", *[deed("extra", "watch" + str(i), 30 + 4 * i, 0, "stand", "Pcrack" + str(i), "Pfoot" + str(i)) for i in (1, 2, 3)], *[deed("guard", "watch" + str(i)) for i in (1, 2, 3)],
      *[deed("onwall", "watch" + str(i), "high") for i in (1, 2, 3)], when=open_for("q2") >= 0)
event("k9_leave", *[deed("offwall", "watch" + str(i), "Pfoot" + str(i)) for i in (1, 2, 3)], *[deed("turn", "watch" + str(i), "stroll", "Paway" + str(i)) for i in (1, 2, 3)], when=done("q2.g"))
event("k9_sister", deed("extra", "sister", 27, 1, "wave", "Psister", "Penna"), deed("onwall", "sister", "high"), when=open_for("q4") >= 0)
# With the bread she comes down and waves from the gate
event("k9_wave", deed("offwall", "sister", "Pinside"), deed("turn", "sister", "stroll", "Pgate"), when=done("q4.g"))
event("k9_gate", far("who:sister", "Pgate") <= 2, deed("turn", "sister", "wave", "Pgate", "Penna"), when=done("k9_wave"))
# A soldier of one's own tiptoes past the boots; somebody else's coat lies on a pair with a buckle
event("k9_spy", deed("extra", "spy", 25, 0, "stroll", "Pspy1", "Pspy2"), when=since("q3.g") >= "10s")
event("k9_copy", deed("turn", "spy", "sit", "Pspy2", "Pcoat"), when=done("q5"))
# Bero knows this roof: whoever lifts one of the sheep has him standing by
event("k9_bero", any_of(held("tag:ewe"), held("tag:ewe2"), held("tag:ewe3")), deed("post", "bero", "Pyard"), until=done("k1"), again="15s")

# ---------- small hidden things ----------
# A sheep stands on a roof as if that were the most natural thing in the world. Whoever loses it finds the next one up there
trifle("k1", deed("perch", "ewe", "Phut", 295), deed("perch", "ewe2", "Pewe2", 0), deed("perch", "ewe3", "Pewe3", 0),
       good=way(all_of(there("tag:ewe"), far("tag:ewe", "Phut") >= 5), give_tribute(2000), add_alignment(1), at="Phut"),
       evil=way(since("k1_two") >= 0, give_tribute(2000), add_alignment(-1), at="Phut"))
event("k1_back", deed("perch", "ewe", "Phut", 295), when=open_for("k1") >= "20s", until=done("k1"), again="20s")
event("k1_roof", count("setDown", kind="animal", at="Phut", r=4) >= 1, deed("roof", "Phut", 295, "k1_two"), again=0.1)
later("k1_two")
# Whoever looks there hears what it is about
event("neighbour", all_of(lasting(watching("Pquarrel"), "2s"), not held("tag:quarreltree")), until=any_of(done("k2"), held("tag:quarreltree")))
# Whose tree is it? A second one ends the quarrel. Without any they agree at once, about the one up there
trifle("k2", deed("plant", "quarreltree", "Pquarrel", 640, "pine"), deed("extra", "left", 58, 0, "quarrel", "Pleft", "Pright"), deed("extra", "right", 55, 1, "quarrel", "Pright", "Pleft"),
       good=way(all_of(count("setDown", kind="tree", at="Pquarrel", r=9) >= 1, near("tag:quarreltree", "Pquarrel", 9) == 1, near("tree", "Pquarrel", 9) >= 2),
                give_tribute(2000), add_alignment(1), deed("turn", "left", "sit"), deed("turn", "right", "sit"), at="Pquarrel"),
       evil=way(all_of(there("tag:quarreltree"), far("tag:quarreltree", "Pquarrel") >= 14), give_tribute(2000), add_alignment(-1),
                deed("turn", "left", "stroll", "tag:quarreltree", "Pleft"), deed("turn", "right", "stroll", "tag:quarreltree", "Pright"), at="Pquarrel"))
# With the tree in the air nobody quarrels any more, both look up after it
event("k2_up", held("tag:quarreltree"), deed("turn", "left", "scold", "Pleft", "Psky1"), deed("turn", "right", "scold", "Pright", "Psky2"), until=done("k2"))
event("k2_back", deed("plant", "quarreltree", "Pquarrel", 640, "pine"), when=open_for("k2") >= "20s", until=done("k2"), again="20s")
