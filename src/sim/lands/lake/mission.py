# The story of land 6, row by row as in docs/kampagne/heimkehr/v2/drehbuch.md; its lines stand in docs/kampagne/texte.md (l6.…).
# deed("…") are deeds of this land, written in index.js.


def post(who, spot, quest_id=None):
    """A guest returns to the place when he has strayed; with a quest only as long as it is open."""
    event("post_" + who, all_of(not held("who:" + who), far("who:" + who, spot) > 6), deed("post", who, spot), again="15s",
          when=open_for(quest_id) >= 0 if quest_id else None, until=done(quest_id) if quest_id else None)


objective("goal", all_of(gone("mirror"), gone("moon"), gone("reed"), gone("mist"), gone("fly")), deed("farewell"), win(), at="moon")

event("e1", look_at("Plake"), say("l6.command"), when=after("3m"))
event("e2", deed("boats", "tezca", "town"), look_at("Pash"), when=after("24m"))
# A long wave runs across the lake before anybody has landed; it tears the ferry off its landing in the north
event("wave", deed("swell"), when=since("e2") >= "8s")
# The first wonder ever pays by itself (AIMS in data/tribute.js)
event("e3g", count("built", building="siren") >= 1)
event("e3b", count("built", building="earthquake") >= 1)
event("e4", any_of(gone("mirror"), gone("moon")))
# Moonpier was defended by the player: who owned it when the attack came, then what is between the two of them, once. Her guards come to the landing in any case,
# and as long as the town is hers twelve archers fight along for a while
event("e5", deed("thanks", "moon", 25), when=all_of(done("repelled"), not done("defended")))
event("defended", when=all_of(done("repelled2"), not done("e5")))
event("helped", any_of(since("e5") >= "3s", since("defended") >= "3s"))
event("aid", flag("petal") == 1, when=done("helped"))
event("diverted", flag("diverted") == 1, when=done("helped"))
event("escort", all_of(flag("petal") == 0, flag("diverted") == 0), when=done("helped"))
event("guards", deed("guards", "Pguard1", "Pguard2", "Pguard3", "Pguard4", "Pferry2"), when=done("helped"))
event("archers", all_of(owner("moon", "ioshi") == 1, people("moon") >= 20), truce("ioshi", "8m"), deed("aid", "moon", 12), when=done("helped"))
event("aided", deed("disarm", "moon"), when=since("archers") >= "8m")

# ---------- two plans, twelve soldiers, a boat, a well ----------
# Neither plan is good or evil. What somebody does with the wonder later counts by itself
quest("q1", spawn("relic:plan_a", "Pplan"), spawn("relic:plan_b", "Pplan2"), when=after("4m"),
      good=way(near("relic:plan_a", "altar", 12) == 1, give_tribute(40000), unlock_miracle("siren"), remove("relic:plan_b"), at="relic:plan_a", to="altar", neutral=True),
      evil=way(near("relic:plan_b", "altar", 12) == 1, give_tribute(40000), unlock_miracle("earthquake"), remove("relic:plan_a"), at="relic:plan_b", to="altar", neutral=True))
post("anju", "Pplan", "q1")
post("rako", "Pplan", "q1")

# Taken in, sold, sent away or forgotten. Sold are they once the falcon is in the air with their names; it waits only while Ioshi has a town, and until then the
# list can be taken away again. They are led off when the three minutes are over (Bo says it then, not when the bird flies), or at the farewell
quest("q2", deed("deserters", "moon", "Pbo", 11, "4m"), spawn("relic:names", "Pnames"), when=all_of(after("18m"), not done("reunion")), until=any_of(done("back"), done("declined")),
      good=way(count("groupJoins", id="bo") >= 1, give_tribute(40000), add_alignment(6), add_favour("moon", 20), deed("moveIn"), at="Pbo"),
      evil=way(done("flown"), give_tribute(40000), add_alignment(-15), at="relic:names", to="Pfalcon"))
event("limit", when=open_for("q2") >= 0)
event("falcon", any_of(owner("mirror", "ioshi") == 1, owner("moon", "ioshi") == 1), say("l6.reward", of="q2"), when=open_for("q2") >= "3s", until=done("q2"))
event("empty", any_of(done("q2.g"), done("back"), done("declined"), all_of(owner("mirror", "ioshi") == 0, owner("moon", "ioshi") == 0)), when=done("falcon"), until=done("flown"))
event("flown", lasting(near("relic:names", "Pfalcon", 3) == 1, "3s"), deed("sold"), remove("relic:names"), when=all_of(done("falcon"), open_for("q2") >= 0), until=any_of(done("empty"), done("q2")))
event("declined", count("groupRefused", id="bo") >= 1, deed("depart", "Pfield"), when=open_for("q2") >= 0, until=done("q2"))
event("back", since("limit") >= "3m", deed("depart", "Pfield"), when=open_for("q2") >= 0, until=done("q2"))
event("patrol", deed("extra", "patrol1", 34, 0, "stand", "Ppatrol1", "Pbo"), deed("extra", "patrol2", 29, 0, "stand", "Ppatrol2", "Pbo"), deed("guard", "patrol1"), deed("guard", "patrol2"),
      deed("walk", "patrol1", "stand", "Pbo1", "Pbo"), deed("walk", "patrol2", "stand", "Pbo2", "Pbo"), when=all_of(done("flown"), since("limit") >= "160s"))
event("arrest", say("l6.q2.b"), when=all_of(done("flown"), since("limit") >= "3m"))
event("led", deed("depart", "Ppatrol1"), deed("walk", "patrol1", "stand", "Ppatrol1", "moon"), deed("walk", "patrol2", "stand", "Ppatrol2", "moon"), when=since("arrest") >= "6s")
event("left", remove("relic:names"), deed("departed"), deed("leave", "patrol1"), deed("leave", "patrol2"), when=any_of(since("led") >= "40s", since("back") >= "40s", since("declined") >= "40s"))
event("list", remove("relic:names"), when=since("q2.g") >= "10s")

# The ferry lies in the north with Nuri and the children, their parents wait in the south. Not for the hand before it has come adrift
event("ferry", spawn("relic:boat", "Pboat2"), deed("moor", "relic:boat", 1),
      deed("extra", "ferry1", 8, 1, "wave", "Pnorth1", "Pferry1"), deed("extra", "ferry2", 6, 0, "stand", "Pnorth2", "Pferry1"), deed("extra", "ferry3", 9, 0, "wave", "Pnorth3", "Pferry1"), deed("extra", "ferry4", 5, 1, "stand", "Pnorth4", "Pferry1"),
      deed("extra", "parent1", 34, 1, "wave", "Psouth1", "Pferry2"), deed("extra", "parent2", 38, 0, "stand", "Psouth2", "Pferry2"), deed("extra", "parent3", 31, 1, "stand", "Psouth3", "Pferry2"),
      when=all_of(after("1s"), open_for("q3") < 0, not done("q3")))
event("loose", deed("sail", "relic:boat", 260, "Pdrift1", "Pdrift2", "Pdrift3", "Pboat1"), when=since("wave") >= "5s")
event("adrift", near("relic:boat", "Pboat1", 0) == 1, when=done("loose"))
quest("q3", deed("moor", "relic:boat", 0), when=all_of(after("24m"), done("adrift")),
      good=way(done("aboard"), give_tribute(40000), add_alignment(5), add_favour("fly", 30), add_favour("mirror", 10), at="relic:boat", to="Pferry2"))
event("post_nuri", all_of(not held("who:nuri"), far("who:nuri", "Pferry2") > 6, not done("aboard")), deed("post", "nuri", "Pferry2"), again="15s")
# Set down beside her: back into the water, Mira calls across, all of them get on board, then along the western shore, where it is calm
event("cover", near("relic:boat", "Pferry2", 10) == 1, deed("moor", "relic:boat", 1), deed("sail", "relic:boat", 400, "Pboat2"), when=open_for("q3") >= 0)
event("aboard", all_of(near("relic:boat", "Pboat2", 0) == 1, any_of(heard("l6.cover"), since("cover") >= "4s")), deed("embark", "relic:boat", "nuri", "ferry1", "ferry2", "ferry3", "ferry4"), when=done("cover"))
event("cross", deed("sail", "relic:boat", 280, "Pwest1", "Pwest2", "Pwest3", "Pwest4", "Pwest5", "Pwest6", "Pboat1"), when=since("aboard") >= "4s")
event("reunion", near("relic:boat", "Pboat1", 0) == 1, deed("ashore", "relic:boat", "Pferry1"), deed("turn", "ferry1", "romp", "Psouth1", "Pferry1"), deed("turn", "ferry2", "romp", "Psouth2", "Pferry1"),
      deed("turn", "ferry3", "romp", "Psouth3", "Psouth1"), deed("turn", "ferry4", "romp", "Pferry1", "Psouth2"), when=done("cross"))

# On foot with Mira when the shore is free again; the farewell says it (index.js)
event("path1", time() < 0)
event("path2", time() < 0)

quest("q4", when=after("34m"),
      good=way(any_of(count("miracle", type="water", at="Pcount", r=30) >= 1, count("miracleHit", type="water", at="Pcount", r=30) >= 1),
               give_tribute(50000), add_alignment(5), add_favour("moon", 15), add_favour("reed", 15), at="Pcount"))
event("buckets", deed("extra", "bucket1", 36, 1, "stand", "Pbucket1", "Pcount"), deed("extra", "bucket2", 11, 0, "stand", "Pbucket2", "Pcount"), when=open_for("q4") >= 0)
event("homewards", deed("walk", "bucket1", "stand", "reed"), deed("walk", "bucket2", "romp", "reed"), when=since("q4.g") >= "10s")
post("umi", "Pcount")

# ---------- Ioshi: the same splendour, less joy ----------
event("grow1", all_of(owner("mirror", "ioshi") == 1, people("mirror") >= 30), deed("shine", "mirror", 25), when=after("1m"), until=after("70m"), again="1m")
event("grow2", all_of(owner("moon", "ioshi") == 1, people("moon") >= 30), deed("shine", "moon", 25), when=after("1m"), until=after("70m"), again="1m")
event("arena", deed("raise", "ioshi", "mirror", "baths", -10, 34, 2048), when=after("40m"))
event("woo", deed("beast", "ioshi", "mist", 24), when=after("15m"))
event("mist", all_of(not gone("mist"), favour("mist") < 10, people("mist") >= 14), deed("defect", "mist", "ioshi"), when=after("35m"), until=after("36m"))
event("lion", deed("beast", "ioshi", "Plion"), when=after("36m"))
event("anger", gone("mist"), deed("plunder", "moon", "town", 25, "bow"), when=done("mist"))
event("anger2", all_of(gone("mirror"), owner("moon", "ioshi") == 1), deed("plunder", "moon", "town", 30, "sword"))
# Nobody wants to be the last who puts out the lanterns
# Whoever has sold the deserters is feared in the town by the mirror: there they lose heart sooner, so that the evil way takes no longer than the good one
event("few1", any_of(people("mirror") <= 20, all_of(done("q2.b"), people("mirror") <= 40)), deed("weary", "mirror", 50))
event("flight", people("mirror") <= 34, plead("mirror", 14), when=done("q2.b"))
event("few2", people("moon") <= 30, deed("weary", "moon", 50))
event("arms", all_of(people("moon") <= 30, prosperity("town") >= threshold("moon")), deed("disarm", "moon"))

# ---------- the envoys ----------
event("boats2", deed("boats", "tezca", "moon"), when=after("32m"), again="16m")
event("boats3", deed("boats", "tezca", "town"), when=after("40m"), again="16m")
event("pause", owner("moon", "ioshi") == 1, truce("ioshi", "3m"), when=after("49m"), again="16m")
event("shore", deed("landing", "tezca", "moon", "repelled", "repelled2"), when=after("24m"), again="2s")
# Only the landing itself finishes one of these: Moonpier was hers, or the player's
event("repelled", time() < 0)
event("repelled2", time() < 0)

event("joke1", count("rest", kind="rock", flew=120, start=("Plake", 118), at="Plake", r=118) >= 1)
# Bo and his people march round the square in the evening, the creature after them. At the halt it stands a step too far on: only then he says something
event("muster", all_of(night(), near("creature", "town", 45) == 1, near("who:bo", "town", 60) == 1, not attacked()), look_at("town"), when=done("q2.g"))
event("parade", deed("parade"), when=all_of(done("muster"), since("muster") <= "24s"), again="3s")
event("halt", deed("halt"), when=since("muster") >= "25s")
event("joke2", when=since("halt") >= "3s")

# ---------- small hidden things ----------
event("light", lasting(all_of(watching("Pwaiter"), near("relic:lantern2", "Plight1", 4) == 1), "2s"), when=open_for("k2") >= 0, until=done("k2"))
trifle("k1", spawn("relic:hen1", "Phen1"), spawn("relic:hen2", "Phen2"), spawn("relic:hen3", "Phen3"), spawn("relic:hen4", "Phen4"), spawn("relic:hen5", "Phen5"), deed("extra", "seeker", 7, 1, "stand", "Phengirl", "Phens"),
       good=way(all_of(near("relic:hen5", "Phens", 9) == 1, near("relic:hen1", "Phens", 9) == 1, near("relic:hen2", "Phens", 9) == 1,
                       near("relic:hen3", "Phens", 9) == 1, near("relic:hen4", "Phens", 9) == 1), give_tribute(2500), add_alignment(1), at="Phens"),
       evil=way(any_of(all_of(there("relic:hen1"), far("relic:hen1", "Phens") >= 16), all_of(there("relic:hen2"), far("relic:hen2", "Phens") >= 16),
                       all_of(there("relic:hen3"), far("relic:hen3", "Phens") >= 16), all_of(there("relic:hen4"), far("relic:hen4", "Phens") >= 16)), give_tribute(2500), add_alignment(-1), deed("turn", "seeker", "seek", "Phen5", "Phens", "Phengirl"), at="Phens"))

trifle("k2", spawn("relic:lantern", "Pgrass"), spawn("relic:lantern2", "Plight1"), deed("mount", "relic:lantern2", "Plight1", 172, "none", 1), deed("extra", "waiter", 61, 0, "stand", "Pwaiter", "Plight2"),
       good=way(since("k2_lit") >= 0, give_tribute(2500), add_alignment(1), deed("turn", "waiter", "wave", "Pwaiter", "Plight2"), deed("extra", "waitwife", 57, 1, "wave", "Pwife", "Plight1"), at="Plight2"),
       evil=way(all_of(there("relic:lantern2"), far("relic:lantern2", "Plight1") >= 8), give_tribute(2500), add_alignment(-1), deed("stage", "relic:lantern2", 0), deed("turn", "waiter", "wave", "Pwaiter", "Plight2"), at="Plight1"))
event("k2_hang", near("relic:lantern", "Plight2", 4) == 1, deed("mount", "relic:lantern", "Plight2", 172, "k2_lit", 1), again=0.1)
event("k2_hang2", near("relic:lantern2", "Plight1", 4) == 1, deed("mount", "relic:lantern2", "Plight1", 172, "none", 1), again=0.1)
event("k2_lit", time() < 0)
