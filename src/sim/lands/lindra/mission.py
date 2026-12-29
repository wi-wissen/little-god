# The story of land 8, row by row as in docs/kampagne/land-8.md; its lines stand in docs/kampagne/texte.md (l8.…).
# deed("…") are deeds of this land, written in index.js and ../tezca.js.

# Whoever takes the last town goes up to the mountain: nobody asks for anything on the way there. After the ending there is time again.
free = any_of(since("goal") < 0, done("last"))

objective("goal", all_of(gone("gate"), gone("ash"), gone("forge")), win(), deed("peace"), at="forge")

# All six boulders. The last one that is lifted may still be on its way somewhere, so the free square waits a moment
quest("q1", deed("figure", "oda", "Pslab", 86), deed("figure", "mira", "Pstep", 27), when=all_of(after("12m"), free),
      good=way(lasting(all_of(near("rock", "Pmarket", 14) == 0, held("rock") == 0), "3s"), give_tribute(50000), add_alignment(5), add_favour("gate", 20), add_favour("forge", 20), deed("show", "paving", "Pmarket"), at="Pmarket"))
event("crouch", deed("pose", "oda", "Pslab"), deed("pose", "mira", "Pstep"), when=all_of(done("q1"), since("q1") < "40s"), again="1s")
event("homewards", deed("home", "mira"), deed("home", "oda", "q4"), when=since("q1") >= "40s")

# Outwards the stone is a weapon only against a hostile town whose wall still stands
quest("q2", spawn("relic:keystone", "Pkey"), deed("quake", 1), look_at("Pkey"), when=all_of(gone("gate"), since("goal") < 0), until=done("room"),
      good=way(lasting(all_of(held("relic:keystone") == 1, near("hand", "Pkey", 3) == 1), "20s"),
               give_tribute(50000), add_alignment(6), truce("tezca", "5m"), deed("still", "5m"), add_favour("forge", 35), deed("show", "asleep", "Pkey"), at="Pkey"),
      evil=way(far("relic:keystone", "Pkey") >= 15,
               give_tribute(50000), add_alignment(-15), deed("quake", 3), deed("lava", "forge"), damage("forge", ["strongWall", "gate"], 50), add_fear("forge", 35), at="Pkey",
               when=all_of(gone("forge") == 0, built("forge", "gate") >= 1)))

quest("q3", deed("figure", "teo", "Pladder", 78), spawn("relic:ladder", "Pladder"), when=all_of(after("35m"), free),
      good=way(all_of(near("relic:ladder", "who:oda", 10) == 1, near("who:teo", "who:oda", 12) == 1),
               give_tribute(50000), add_alignment(5), add_favour("ash", 25), add_favour("forge", 20), at="who:oda"))
event("teo", when=done("q3.g"))
event("rung1", when=done("teo"))
event("rung2", when=done("rung1"))
event("rung3", when=done("rung2"))

quest("q4", deed("figure", "oda", "Pdoor", 86), deed("watch"), when=all_of(done("e4"), free),
      # A home of the own town that stands there already counts as well, and nobody has to make up for one that Tezca smashed
      good=way(any_of(count("built", building="villa|house|hut|cottage|manor|highrise", god=0, at="Phouse", r=30) >= 1, built("town", "home", at="Phouse", r=30) >= 1), give_tribute(50000), add_alignment(5), add_favour("forge", 20), at="Phouse", when=done("door3")))
# Another family has lived there for a long time
event("door1", deed("extra", "doorkid", 7, 1, "wave", "Pstoop", "Pdoor"), deed("folk", "ash", "doorkid"), when=open_for("q4") >= 0)
event("door2", when=done("door1"))
event("door3", when=done("door2"))
event("plot", say("l8.q4.f", of="q4"), when=all_of(done("door3"), open_for("q4") >= 0, built("town", "home", at="Phouse", r=30) == 0))
event("doors", deed("turn", "doorkid", "romp", "Pstoop", "Phouse", "Pdoor"), when=done("q4.g"))

# ---------- the scribe at the altar: whoever pays goes first ----------
event("office", spawn("relic:desk", "Pdesk"), spawn("relic:casket", "Pcasket"), spawn("relic:barrow", "Pwait1"), deed("office"), deed("folk", "ash", "scribe", "trader", "barrowWoman", "asker1", "asker3"), when=all_of(any_of(gone("gate"), gone("ash"), gone("forge")), free))
quest("q5", deed("moor", "relic:casket", 0), when=all_of(since("office") >= "10s", free), until=any_of(done("served"), done("goal")),
      evil=way(count("setDown", relic="casket", at="Pdesk", r=2) >= 1, give_tribute(50000), add_alignment(-10), set_flag("kasse"), deed("till"), at="relic:casket", to="Pdesk"))
event("queue", when=open_for("q5") >= 0)
event("line", deed("line"), when=all_of(done("queue"), since("goal") < 0), again="1s")
event("next", when=since("q5.b") >= "3s")
event("dismissed", when=done("next"))
event("served", time() < 0)

# With the last words of the arrival: Mira has set foot on the mole, and in the rock beside it a door is shut with three bolts
event("e1", deed("show", "firstStep", "Pmole"), when=after("1s"))
event("bolts", when=all_of(done("e1"), since("e1") < "20s"))
event("towns", when=done("bolts"))
# The bottle for Gran, if it has come this far: read once, right after that
event("letter", since("e1") >= "4s", say("l8.letter2"), say("l8.letter3"), set_flag("letterRead"), when=all_of(done("towns"), flag("letterSafe") >= 1, flag("letterRead") == 0))
event("first", deed("wave", 1), when=after("9m"))
# Tezca speaks of his guard once it really comes out of Sootgate
event("e2", all_of(raids() >= 1, gone("gate") == 0))
event("waves", deed("wave", 0), when=after("16m"), again="7m")
event("e3", any_of(gone("gate") == 0, gone("ash") == 0, gone("forge") == 0), when=after("30m"))
event("deal", deed("offer"), when=done("e3"), again="5s")
event("breach", count("damaged", by=0, town="gate|ash|forge") + count("hurt", by=0, town="gate|ash|forge") >= 1, deed("breach"), when=done("e3"), again="1s")
event("e4", gone("ash"), give_tribute(150000, "bronze"), deed("outpost"), at="ash")
# Without the store the hand no longer reaches the house: as long as Oda waits there is a new one every minute
event("store", deed("outpost"), when=all_of(since("q4") < 0, open_for("q4") >= "60s"), until=done("q4"), again="60s")
# What a town brings, also the last one; what is said about it only while there is another one to win
event("gate_won", gone("gate"), give_tribute(150000, "bronze"), spawn("relic:keystone", "Pkey"), at="gate")
event("forge_won", gone("forge"), give_tribute(150000, "bronze"), at="forge")
event("e6", all_of(gone("gate"), since("goal") < 0), at="gate")
event("e7", all_of(gone("forge"), since("goal") < 0), look_at("Pkey"), at="forge")
# Two of the three: from now on the mountain shakes, and rests as long as somebody has eased it for him
event("second", any_of(all_of(gone("gate"), gone("ash")), all_of(gone("gate"), gone("forge")), all_of(gone("ash"), gone("forge"))))
event("tremble", deed("tremble"), when=since("second") >= "20s", again="5m")
event("shook", time() < 0)
event("e5", when=done("shook"))
# Whoever took a suburb by the sword is believed to come up here as well: in time the pride of the forge breaks. Beauty alone has to outshine all of it
event("shaken", all_of(gone("gate"), gone("ash"), any_of(owner("gate", "0") == 1, owner("ash", "0") == 1)), deed("weary", "forge", 70), when=after("45m"))
# The stone goes back to where it belongs once the lava has run
event("back", since("q2.b") >= "90s", remove("relic:keystone"), spawn("relic:keystone", "Pkey"), when=done("q2.b"), until=done("room"))

event("joke1", deed("figure", "grit", "Pridge", 55), when=all_of(flag("grit") == 1, after("4m")))
event("joke2", deed("show", "buttercup", "Pmole"), when=all_of(any_of(flag("friend") == 1, flag("vassal") == 1), after("6m")))

# The closing scene: the door is open, and how the player has lived so far is written down in this moment. The stone sits in its cleft, the mountain is quiet, and the table of the first beach stands on the threshold. To put it beside
# Tezca is the last thing to do, by hand, and nothing hurries. Lost at sea it comes back to where it stood last.
event("room", deed("record"), deed("hush"), spawn("relic:table", "Pentry8"), deed("threshold"), deed("extra", "ixa", 37, 1, "wave", "Pwave8", "Pgate8"), deed("folk", "ash", "ixa"), deed("figure", "oda", "Phorn", 86), deed("wait", "oda", "Phorn", "20s", 180), when=done("goal"))
# A moment later, so that everybody stands where the pictures look for them
event("horn", scene("end.0"), look_at("relic:table"), deed("show", "room", "Ptable8"), when=all_of(since("room") >= "1s", since("room") < "20s"))
objective("last", in_turn(held("relic:table") == 1, count("setDown", relic="table", at="Ptable8", r=3) >= 1), deed("verdict"), ending(), deed("reign"), deed("show", "ending", "Ptable8"), when=done("room"), at="Ptable8")
event("glance", since("room") >= "60s", look_at("relic:table"), look_at("Ptable8"), when=done("room"), until=done("last"))
event("table", deed("table"), when=done("room"), again="1s")

# What goes on in the background: Ioshi's petals, guests at their place, whoever packs has no children, the wolf at home, what is lost he lets go
event("petals", deed("petals"), when=flag("petal") == 1, again="10s")
event("posts", deed("posts"), again="1s")
event("packing", deed("packing"), again="10s")
event("keeper", deed("keeper"), again="1s")
event("letgo", deed("letGo"), when=any_of(done("e4"), done("gate_won")), again="5s")

# ---------- small hidden things ----------
trifle("k1", spawn("relic:swing", "Pswing"), deed("extra", "swinger", 8, 1, "sit", "Pchild1", "Pswing"), deed("extra", "swinger2", 6, 0, "sit", "Pchild2", "Pswing"),
       good=way(since("k1_soft") >= 0, give_tribute(2500), add_alignment(1), deed("turn", "swinger", "romp", "Pswing", "Pchild1", "Pchild2"), deed("turn", "swinger2", "romp", "Pchild1", "Pswing", "Pchild2"), at="Pswing"),
       evil=way(since("k1_round") >= 0, give_tribute(2500), add_alignment(-1), deed("turn", "swinger", "stand", "Pchild1", "Pswing"), deed("turn", "swinger2", "stand", "Pchild2", "Pswing"), at="Pswing"))
event("k1_back", time() >= 0, deed("swing", "relic:swing", "Pswing", 62, "k1_soft", "k1_round"), when=after("1s"), again=0.1)
event("k1_soft", time() < 0)
event("k1_round", time() < 0)

trifle("k2", spawn("relic:skiff", "Pwalk1"), deed("extra", "skipper", 44, 0, "stroll", "Pwalk1", "Pwalk2", "Pwalk3", "Pwalk4"), deed("load", "relic:skiff", "skipper"),
       good=way(all_of(count("setDown", kind="relic", at="Pwalk1", r=90) + count("setDown", who="skipper") + count("rest", kind="relic", at="Pwalk1", r=90) >= 1, there("relic:skiff"), there("who:skipper"), far("relic:skiff", "who:skipper") >= 5),
                give_tribute(2500), add_alignment(1), deed("stage", "relic:skiff", 1), deed("turn", "skipper", "sit"), at="relic:skiff"),
       evil=way(since("k2_blind") >= 0, give_tribute(2500), add_alignment(-1), at="who:skipper"))
event("k2_load", count("setDown", kind="relic", at="who:skipper", r=6) >= 1, deed("load", "relic:skiff", "skipper", "k2_blind"), until=done("k2"), again=0.1)
event("k2_blind", time() < 0)
