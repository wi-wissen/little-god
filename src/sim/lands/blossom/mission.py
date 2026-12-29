# The story of land 5, row by row as in docs/kampagne/heimkehr/v2/drehbuch.md; its lines stand in docs/kampagne/texte.md (l5.…).
# The deeds in deed(…) stand in lands/cast.js; index.js adds "shame", "proud", "gallery", "rest", "keepTrees", "arrow", "sit" and "perform".


def later(id):
    """A row that only a deed can finish: its condition never comes true."""
    event(id, time() < 0)


def post(who, where):
    """Somebody of the story returns to this place after straying."""
    event("post_" + who, all_of(not held("who:" + who), far("who:" + who, where) > 6), deed("post", who, where), again="15s")


# Whoever wins early hears in the gallery what Ioshi knows before everybody leaves
objective("goal", gone("silk"), deed("gallery"), win(), at="silk")
event("both", all_of(gone("tea"), gone("cherry"), owner("tea", "ioshi") == 0, owner("cherry", "ioshi") == 0), give_tribute(15000, "bronze"))

event("e1", look_at("silk"), when=after("2m"))
event("e2", deed("beast", "ioshi", "Pedge", 8), when=after("12m"))
event("e3", any_of(owner("tea", "ioshi") == 1, owner("cherry", "ioshi") == 1))
event("e4", prosperity("town") > prosperity("silk"), give_tribute(15000, "bronze"), when=after("5m"))
# People stop at the quay and look across the water
event("gaze", deed("crowd", "Pquay", 5), when=all_of(done("e4"), since("e4") <= "40s"), again="8s")
# The portrait in the gallery: four lines, once, and not while soldiers are coming
event("e5", all_of(not attacked(), owner("silk", "ioshi") == 1), look_at("Pgallery"), say("l5.portrait"), say("l5.portrait2"), say("l5.portrait3"), when=after("45m"))

# ---------- backs, stage, mirror, meadow, draw ----------
# A tour stands at the fork and goes where the arrow points; every touch turns it round (index.js). Down to the quay it goes as soon as the trees have closed
quest("q1", spawn("relic:arrow", "Pfork"), deed("extra", "tour1", 46, 1, "stand", "Ptour1", "Pfork"), deed("extra", "tour2", 51, 0, "stand", "Ptour2", "Pfork"),
      deed("extra", "tour3", 33, 0, "stand", "Ptour3", "Pfork"), deed("extra", "tour4", 29, 1, "stand", "Ptour4", "Pfork"), when=after("8m"), until=gone("silk"),
      good=way(near("tree", "Pback", 22) >= 16, give_tribute(40000), add_alignment(5), add_favour("silk", 20), at="Pback"),
      evil=way(all_of(done("astray"), near("who:tour1", "Pwet", 3) == 1), give_tribute(40000), add_alignment(-8), deed("shame", "blush"), at="Pfork"))
event("arrow", there("relic:arrow"), deed("arrow", "relic:arrow", "Pfork", "astray", "Pwet", "tour1", "tour2", "tour3", "tour4"), when=open_for("q1") >= 0, until=done("q1"), again=0.1)
later("astray")
# Along the finished fronts to the quay, or back from the wet boards to the boat that takes them across
event("tour", deed("moor", "relic:arrow", 1), deed("walk", "tour1", "stand", "Pquay", "Pgallery"), deed("walk", "tour2", "stand", "Pquay2", "Pgallery"),
      deed("walk", "tour3", "stand", "Pquay3", "Pgallery"), deed("walk", "tour4", "stand", "Pquay4", "Pgallery"), when=done("q1"))
event("tour_off", any_of(near("who:tour1", "Pquay", 5) == 1, since("tour") >= "2m"), deed("leave", "tour1"), deed("leave", "tour2"), deed("leave", "tour3"), deed("leave", "tour4"),
      when=since("tour") >= "40s")
# Her foresters and her own hand leave the trees alone
event("screen", deed("keepTrees", "Pback", 22), when=all_of(after("1s"), not done("q1.b")), again="10s")
later("blush")
event("proud", deed("proud"), when=since("blush") >= "20m")
# He stays at his ladder but for the errand of the cooks (joke2): he waits for a moment without a customer
event("post_kio", all_of(not held("who:kio"), far("who:kio", "Pladder") > 6, any_of(time() < "30m", open_for("q1") >= 0, since("joke2") >= "15s", people("silk") < 1)),
      deed("post", "kio", "Pladder"), again="15s")

# The last dance is danced once: on the stage, or before that in the own square. There it counts only when the player has sent the creature to the fountain
quest("q2", deed("extra", "dancer", 24, 1, "sit", "Pbench", "Pstage"), when=after("16m"),
      good=way(count("creatureDeed", deed="dance", at="Pstage", r=16) >= 1, give_tribute(40000), add_alignment(5), add_favour("silk", 15), add_favour("tea", 15), at="Pstage"),
      evil=way(count("creatureDeed", deed="dance", told=1, at="town", r=26) >= 1, give_tribute(40000), add_alignment(-6), deed("shine", "altar", 600), at="town"))
event("post_principal", all_of(not held("who:principal"), far("who:principal", "Pstage") > 6, not done("q2.b")), deed("post", "principal", "Pstage"), again="15s")
# Sent to the stage it does not need to be told more
event("music", deed("perform", "Pstage", 14, "q2"), when=open_for("q2") >= 0, until=done("q2"), again="1s")
event("crowd", deed("crowd", "Pstage", 7), when=open_for("q2") >= 0, again="8s")
event("dance", deed("crowd", "Pstage", 12), when=all_of(done("q2.g"), since("q2.g") <= "60s"), again="8s")
# They all go where the music is now; the principal sits down beside her dancer
event("moved", deed("crowd", "town", 9), when=all_of(done("q2.b"), since("q2.b") <= "90s"), again="8s")
event("bench", deed("sit", "principal", "Pbench2"), when=done("q2.b"), again="1s")

# The mirror shows a boat the gap in the reef. It counts when the first one has come in safely, in the one harbour or in the other
quest("q3", spawn("relic:mirror", "Pmirror"), spawn("relic:trade1", "Preef"), deed("moor", "relic:trade1", 1), when=after("26m"),
      good=way(near("relic:trade1", "Pharbour", 1) == 1, give_tribute(40000), add_alignment(5), add_favour("silk", 30), set_flag("petal"), at="relic:mirror", to="Pshrine"),
      evil=way(near("relic:trade1", "Pwestshore", 1) == 1, give_tribute(40000), add_alignment(-10), add_fear("silk", 15), deed("shine", "altar", 1500), set_flag("diverted"), at="relic:mirror", to="altar"))
event("beam", near("relic:mirror", "Pshrine", 10) == 1, deed("sail", "relic:trade1", 330, "Pgap1", "Pgap2", "Pharbour"), when=open_for("q3") >= 0, until=any_of(done("q3"), done("beam2")))
event("beam2", near("relic:mirror", "altar", 10) == 1, deed("sail", "relic:trade1", 330, "Psouth1", "Psouth2", "Pwestshore"), when=open_for("q3") >= 0, until=any_of(done("q3"), done("beam")))
# The next ships unload at the own quay as well
event("cargo", give("town", "food", 600), when=since("q3.b") >= "3m")
event("cargo2", give("town", "wood", 600), when=since("q3.b") >= "8m")

quest("q4", when=all_of(any_of(after("32m"), count("groupComes", god="*", town="cherry") >= 1), not gone("cherry")),
      good=way(any_of(built("town", "meadow", at="Pspit", r=40) >= 1, all_of(role("entertain") == 1, lasting(near("creature", "Pspit", 14) == 1, "60s"))),
               give_tribute(40000), add_alignment(5), add_favour("cherry", 30), at="Pspit"))
# Her granddaughter and a friend stand at the line
event("spitters", deed("extra", "spitter", 9, 1, "stand", "Pkid1", "Pmark"), deed("extra", "spitter2", 8, 0, "stand", "Pkid2", "Pmark"), when=open_for("q4") >= 0)
event("record", deed("turn", "spitter", "romp", "Pkid1", "Pspit", "Pkid2"), deed("turn", "spitter2", "romp", "Pkid2", "Pkid1", "Pspit"), when=done("q4.g"))
post("cherrylady", "Pspit")

# The draw for the last stall: a drum with three lots on the table, one with three times the same name behind the barrels. He says his prayer when somebody
# looks there, or after a while; twenty seconds later he comes back, but not while the hand has one of the drums
quest("q5", spawn("relic:lots1", "Pdraw"), spawn("relic:lots2", "Plots"), deed("extra", "harbourmaster", 58, 0, "stand", "Pmaster", "Pdraw"), deed("extra", "trader", 37, 0, "stand", "Ppray", "Plots"),
      deed("extra", "bidder1", 44, 1, "stand", "Pbid1", "Pdraw"), deed("extra", "bidder2", 31, 1, "stand", "Pbid2", "Pdraw"), when=after("19m"), until=any_of(done("drawn"), gone("silk")),
      evil=way(all_of(done("back"), near("who:trader", "Pbid3", 2) == 1, there("relic:lots1"), near("relic:lots2", "Pdraw", 3) == 1, near("relic:lots1", "Pdraw", 3) == 0),
               give_tribute(40000), add_alignment(-8), give("town", "food", 500), at="relic:lots2", to="Pdraw"))
event("shown", any_of(watching("Pdraw"), open_for("q5") >= "45s"), say("l5.tickets", of="q5"), when=open_for("q5") >= "2s", until=done("q5"))
event("back", all_of(any_of(heard("l5.tickets"), since("shown") >= "15s"), since("shown") >= "20s", not held("relic:lots1"), not held("relic:lots2")), deed("walk", "trader", "stand", "Pbid3", "Pdraw"),
      when=done("shown"), until=done("q5"))
event("drawn", all_of(near("who:trader", "Pbid3", 2) == 1, not held("relic:lots1"), not held("relic:lots2"), any_of(near("relic:lots2", "Pdraw", 3) == 0, near("relic:lots1", "Pdraw", 3) == 1)), when=done("back"), until=done("q5"))
# One of the others has won, or he has: the stall is taken, the others pack up
event("stall", deed("walk", "bidder1", "stand", "Pstall", "Pdraw"), deed("walk", "trader", "stand", "Pcart", "silk"), deed("walk", "bidder2", "stand", "Pcart2", "silk"), when=done("drawn"))
event("stall2", deed("walk", "trader", "stand", "Pstall", "Pdraw"), deed("walk", "bidder1", "stand", "Pcart", "silk"), deed("walk", "bidder2", "stand", "Pcart2", "silk"), when=done("q5.b"))
event("packed", deed("moor", "relic:lots1", 1), deed("moor", "relic:lots2", 1), when=any_of(done("stall"), done("stall2")))
event("carts", deed("leave", "bidder2"), when=since("packed") >= "60s")
# A part of every load, until the fleet leaves
event("share", all_of(done("q5.b"), people("silk") >= 1), give("town", "food", 300), when=since("q5.b") >= "8m", again="8m")

# ---------- Ioshi ----------
# Her splendour grows by plan, as long as her people are there to polish it
# He begins with a head start, whatever his buildings count for
event("bloom", deed("shine", "silk", 150), when=after("5s"))
event("grow1", all_of(owner("silk", "ioshi") == 1, people("silk") >= 45), deed("shine", "silk", 45), when=after("1m"), until=after("30m"), again="1m")
event("grow2", all_of(owner("silk", "ioshi") == 1, people("silk") >= 45), deed("shine", "silk", 50), when=after("30m"), until=after("60m"), again="1m")
event("baths", deed("raise", "ioshi", "silk", "baths", -34, 20, 1024), when=after("10m"))
event("arena", deed("raise", "ioshi", "silk", "amphitheatre", -8, 48, 2048), when=after("30m"))
event("manors", deed("raise", "ioshi", "silk", "manor", 26, -62), deed("raise", "ioshi", "silk", "manor", 8, -62), when=after("22m"))
event("manors2", deed("raise", "ioshi", "silk", "manor", -10, -62), deed("raise", "ioshi", "silk", "manor", -28, -62), when=after("50m"))
# "Critique": the lion shows himself at the border; without three beautiful things there the neighbours are ashamed
event("critic", owner("silk", "ioshi") == 1, deed("critic", "Pedge", 40, 10), when=after("12m"), again="10m")
event("critic2", owner("silk", "ioshi") == 1, deed("beast", "ioshi", "Pedge", 8), when=after("22m"), again="10m")
event("bow", deed("beast", "ioshi", "Plion"), when=after("15m"), again="10m")
event("tea", all_of(not gone("tea"), prosperity("town") < prosperity("silk")), deed("defect", "tea", "ioshi"), when=after("25m"), until=after("26m"))
event("cherry", all_of(not gone("cherry"), prosperity("town") < prosperity("silk")), deed("defect", "cherry", "ioshi"), when=after("40m"), until=after("41m"))
event("archers", deed("wary", "silk", 90, "bow", 40, -44, 6, "invited"), when=after("1m"), until=done("invited"), again="5s")
later("invited")
# An easy god sends half of them, breaks one house and goes home: she is hurt, she does not want the town
event("march", all_of(owner("silk", "ioshi") == 1, people("silk") >= 45), attack("silk", "town", 30, "bow"), when=after("45m"), again="14m")
event("march2", all_of(owner("silk", "ioshi") == 1, people("silk") >= 45), attack("silk", "town", 40, "sword"), when=after("52m"), again="14m")
# Nobody wants to be the last at the party
event("few", people("silk") <= 40, deed("weary", "silk", 50))
event("arms", all_of(people("silk") <= 60, prosperity("town") >= threshold("silk")), deed("disarm", "silk"))

# Both animals have sat together in peace for a while. She calls him, he stays
event("joke1", lasting(all_of(near("creature", "creature:ioshi", 12) == 1, not attacked()), "20s"), deed("rest", "ioshi", "15s"), when=done("e2"))
# Six loaves for the quay: he comes to the bread stand of Oda, and goes back to his ladder afterwards
event("errand", all_of(people("silk") >= 1, any_of(open_for("q1") < 0, open_for("q1") >= "10m"), not held("who:kio"), not held("who:oda")), deed("post", "kio", "Pstand"), deed("post", "oda", "Poven"),
      when=all_of(after("30m"), not done("joke2")), again="5s")
event("joke2", all_of(people("silk") >= 1, near("who:kio", "Pstand", 5) == 1, near("who:oda", "Pstand", 8) == 1), give("town", "food", 200), say("l5.bread"), when=after("30m"))

# ---------- small hidden things ----------
# A picture for a father at sea: from the easel an oak hides the house with the red roof, a few steps to the right one sees both
event("sketch", lasting(all_of(watching("Ppainter"), there("relic:easel"), there("tag:model")), "2s"), when=open_for("k1") >= 0, until=done("k1"))
trifle("k1", deed("plant", "model", "Pmodel", 620, "oak"), spawn("relic:easel", "Peasel"), deed("extra", "painter", 47, 0, "paint", "Ppainter", "Pmodel"),
       deed("extra", "seeker", 8, 1, "stand", "Pgirl", "Pmodel"), deed("extra", "brother", 6, 0, "sit", "Pboy", "Pmodel"),
       good=way(all_of(near("relic:easel", "Pview", 3) == 1, near("tag:model", "Pmodel", 2) == 1), give_tribute(2500), add_alignment(1), deed("stage", "relic:easel", 1), at="Pview"),
       evil=way(any_of(all_of(there("tag:model"), far("tag:model", "Pmodel") >= 12), all_of(done("k1_taken"), far("tag:model", "Pmodel") == 9999)), give_tribute(2500), add_alignment(-1),
                deed("turn", "painter", "freeze", "relic:easel", "Pmodel"), deed("walk", "seeker", "stand", "Pboard", "Pmodel"), deed("walk", "brother", "sit", "Pboard2", "Pmodel"), at="Pmodel"))
# Wherever the easel stands he paints there, and the children run along
event("k1_easel", all_of(there("relic:easel"), not done("k1.b")), deed("easel", "relic:easel", "Pmodel", "painter"), when=after("1s"), again="1s")
event("k1_look", deed("walk", "seeker", "stand", "Pview2", "Pmodel"), deed("walk", "brother", "stand", "Pview3", "Pmodel"), when=done("k1.g"))
event("k1_play", deed("turn", "seeker", "romp", "Pboard", "Pmodel", "Pview2"), deed("turn", "brother", "romp", "Pboard2", "Pview2", "Pmodel"), when=since("k1.g") >= "20s")
# The hand had it, so whatever becomes of the tree is its doing; a tree that is lost in another way grows again
event("k1_taken", held("tag:model") == 1, until=done("k1"))
event("k1_back", not done("k1_taken"), deed("plant", "model", "Pmodel", 620, "oak"), when=open_for("k1") >= "20s", until=done("k1"), again="20s")
# Saved before there was an easel to be moved
event("k1_missing", far("relic:easel", "Pmodel") == 9999, spawn("relic:easel", "Peasel"), when=open_for("k1") >= "5s", until=done("k1"))

# The lantern hangs on the highest stone. Four are too low, a ledge hides it from the sea; two more lie ready
trifle("k2", spawn("relic:stone1", "Ptower"), spawn("relic:stone2", "Ptower"), spawn("relic:stone3", "Ptower"), spawn("relic:stone4", "Ptower"),
       spawn("relic:stone5", "Pstone5"), spawn("relic:stone6", "Pstone6"), deed("pile", "Ptower", "relic:stone1", "relic:stone2", "relic:stone3", "relic:stone4"),
       good=way(since("k2_done") >= 0, give_tribute(2500), add_alignment(1), deed("sail", "relic:fisher1", 220, "Pgap", "Pland1"), deed("sail", "relic:fisher2", 200, "Pwait1", "Pgap", "Pland2"),
                deed("sail", "relic:fisher3", 180, "Pwait2", "Pgap", "Pland3"), at="Ptower"),
       evil=way(since("k2_fallen") >= 0, give_tribute(2500), add_alignment(-1), deed("sail", "relic:fisher1", 160, "Pout1"), deed("sail", "relic:fisher2", 160, "Pout2"), deed("sail", "relic:fisher3", 160, "Pout3"), at="Ptower"))
event("k2_boats", spawn("relic:fisher1", "Pwait1"), spawn("relic:fisher2", "Pwait2"), spawn("relic:fisher3", "Pwait3"), deed("moor", "relic:fisher1", 1), deed("moor", "relic:fisher2", 1), deed("moor", "relic:fisher3", 1),
      deed("extra", "cousin", 41, 0, "sit", "Pwait1"), deed("embark", "relic:fisher1", "cousin"), when=open_for("k2") >= 0)
event("k2_stack", count("setDown", kind="relic", at="Ptower", r=5) + count("grabbed", kind="relic", at="Ptower", r=5) >= 1,
      deed("stack", "Ptower", 6, "k2_done", "k2_fallen"), again=0.1)
later("k2_done")
later("k2_fallen")

# Whoever threw the bottle for Gran into the sea in land 1 finds it here once more. Mira knows her own writing and puts it away, unopened
event("ashore", spawn("relic:bottle", "Pbottle"), when=all_of(flag("bottle") == 1, flag("letterSafe") == 0))
event("bottle", held("relic:bottle"), set_flag("letterSafe"), when=done("ashore"))
event("bottle_away", since("bottle") >= "8s", remove("relic:bottle"), when=done("bottle"))
