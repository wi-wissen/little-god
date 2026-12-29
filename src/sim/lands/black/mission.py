# The story of land 7, row by row as in docs/kampagne/land-7.md; its lines stand in docs/kampagne/texte.md (l7.…).
# deed("…") are deeds of this land, written in index.js and ../tezca.js.

VENTS = ["Pvent1", "Pvent2", "Pvent3", "Pvent4", "Pvent5"]

# ---------- the landing ----------
# Not in a game that was saved before all this was there
event("ashore", *[deed("extra", f"kid{i + 1}", 5 + i, i % 2, "stand", f"Pkid{i + 1}", "town") for i in range(3)], deed("extra", "stumbler", 6, 0, "stand", "Pfall", "town"), deed("extra", "sooty", 36, 1, "stand", "Pwall", "Pfall"),
      deed("extra", "sentry", 33, 0, "stand", "Pwatchman", "Pcrater"), deed("guard", "sentry"), deed("folk", "ash", "stumbler", "sooty", "sentry"), deed("figure", "ixa", "Pwatchman", 34), deed("wait", "mira", "Pflank", "34s"), deed("come", "Pflank"), when=time() < "1m")
event("trip", deed("turn", "stumbler", "hide"), deed("walk", "sooty", "stand", "Pfall"), when=all_of(done("ashore"), any_of(heard("l7.in1"), after("7s"))))
event("rescue", deed("walk", "stumbler", "hide", "Pwall"), deed("walk", "sooty", "hide", "Pwall"), when=since("trip") >= "7s")
event("tunnel", deed("runs", "ixa", "Pixa"), when=all_of(done("ashore"), any_of(heard("l7.in4"), after("22s"))))
# As behind the dune, only that by now there is room for all of them at its side
event("flank", deed("beside", "mira"), when=all_of(done("ashore"), any_of(heard("l7.in2"), after("16s"))))
event("toboats", *[deed("walk", f"kid{i + 1}", "sit", f"Pashore{i + 1}") for i in range(3)], when=all_of(done("ashore"), any_of(heard("l7.in5"), after("32s"))))
event("safe", *[deed("turn", f"kid{i + 1}", "romp", *[f"Pashore{(i + k) % 3 + 1}" for k in range(3)]) for i in range(3)], deed("turn", "stumbler", "romp", "Pfall", "Pashore1", "Pwall"), when=all_of(done("ashore"), done("hold")))

# Kolm brings his message before anything else is said about the town: if it is the last one, it still comes before the farewell
event("e6", gone("slag"))
event("oda_asks", say("l7.name"), when=done("e6"))

objective("hold", any_of(after("20m"), gone("slag"), gone("ember")), give_tribute(20000, "bronze"), at="Pgate")
objective("goal", all_of(done("hold"), gone("slag"), gone("ember")), win(), deed("peace"), deed("show", "out"), deed("beside", "mira"), look_at("who:mira"), at="slag")

# Only against a hostile town whose wall still stands the fifth vent is a weapon; the workers below it are seen then
quest("q1", deed("figure", "ixa", "Pixa", 34), when=after("8m"),
      good=way(all_of([near("rock", vent, 5) >= 1 for vent in VENTS]),
               give_tribute(50000), add_alignment(5), deed("calm", "15m"), add_favour("ember", 15), add_favour("cold", 15), at="Pvent1"),
      evil=way(lasting(near("rock", "Pvent5", 5) == 0, "10s"),
               give_tribute(50000), add_alignment(-12), deed("quake", 3), deed("lava", "north"), add_fear("ember", 30), damage("ember", ["strongWall", "gate"], 30), at="Pvent5",
               when=all_of(gone("ember") == 0, built("ember", "gate") >= 1)))

# Both are fair in a war: no way of it says anything about who does it
quest("q2", spawn("relic:pillows", "Pbox"), when=all_of(after("14m"), gone("ember") == 0), until=gone("ember"),
      good=way(near("relic:pillows", "ember", 50) == 1,
               give_tribute(50000), truce("tezca", "3m"), deed("hush", "3m"), add_favour("ember", 20), deed("show", "slumber", "ember"), at="relic:pillows", neutral=True),
      evil=way(near("relic:pillows", "town", 22) == 1, give_tribute(50000), deed("rested", 200), neutral=True))

quest("q3", deed("figure", "sefa", "Pwarden", 52), spawn("relic:bowl", "Pbowl"), deed("moor", "relic:bowl", 1), when=all_of(any_of(after("22m"), count("groupComes", god="*", town="cold") >= 1), people("cold") >= 1),
      good=way(any_of(count("miracleHit", type="water", at="Pgarden", r=15) >= 1, count("watered", at="Pgarden", r=15) >= 1),
               give_tribute(50000), add_alignment(5), add_favour("cold", 30), deed("enrich", 250), at="Pgarden"))
# If a new day comes before they leave, there is one to eat
event("dusk", night(), when=since("q3.g") >= "20s")
event("dawn", night() == 0, deed("extra", "sefason", 9, 0, "wave", "Pson", "Pwarden"), deed("folk", "ash", "sefason"), when=done("dusk"))

# Bread from the own stores: every part of it counts
quest("q4", deed("figure", "pok", "Ppot", 58), deed("show", "greenSmoke", "Pcamp"), spawn("relic:pot", "Pcamp"), deed("moor", "relic:pot", 1),
      when=all_of(after("30m"), any_of(gone("slag") == 0, gone("ember") == 0)),
      good=way(near("food", "Pcamp", 12) >= 600, give_tribute(50000), add_alignment(5), delay_attack("tezca", "9m"), add_favour("slag", 30), at="Pcamp"))
event("column", *[deed("extra", f"row{i + 1}", 24 + 5 * i, i % 2, "stand", f"Prow{i + 1}", "Pwatch") for i in range(6)], *[deed("guard", f"row{i + 1}") for i in range(6)], deed("folk", "ash", *[f"row{i + 1}" for i in range(6)]), when=open_for("q4") >= 0)
event("lunch", deed("lunch", 300, 600, "Pcamp"), when=open_for("q4") >= 0, until=done("q4"), again="10s")
event("table", *[deed("turn", f"row{i + 1}", "sit", f"Prow{i + 1}", f"Prow{i % 2 + 5 - 4 * (i // 4)}") for i in range(6)], when=since("q4.g") >= "2s")

# ---------- the last seat: a boat takes people away from the village ----------
event("evac", spawn("relic:evac", "Psea"), deed("moor", "relic:evac", 1), spawn("relic:chest", "Pchest"), deed("moor", "relic:chest", 1), spawn("relic:handcart", "Pcart"), deed("moor", "relic:handcart", 1), deed("face", "relic:handcart", 45),
      deed("extra", "boatwoman", 41, 1, "sit", "Psea"), deed("embark", "relic:evac", "boatwoman"),
      deed("extra", "oreMaster", 55, 0, "stand", "Pmaster", "Pchest"), deed("extra", "carter", 30, 0, "stand", "Pcarter", "Pcart"),
      deed("extra", "guest1", 33, 1, "stand", "Psteps", "Pboat"), deed("extra", "guest2", 8, 0, "stand", "Psteps", "Pboat"),
      deed("extra", "oldwoman", 71, 1, "stand", "Psteps", "Pboat"), deed("extra", "oldman", 74, 0, "stand", "Psteps", "Pboat"),
      deed("folk", "ash", "boatwoman", "oreMaster", "carter", "guest1", "guest2", "oldwoman", "oldman"),
      deed("sail", "relic:evac", 320, "Pboat"), when=after("15m"))
event("docked", near("relic:evac", "Pboat", 0) == 1, deed("embark", "relic:evac", "boatwoman", "guest1", "guest2", "oldwoman", "oldman"), when=done("evac"))
quest("q5", deed("moor", "relic:chest", 0), when=all_of(after("17m"), since("docked") >= "2s"), until=done("castoff"),
      evil=way(near("relic:chest", "relic:evac", 3) == 1,
               give_tribute(50000), add_alignment(-15), add_fear("cold", 20), deed("freight", "relic:evac", "relic:chest"), deed("getoff", "relic:evac", "Pcase", "oldwoman", "oldman"),
               at="relic:chest", to="relic:evac"))
event("seats", when=open_for("q5") >= 0)
event("offer", say("l7.ore", of="q5"), when=done("seats"))
# As long as the chest hangs above them, everybody aboard waves towards the quay
event("hail", held("relic:chest"), deed("hail", "relic:evac"), when=open_for("q5") >= 0, until=done("q5"), again="1s")
# It casts off: with the chest in it, or with everybody who sits in it
event("castoff", held("relic:chest") == 0, deed("sail", "relic:evac", 300, "Psea"), spawn("relic:chest", "Pchest"), deed("moor", "relic:chest", 1), when=open_for("q5") >= "6m")
event("loaded", deed("sail", "relic:evac", 300, "Psea"), deed("cart", "relic:handcart", "carter"), when=since("q5.b") >= "9s")
event("offshore", near("relic:evac", "Psea", 0) == 1, deed("sink", "relic:evac"), when=any_of(done("castoff"), done("loaded")))
event("cargo", time() < 0)
event("arriving", deed("arriving", "relic:handcart", "cargo"), when=all_of(since("loaded") >= 0, since("cargo") < 0), again="1s")
event("delivered", give("town", "ore", 3000), deed("stage", "relic:handcart", 1), when=any_of(done("cargo"), since("loaded") >= "6m"))
# Nobody comes for them that day: the night in the shed of the fishermen
event("shed", night(), deed("walk", "oldwoman", "sit", "Pshed", "Psteps"), deed("walk", "oldman", "stand", "Pshed", "Psteps"), when=since("q5.b") >= "1m")

# Tezca: five waves, then every nine minutes; the first one at 3m, announced a minute before
event("e1", deed("wave", 1), when=after("2m"))
event("w2", deed("wave", 2), when=after("6m"))
event("w3", deed("wave", 3), when=after("10m"))
event("w4", deed("wave", 4), when=after("14m"))
event("w5", deed("wave", 5), when=after("18m"))
event("feint", deed("feint"), when=after("27m"))
# The deed says it itself: whoever is at peace just now hears of no attack that does not come
event("feinted", time() < 0)
event("e4", when=done("feinted"))
event("strike", since("feint") >= "1m", deed("strike"), when=done("feint"))
event("waves", deed("wave", 0), when=since("feint") >= "9m", again="9m")

event("e2", count("lava") >= 1, look_at("Pcrater"), deed("show", "waterHint"))
# Twenty minutes held and both of them still his; or one of them is won before that, and the other one is not
event("e3", deed("show", "gate", "Pgate"), when=all_of(after("20m"), gone("slag") == 0, gone("ember") == 0))
event("early", deed("show", "gate", "Pgate"), when=all_of(time() < "20m", gone("slag") + gone("ember") == 1))
# Ixa has counted: only if the mountain shook with each of the first four
event("counted", deed("counted"), when=since("w4") >= "2m")
event("four", time() < 0)
event("e5", when=done("four"))
event("e7", count("ashLong") >= 1)
event("prowl", deed("prowl"), when=after("36m"), again="5s")
# Later at the herd: whoever counts now finds none missing. He brings two that had strayed; only then the soldier has seen what the wolf is doing
event("herd", deed("strays", "Pstray1", "Pstray2"), deed("extra", "shepherd", 29, 0, "stand", "Pwatch", "Pherd"), deed("guard", "shepherd"), when=after("36m"))
event("joke1", near("creature:tezca", "Pherd", 45) == 1, when=after("36m"), until=after("40m"))
event("wolf", when=done("joke1"))
event("gather", deed("gather", "Pherd"), when=all_of(since("wolf") >= "2s", since("wolf2") < 0), again="3s")
event("wolf2", near("tag:stray1", "Pherd", 24) + near("tag:stray2", "Pherd", 24) >= 2, when=since("wolf") >= "3s")
event("joke2", lasting(all_of(near("creature", "Pcrater", 30) == 1, night()), "30s"), deed("show", "blankets", "Pcrater"))

# What goes on in the background: guests keep to their place, whoever packs has no children, what is lost he lets go
event("posts", deed("posts"), again="1s")
event("packing", deed("packing"), again="10s")
event("letgo", deed("letGo"), when=done("e6"), again="5s")
event("tired", since("q2.b") >= "10m", deed("rested", 0), when=done("q2.b"))

# What the general calls through the wall of his tent, once somebody comes near and has not chosen yet
event("cat", lasting(watching("Pcat"), "2s"), when=after("5s"), until=done("k1"))

# ---------- small hidden things ----------
trifle("k1", spawn("relic:cat", "Pcat"), spawn("relic:fish", "Pfish"), deed("extra", "catman", 26, 0, "stand", "Pguard", "Ptent"), deed("guard", "catman"),
       good=way(all_of(near("relic:fish", "relic:cat", 4) == 1, near("relic:cat", "Pcat", 5) == 1), give_tribute(2500), add_alignment(1), deed("stage", "relic:cat", 1), at="Pcat"),
       evil=way(since("k1_tent") >= 0, give_tribute(2500), add_alignment(-1), at="Ptent"))
event("k1_climb", near("relic:cat", "Ptent", 4) == 1, deed("mount", "relic:cat", "Ptent", 292, "k1_tent"), again=0.1)
event("k1_tent", time() < 0)

# Held over the glow it boils at last; dropped, it is gone
trifle("k2", spawn("relic:kettle", "Pkettle"), deed("extra", "teatime", 68, 1, "sit", "Ptea", "Pglow"),
       good=way(lasting(all_of(held("relic:kettle"), near("hand", "Pglow", 5) == 1), "2s"), give_tribute(2500), add_alignment(1), deed("stage", "relic:kettle", 1), at="Pglow"),
       evil=way(near("relic:kettle", "Pglow", 3) == 1, give_tribute(2500), add_alignment(-1), remove("relic:kettle"), deed("turn", "teatime", "stand", "Ptea", "Pglow"), at="Pglow"))
