# The story of land 3, row by row as in docs/kampagne/heimkehr/v2/drehbuch.md; its lines stand in docs/kampagne/texte.md (l3.…).

def later(id):
    """A row that only a deed can finish: its condition never comes true."""
    event(id, time() < 0)


objective("goal", gone("grim"), win(), at="grim")

quest("q1", when=after("5m"),
      good=way(near("rock", "Pecho", 18) == 0, give_tribute(20000), add_alignment(5), add_favour("grim", 20), set_flag("echo"), at="Pecho"))

# The mayor is a snowman, and he melts. A boundary stone lies nearby: big enough for the office, but only as his deputy
quest("q2", spawn("relic:snowman", "Pmayor"), spawn("relic:boundary", (176, 176)), when=all_of(any_of(after("10m"), count("groupComes", god="*", town="ice") >= 1), not gone("ice")), until=gone("ice"),
      good=way(near("relic:snowman", "Ppeak", 18) == 1, give_tribute(20000), add_alignment(5), add_favour("ice", 30), at="Pmayor", to="Ppeak"))

# A stone of its own lies ready: by then the town may have used up every other one. The clamp above the houses carries the rest of the wall:
# whoever pulls it has decided, and gets the trick when it lies at a building site of his own
quest("q3", spawn("rock", (347, 362), 900), spawn("relic:clamp", "Pclamp"), deed("hang", "relic:clamp", "Pclamp", 130), when=all_of(any_of(after("13m"), count("groupComes", god="*", town="murr") >= 1, people("murr") <= 16), not gone("murr"), not owner("murr", "hromm")),
      until=any_of(gone("murr"), owner("murr", "hromm")),
      good=way(lasting(near("rock", "Pwall", 6) >= 1, "1s"),
               give_tribute(20000), add_alignment(5), add_favour("murr", 25), deed("learn"), set_flag("grit"), at="Pwall"),
      evil=way(count("grabbed", relic="clamp") >= 1, give_tribute(20000), add_alignment(-10), add_fear("murr", 25), deed("collapse", "murr", "Pclamp"), at="relic:clamp", to="town"))
event("pattern", deed("deliver", "relic:clamp", "copied"), when=all_of(done("q3.b"), not done("copied")), again="1s")
later("copied")
# From now on part of the ore for walls comes back
event("thrift", count("built", building="wall", god=0) >= 1, deed("thrift"), when=any_of(done("q3.g"), done("copied")), again="1s")

# Ulf looks for his drum in the snow. Only whoever lifts it hears what it is good for, and it is no crime to know
event("drum", spawn("relic:drum", "Pecho"), when=all_of(raids() >= 2, not attacked(), not gone("grim")))
quest("q4", when=all_of(done("drum"), held("relic:drum") == 1, not gone("grim")), until=gone("grim"),
      evil=way(all_of(near("relic:drum", "Pguard", 10) == 1, not attacked()), give_tribute(20000), deed("unguarded", "grim", "Pfire", "2m"), at="relic:drum", to="Pguard", neutral=True))
event("lesson", say("l3.relief", of="q4"), say("l3.clever", of="q4"), when=open_for("q4") >= "4s", until=done("q4"))
event("alert", any_of(count("damaged", town="grim") >= 1, count("hurt", by=0, town="grim") >= 1), deed("alert", "grim"), when=done("q4"))

# The neighbour. Daylight only: "dawn" is done for the first minutes of every day. Whoever strokes the creature or carries Veit about has ordered nothing
event("dawn", night() == 0, when=night() == 1, again="255s")
quest("q5", deed("offer", "veit", 1), when=all_of(after("16m"), done("dawn"), night() == 0, near("who:veit", "Pmill", 40) == 1, near("who:miller", "Pmill", 20) == 1), until=done("settled"),
      evil=way(done("sacked"), give_tribute(20000), add_alignment(-15), give("town", "food", 1000), at="who:veit"))
event("haggle", say("l3.neighbour", of="q5"), say("l3.pardon", of="q5"), say("l3.debt", of="q5"), when=open_for("q5") >= "2s", until=done("q5"))
# It has learned that people are food, and that its god finds this right
event("watch", deed("bargain", "veit", "eaten", "bereft"), when=all_of(after("16m"), not done("eaten"), not done("bereft"), not done("settled")), again=0.5)
event("sacked", when=since("eaten") >= "6s")
later("eaten")
later("bereft")
event("taste", deed("relish", 20), when=done("eaten"))
# At sunset all twenty sacks go to him whom they belong to
event("settled", any_of(done("bereft"), all_of(night() == 1, not done("eaten"))), deed("offer", "veit", 0), when=any_of(open_for("q5") >= 0, done("bereft")), until=done("q5"))
# The next morning his wife knocks at the mill
event("widow", in_turn(night() == 1, night() == 0), deed("extra", "veitWife", 39, 1, "stand", "Phatch", "Pmiller"), when=done("q5.b"))
event("claim", when=since("widow") >= "6s")
event("handed", when=any_of(done("q5.b"), done("settled")))

# The first challenge waits as long as his vanguard does; he calls it out when the horn sounds and not before
event("march", deed("challenge", "grim", "town", 10, "sword"), when=after("14m"), until=done("e1"), again="1s")
event("e1", raids() >= 1)
# Paid once for the first raid that really came, not for one that was only announced
event("e2", all_of(in_turn(foes() >= 1, lasting(not attacked(), "10s")), count("destroyed", by="hromm", owner=0) == 0), give_tribute(5000, "bronze"), when=raids() >= 1, until=done("e7"))
# … and no praise when something of the town lies in ruins
event("e7", all_of(in_turn(foes() >= 1, lasting(not attacked(), "10s")), count("destroyed", by="hromm", owner=0) >= 1), give_tribute(5000, "bronze"), when=raids() >= 1, until=done("e2"))
event("e3", count("built", building="armoury", god=0) >= 1)
# Only a gate that still stands can be opened from inside, and only the one of Grimholt that was broken is his good gate
event("e4", all_of(prosperity("town") > threshold("grim"), built("grim", "gate") >= 1), deed("open"), when=after("1m"), until=done("e5"))
event("e5", count("destroyed", building="gate", at="Pgate", r=14) >= 1, until=done("e4"))
# Until the fifth minute nobody asks for anything: say where to begin
event("e6", built("town", "wall|armoury") == 0, when=after("2m"))
# He courts Murrdal while its people think little of you
event("court", prosperity("town") * 2 < threshold("murr"), deed("yield"), when=after("45m"), until=gone("murr"))
# The next warning after that calls the direction again, and the free valley answers; not together with e1, which has just said it
event("echo", all_of(count("warning", by="hromm") >= 1, near("rock", "Pecho", 18) == 0), react("l3.north"), react("l3.joke1"), when=all_of(done("q1.g"), since("e1") >= "5s"))
# Two in office: a child puts a cap on the stone. What the hand has just done is answered at once, not after everybody else
event("deputy", all_of(near("relic:snowman", "Pmayor", 5) == 1, any_of(near("relic:boundary", "Pmayor", 5) == 1, near("rock", "Pmayor", 5) >= 1)), deed("stage", "relic:boundary", 1), react("l3.joke2"), when=any_of(done("q2"), after("10m")))
# Ulf goes where his drum goes
event("ulf", all_of(not held("who:ulf"), far("who:ulf", "relic:drum") > 7), deed("post", "ulf", "relic:drum"), when=done("drum"), until=done("q4"), again="10s")

# ---------- what is seen of it; rows that begin with k9 leave the chances and numbers of the land as they are ----------
event("k9_boy", deed("extra", "boy", 11, 0, "stand", "Pout1", "town"))
# The relief warms itself at the fire. When the drum calls, the guards come down, and nobody is up there for a while
event("k9_relief", deed("extra", "relief1", 29, 0, "freeze", "Pfire1", "Pfire"), deed("extra", "relief2", 33, 0, "sit", "Pfire2", "Pfire"), deed("guard", "relief1"), deed("guard", "relief2"),
      deed("extra", "drumgirl", 10, 1, "stand", "Pgirl", "Pecho"), when=done("drum"))
event("k9_relieved", deed("turn", "relief1", "stroll", "Pguard", "Pfire1"), deed("turn", "relief2", "stroll", "Pguard2", "Pfire2"), when=since("q4.b") >= "2m")
# Veit has helped to unload and goes over to his house
event("k9_mill", deed("extra", "miller", 49, 0, "wave", "Pmiller", "Pveit"), deed("extra", "veit", 42, 0, "stroll", "Pveit", "Pyard"), when=after("5s"))
event("k9_farewell", deed("turn", "miller", "stand", "Pmiller", "Phatch"), when=any_of(done("eaten"), done("settled")))

# ---------- small hidden things ----------
trifle("k1", deed("extra", "dozer", 30, 0, "doze", "Pdozer", "Pcamp"), deed("guard", "dozer"),
       good=way(all_of(count("setDown", who="dozer") >= 1, near("who:dozer", "Pcamp", 5) == 1), give_tribute(1500), add_alignment(1), deed("turn", "dozer", "sit", "Pdozer", "Pcamp"), at="Pcamp"),
       evil=way(all_of(count("setDown", who="dozer") >= 1, any_of(near("who:dozer", "Pout1", 14) == 1, near("who:dozer", "Pout2", 16) == 1, near("who:dozer", "Pout3", 16) == 1)),
                give_tribute(1500), add_alignment(-1), at="Pout1"))
# The head of a snowman lies far up on the slope: carried down it is just right, on its own it comes down as well, only bigger
trifle("k2", spawn("relic:snowball", "Pball"), deed("extra", "roller", 8, 1, "stand", "Pkid1", "Pball"), deed("extra", "roller2", 7, 0, "stand", "Pkid2", "Pball"),
       good=way(since("k2_head") >= 0, give_tribute(1500), add_alignment(1), deed("turn", "roller", "romp", "Pkid2", "Pkid1"), deed("turn", "roller2", "romp", "Pkid1", "Pkid2"), at="Pbody"),
       evil=way(since("k2_big") >= 0, give_tribute(1500), add_alignment(-1), deed("turn", "roller", "romp", "Pkid2", "Pkid1"), deed("turn", "roller2", "romp", "Pkid1", "Pkid2"), at="Pbody"))
event("k2_roll", count("setDown", kind="relic", at="Pbody", r=45) + count("rest", kind="relic", at="Pbody", r=45) >= 1, deed("snow", "relic:snowball", "Pbody", 122, "k2_head", "k2_big"), again=0.1)
event("k2_stop", near("relic:snowball", "Pbody", 6) == 1, deed("snow", "relic:snowball", "Pbody", 122, "k2_head", "k2_big"), until=done("k2"), again=0.1)
later("k2_head")
later("k2_big")
