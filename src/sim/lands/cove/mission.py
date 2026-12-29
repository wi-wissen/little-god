# The story of land 2, row by row as in docs/kampagne/heimkehr/v2/drehbuch.md; its lines stand in docs/kampagne/texte.md (l2.…).

MARKET = "potteryMarket|plantMarket|statueMarket"

objective("goal", all_of(gone("salt"), gone("over")), win(), at="over")

# Only a lesson that was missed on the first island (flag missed) is made up for here; her first purr ends it
event("catchup", flag("missed") >= 1, when=after("50s"))
event("caught", total("stroked", "amount") >= 20, chime(), set_flag("missed", 0), when=done("catchup"))

# A meeting point: it counts once baskets have really changed hands there, until then the sign may move on. A stair that is merely blocked settles nothing
quest("q1", spawn("relic:sign", "Psign"), look_at("Psign"), when=all_of(after("4m"), not gone("salt"), not gone("over")),
      good=way(all_of(near("relic:sign", "Pstair", 9) == 1, near("rock", "Pstair", 8) < 4, near("who:carrier1", "Pstair", 7) == 1, near("who:guide1", "Pstair", 7) == 1),
               give_tribute(15000), add_alignment(6), add_favour("salt", 15), add_favour("over", 15), at="relic:sign", to="Pstair"),
      evil=way(all_of(near("relic:sign", "relic:holder", 6) == 1, any_of(near("who:carrier1", "relic:holder", 9) == 1, near("who:carrier2", "relic:holder", 9) == 1)),
               give_tribute(15000), add_alignment(-10), add_fear("salt", 15), add_fear("over", 15), at="relic:sign", to="relic:holder", when=built("town", MARKET) >= 1))
# Soot waits until there is a market of one's own to put it in front of
event("nomarket", when=all_of(open_for("q1") >= 0, built("town", MARKET) == 0), until=done("q1"))
event("market", built("town", MARKET) >= 1, say("l2.q1.r", of="q1"), when=done("nomarket"), until=done("q1"))
# Stall money for every delivery until everybody leaves
event("fee", all_of(near("relic:sign", "relic:holder", 6) == 1, any_of(near("who:carrier1", "relic:holder", 9) == 1, near("who:carrier2", "relic:holder", 9) == 1)), give_tribute(500, "bronze"), when=since("q1.b") >= "30s", again="60s")
# The creature guards the stair, as Soot proposes: nobody dares to pass
event("guard", lasting(near("creature", "Pstair", 12) == 1, "20s"), add_fear("salt", 1), add_fear("over", 1), when=all_of(after("1m"), not gone("salt"), not gone("over")), again="1s")

quest("q2", when=after("9m"),
      # Whoever is hurt next to the stone interrupts the speech
      good=way(lasting(all_of(near("creature", "Pspeech", 14) == 1, role("fight") == 0, not done("ouch")), "40s"), give_tribute(10000), add_alignment(6), add_favour("over", 20)))
event("ouch", count("hurt", by=0, at="Pspeech", r=30) >= 1, when=open_for("q2") >= 0, until=done("q2"), again="1s")
# After five quiet seconds he begins, and not for a second time. The first slip of the tongue, and the sheet flies
event("rehearse", lasting(all_of(near("creature", "Pspeech", 14) == 1, role("fight") == 0, not done("ouch")), "5s"), when=open_for("q2") >= 0, until=done("q2"))
event("assembly", when=all_of(since("q2.g") >= "2m", done("dawn"), not gone("over")))

quest("q3", when=all_of(after("14m"), there("relic:bench")),
      good=way(any_of(near("relic:bench", "Pcape", 10) == 1,
                      # or the new wall is out of the way
                      all_of(near("relic:bench", "Pbench", 4) == 1, there("relic:newwall") == 1, near("relic:newwall", "Pbench", 14) == 0)),
               give_tribute(10000), add_alignment(6), add_favour("salt", 20), at="relic:bench", to="Pcape"))
event("cape", near("relic:bench", "Pcape", 10) == 1, when=done("q3"))
event("view", near("relic:bench", "Pbench", 4) == 1, when=done("q3"))

# The honest pound. All of it needs daylight: "dawn" is done for the first minutes of every day
event("dawn", night() == 0, when=night() == 1, again="255s")
event("quay", deed("quay"), when=all_of(after("11m"), any_of(done("dawn"), open_for("q5") >= 0, done("sold")), night() == 0, not done("shut"), not gone("salt")), again="1s")
event("ashore", deed("ashore", "relic:fisher1", "Pquay"), when=any_of(done("shut"), night() == 1, gone("salt")), again="5s")
quest("q5", deed("moor", "relic:hollow", 0), when=all_of(after("12m"), done("dawn"), night() == 0, not gone("salt"), near("who:hein", "Pquay", 9) == 1, near("who:lotte", "Pquay", 9) == 1),
      until=done("shut"),
      evil=way(all_of(done("sold"), any_of(near("who:lotte", "Pquay", 5) == 1, since("sold") >= "30s")), give_tribute(10000), add_alignment(-14), say("l2.oars"), at="Pstall"))
event("whisper", say("l2.weight", of="q5"), when=open_for("q5") >= "5s", until=done("shut"))
# The inspector stamps the paper, turns round and goes. Seventy-five seconds are left while the first fish is gutted
event("stamp", deed("turn", "inspector", "stroll", "Pdoor", "Pdoor2"), when=open_for("q5") >= "15s", until=done("shut"))
event("weigh", deed("weigh"), when=all_of(done("stamp"), not done("sold"), not done("shut")), again="1s")
event("sold", all_of(near("who:lotte", "Pbuyer", 4) == 1, near("relic:hollow", "Ppan", 1) == 1), when=since("stamp") >= "75s", until=any_of(done("fair"), done("shut")))
event("fair", all_of(near("who:lotte", "Pbuyer", 4) == 1, near("relic:hollow", "Ppan", 1) == 0), when=since("stamp") >= "75s", until=any_of(done("sold"), done("shut")))
# Whoever leaves it alone hears no more of it
event("shut", any_of(done("q5.b"), done("fair"), gone("salt"), all_of(night() == 1, not done("sold"))), when=open_for("q5") >= 0)
# Of every third portion one fish goes into the own store
event("share", give("town", "food", 40), when=all_of(done("q5.b"), not gone("salt")), again="60s")

# With the first who leave: the last ten all go at once. Left alone it takes a good two minutes until nothing is left.
# Never without water: rain is ready, or the tub stands beside it
quest("q4", spawn("fire", "tag:smokehouse", "150s"), look_at("Psmoke"),
      when=all_of(any_of(after("20m"), count("groupComes", god="*", town="salt") >= 1, people("salt") <= 14), not gone("salt"), there("tag:smokehouse"),
                  any_of(mana() >= 750, near("relic:tub", "Psmoke", 60) == 1)),
      until=any_of(lasting(near("fire", "Psmoke", 14) == 0, "5s"), not there("tag:smokehouse")),
      # Fluff proposes rain only when there is some: at the very beginning the way is shut without it, a second later it is open in any case
      good=way(all_of(any_of(count("fireOut", god="*", quenched=1, at="Psmoke", r=14) >= 1, done("pour")), near("fire", "Psmoke", 14) == 0, there("tag:smokehouse")),
               give_tribute(15000), add_alignment(6), add_favour("salt", 25), at="Psmoke", when=any_of(mana() >= 750, open_for("q4") >= "1s")))
event("bucket", mana() < 750, when=open_for("q4") >= "1s", until=open_for("q4") >= "3s")
event("pour", count("setDown", relic="tub", at="Psmoke", r=10) + count("rest", relic="tub", at="Psmoke", r=10) >= 1, deed("pour", "relic:tub", 16), when=open_for("q4") >= 0, until=done("q4"))
# The house is lost: that is no crime. The five who worked there ask at the border, and only there Hein speaks
event("lost", not there("tag:smokehouse"), plead("salt", 5, "five"), when=open_for("q4") >= 0, until=done("q4"))
event("border", count("groupWaits", id="five") >= 1, say("l2.q4.b"), when=done("lost"))

event("e1", look_at("salt"), look_at("over"), when=after("1m"))
event("e2", count("groupComes") >= 1)
event("e3", lasting(groups() >= 1, "60s"))
event("e4", mana() >= 750)
event("rain", count("miracle", type="water") >= 1, give_tribute(5000, "bronze"))
event("e5", tribute() >= 20000)
event("e6", any_of(gone("salt"), gone("over")))
# Whoever does not know what makes an impression after three minutes is told
event("e7", prosperity("town") < 3000, when=after("3m"))
# Nobody meets on a stair that is blocked
event("joke1", all_of(near("rock", "Pstair", 8) < 4, near("who:mira", "Pstair", 8) == 1, near("who:pim", "Pstair", 8) == 1, near("creature", "Pstair", 8) == 1))
event("joke2", count("creatureDeed", deed="eat.food", at="salt", r=30) >= 1)

# ---------- what is seen of it; rows that begin with k9 leave the chances and numbers of the land as they are ----------
# Fish waits below, empty baskets wait above, and both turn back at the first landing. Where they meet decides the sign (deed porters): on the
# landing, or before the own market. Past rocks or a creature on guard they go round through the town
event("k9_carriers", deed("extra", "carrier1", 34, 0, "stand", "Plow", "Pstair"), deed("extra", "carrier2", 41, 1, "stand", "Plow2", "Pstair"),
      deed("extra", "guide1", 38, 0, "stand", "Phigh", "Pstair"), deed("extra", "guide2", 29, 1, "stand", "Phigh2", "Pstair"))
event("k9_porters", deed("porters"), when=after("5s"), again="1s")
# With the first market of one's own there is an empty holder for a sign; the porters see to it that it stands beside it
event("k9_holder", built("town", MARKET) >= 1, spawn("relic:holder", "town"), deed("moor", "relic:holder", 1))
event("k9_overseer", deed("extra", "overseer", 47, 0, "scold", "relic:holder", "Pround"), when=done("q1.b"))
# The new wall can be moved, too; the full tub waits beside the smokehouse, weights and boat for minute 12
event("k9_things", spawn("relic:newwall", "Pwall2"), spawn("relic:tub", "Ptub"), spawn("relic:full", "Ppan"), spawn("relic:hollow", "Pside"), spawn("relic:fisher1", "Prow"),
      deed("moor", "relic:full", 1), deed("moor", "relic:hollow", 1), deed("moor", "relic:fisher1", 1), deed("stall"))
event("k9_stall", deed("extra", "fishmonger", 51, 0, "stand", "Pmonger", "Pbuyer"), deed("extra", "inspector", 58, 0, "stand", "Pbuyer2", "Pstall"))
event("k9_buyers", deed("extra", "buyer1", 36, 1, "stroll", "Pbuyer", "Pdoor"), deed("extra", "buyer2", 27, 0, "stroll", "Pdoor2", "Pbuyer2"), when=since("q5.b") >= "20s")
# The creature brings Pim his sheet; at the next assembly there is a gap for it in the first row
event("k9_fetch", deed("fetch", "sheet", "Psheet", "Pspeech"), when=all_of(done("rehearse"), not done("q2")), again="1s")
event("k9_meeting", deed("meeting", "over", "Pspeech"), when=all_of(since("assembly") >= 0, since("assembly") <= "70s", not gone("over")), again="1s")
# Lotte looks for the others in the smoke
event("k9_smoke", deed("post", "lotte", "Pdoor3"), when=open_for("q4") >= 0, again="2s")
# Lotte and Hein sit on their bench; whoever carries it off lets them get up first. Later they look at the bay together
event("k9_bench", deed("sit", "lotte", "relic:bench", -60), deed("sit", "hein", "relic:bench", 60),
      when=all_of(after("13m"), night() == 0, not done("q3"), open_for("q4") < 0, any_of(done("shut"), all_of(not done("dawn"), open_for("q5") < 0))), again="1s")
event("k9_cape", deed("sit", "lotte", "relic:bench", -60), deed("sit", "hein", "relic:bench", 60),
      when=all_of(since("q3.g") >= 0, since("q3.g") <= "10m", night() == 0, open_for("q4") < 0, open_for("q5") < 0), again="1s")

# ---------- small hidden things ----------
# The wind has carried a shirt into a tree. It falls out when the tree is pulled, or the hand takes it down
trifle("k1", deed("plant", "shirttree", "Pcrown", 620, "oak"), spawn("relic:shirt", "Pcrown"), deed("hang", "relic:shirt", "Pcrown", 215, 45, 110),
       deed("extra", "shiverer", 24, 0, "freeze", "Pcold", "Pcrown"),
       good=way(all_of(count("setDown", relic="shirt") + count("rest", relic="shirt") >= 1, near("relic:shirt", "who:shiverer", 7) == 1),
                give_tribute(1000), add_alignment(1), remove("relic:shirt"), deed("turn", "shiverer", "romp"), at="Pcrown"),
       evil=way(all_of(count("setDown", relic="shirt") >= 1, near("relic:shirt", "Ppole", 4) == 1),
                give_tribute(1000), add_alignment(-1), deed("hang", "relic:shirt", "Ppole", 470, 45), at="Ppole"))
event("k1_pulled", count("grabbed", id="shirttree") >= 1, deed("drop", "relic:shirt"), until=done("k1"))
# He has never caught anything
trifle("k2", spawn("rock", "Pspare", 700), deed("extra", "angler", 52, 0, "sit", "Pangler", "Pstream"),
       good=way(count("splash", kind="rock", at="Pstream", r=10) >= 1, give_tribute(1000), add_alignment(1), at="Pstream"),
       evil=way(near("rock", "Pbucket", 2) >= 1, give_tribute(1000), add_alignment(-1), at="Pbucket"))
