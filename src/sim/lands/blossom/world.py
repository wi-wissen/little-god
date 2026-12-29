# Land 5: the blossom coast (docs/kampagne/heimkehr/v2/drehbuch.md). A long coast from west to east with gentle hills, three bays in the south, a
# ridge in the north, groves instead of forests. In the east Silkhaven of Ioshi, perfect as long as nobody looks at it from behind; between
# both towns a stage, a village on a tea hill and one among cherry trees. She does not wage war, she wants to be right.

land(no=5, style="blossom", seed=61)

home = place("town", 110, 300)
silk = place("silk", 400, 250)
cherry = place("cherry", 250, 130)
tea = place("tea", 270, 400)
back = place("Pback", 362, 196)
stage = place("Pstage", 300, 290)
spit = place("Pspit", 236, 152)
place("Pshrine", 418, 258)
mirror = place("Pmirror", 380, 330)
# The edge of the own town that Ioshi's lion prefers; its own meadow
place("Pedge", 168, 290)
meadow = place("Plion", 352, 262)
ladder = place("Pladder", 350, 206)
# People at the quay who look across the water; the gallery with a picture that was cut off; the bread stand of Oda beside the market
place("Pquay", 446, 270)
place("Pledge", 60.5, 236.8)
place("Pbacks", 353, 201)
gallery = place("Pgallery", 385, 246)
stand = place("Pstand", 141, 301)
place("Poven", 144, 299)
# The fork behind the town with its signpost, four who take the tour, the wet boards before the raw backs
place("Pfork", 377, 182)
place("Ptour1", 379.5, 179)
place("Ptour2", 381, 180.6)
place("Ptour3", 380.6, 177.4)
place("Ptour4", 382.4, 178.8)
place("Pwet", 356, 206)
place("Pquay2", 444.5, 271.5)
place("Pquay3", 446.5, 272)
place("Pquay4", 444, 269)
# A bench before the stage for whoever cannot dance, and room beside her
place("Pbench", 309, 291.5)
place("Pbench2", 310.2, 291.5)
# A boat before the reef, its way into the harbour and the way round to the west
place("Preef", 424, 436)
place("Pgap1", 476, 372)
place("Pgap2", 482, 300)
place("Pharbour", 462, 268)
place("Psouth1", 330, 464)
place("Psouth2", 214, 456)
place("Pwestshore", 180, 414)
# The draw on the quay: table, harbour master, three who want the stall, the stall, barrels behind which one of them prays
place("Pdraw", 440, 277)
place("Pmaster", 441.8, 276)
place("Pbid1", 438, 279)
place("Pbid2", 439.4, 280)
place("Pbid3", 437.6, 277)
place("Pstall", 446, 283)
place("Plots", 433.4, 286.6)
place("Ppray", 434.8, 288)
place("Pcart", 428, 279)
place("Pcart2", 427, 281)
# Two children at the line, and their record
place("Pkid1", 232, 151.5)
place("Pkid2", 232.8, 147.5)
place("Pmark", 217, 144.5)
# A painter, his easel, the oak before him and the house behind it (k1); from Pview one sees both
place("Pmodel", 200, 350)
place("Peasel", 200, 358)
place("Ppainter", 199, 359.6)
place("Pview", 208, 358.5)
place("Pview2", 210.5, 359.5)
place("Pview3", 211.6, 358.2)
place("Pgirl", 202.4, 359.4)
place("Pboy", 203.4, 358)
place("Pboard", 202, 351.5)
place("Pboard2", 203.2, 350)
# Half a tower of flat stones, two more beside it (k2); boats that wait before the gap in the rocks
place("Pwait1", 22, 238)
place("Pwait2", 16, 230)
place("Pwait3", 14, 244)
place("Pgap", 36, 224)
place("Pland1", 47, 211)
place("Pland2", 48, 206)
place("Pland3", 42, 214)
place("Pout1", 8, 228)
place("Pout2", 6, 238)
place("Pout3", 5, 218)
place("Ptower", 66, 238)
place("Pstone5", 71, 241)
place("Pstone6", 62.5, 243)
# Where the bottle comes ashore that somebody threw back in land 1
place("Pbottle", 72, 368)

island((256, 256), r=206, h=4, fray=18, beach=50)
island((130, 270), r=116, h=4, fray=14, beach=40)
island((384, 262), r=114, h=4, fray=14, beach=40)
island((404, 128), r=66, h=4, fray=10, beach=30)
rolling(h=10, long=120, knoll=4, cell=48, dell=2)
# Round overgrown hills, no rock: one behind the cherry village, one with tea, one in the west
massif([(160, 84), (206, 60), (262, 54), (336, 70)], r=74, h=34, cell=70, rough=120)
massif([(262, 380), (284, 390)], r=66, h=9, cell=60, rough=60)
massif((86, 196), r=66, h=14, cell=64, rough=80)
massif((330, 250), r=44, h=9, cell=50, rough=60)
erode(steps=5, force=420, creep=420)
# Three bays, and the harbour of the silk ships
bay((170, 462), r=46, depth=6, edge=40, fray=6)
bay((296, 494), r=40, depth=6, edge=34, fray=5)
bay((402, 432), r=72, depth=6, edge=40, fray=6)
bay((486, 256), r=28, depth=5, edge=20, fray=3)
plateau(mirror, r=10, y=1.2, edge=24)
# Only the squares of the towns are level, from there the land goes on softly
plateau(home, r=20, y=5.5, edge=62, fray=4)
plateau([(396, 226), (396, 270)], r=32, y=5, edge=36, fray=4)
plateau(cherry, r=16, y=8, edge=52, fray=4)
plateau(tea, r=16, y=8, edge=44, fray=4)
plateau(stage, r=16, y=5.5, edge=30, fray=3)
# Tea grows on steps, soft and round like the hills
terrace([(160, 86), (206, 62), (262, 56), (336, 72)], r=52, step=3.2, edge=14, fray=6)
terrace([(262, 372), (288, 390)], r=44, step=1.8, edge=16, fray=6)
terrace((86, 196), r=46, step=2.6, edge=16, fray=6)
plateau(tea, r=18, y=8, edge=14)

view((110, 318))
# Those who lose the light sail over to the other shore (render/views/story.js)
prop("boat", (452, 262), 87.9, until="q3.b")
prop("boat", (454, 246), 96.7, until="q3.b")
# A small house with a red roof, the gallery, the bread stand. The stage of the troupe, its players before it; the lane of the cherry stones
prop("redhut", (202, 343.5))
prop("gallery", gallery, 0)
prop("breadstand", stand, 270)
prop("stage", (stage.x, stage.z - 7))
prop("lane", (spit.x - 13, spit.z - 6), 255)
# Barrels at the quay, high enough for somebody who does not want to be seen there
prop("barrels", (434, 285.2), 180)


@build
def nature():
    player()
    free = [(home, 60), (silk, 56), ((398, 206), 40), (cherry, 30), (tea, 32), (back, 26), (stage, 22), (spit, 14), (mirror, 12)]
    for x, z, r, n in [(210, 90, 30, 8), (60, 290, 24, 6), (420, 100, 28, 6)]:
        rocks((x, z), r, n, size=(0.9, 1.1), spacing=5, free=[(home, 40)])
    # Cherry trees (oaks with pink leaves as soon as there is a model), cypresses, oaks
    for x, z, r, n, species in [
        (190, 200, 34, 30, "oak"), (250, 170, 26, 24, "oak"), (330, 320, 30, 30, "oak"), (80, 200, 30, 40, "cypress"), (90, 390, 36, 55, "oak"),
        (212, 330, 24, 16, "oak"), (420, 150, 22, 14, "oak"),
    ]:
        forest((x, z), r, n, species=species, free=free)
    for spot in [(62, 330), (160, 262), (70, 262), (154, 344)]:
        forest(spot, 11, 7, size=(0.75, 1), free=[(home, 42)])


@build(story=True)
def people():
    ioshi = rival_god("ioshi", "seidin", "splendid", unlocked=[
        "house", "cottage", "manor", "temple", "baths", "amphitheatre", "well", "nameWell", "column", "meadow", "tavern", "archery", "armoury", "heal"])

    start = BALANCE["home"]["stock"]
    town("home", home, god=0, food=start["food"], wood=start["wood"], ore=start["ore"], buildings=[
        ("villa", -24, 8, 90), ("villa", -24, -6, 90), ("villa", -13, -24), ("villa", 0, -24), ("pen", 38, 16, 270),
        ("field", 11, 35, 180, 20, 14, {"ripe": 40}), ("field", -13, 35, 180, 20, 14), ("potteryMarket", 26, -4, 270)])
    villagers("home", BALANCE["home"]["n"])
    # Mira, her grandmother and the roofer come along into every land, nine years older than in land 1
    person("mira", "home", (home.x - 3, home.z + 13), age=18, sex="female")
    person("oda", "home", (home.x + 3, home.z + 13), age=77, sex="female")
    person("bero", "home", (home.x - 16, home.z + 2), age=40, sex="male")

    # Silkhaven
    b = BALANCE["silk"]
    town("silk", silk, god=ioshi, people="seidin", threshold=b["threshold"], food=b["stock"]["food"], wood=b["stock"]["wood"], ore=b["stock"]["ore"], buildings=[
        ("temple", -34, -8, 90), ("well", -11, 12), ("column", -7, 20), ("column", 7, 20), ("well", 11, 12), ("altar", 26, 18, 270),
        ("villa", -14, -24), ("villa", -2, -24), ("villa", 10, -24), ("villa", 22, -24), ("villa", 34, -24),
        ("villa", -8, -40), ("villa", 16, -40), ("villa", 26, -6, 270), ("villa", 40, -6, 270),
        ("field", 24, 38, 180, 18, 14), ("field", 24, 54, 180, 18, 14), ("field", -40, 42, 180, 20, 16), ("storehouse", 40, 8, 270)])
    villagers("silk", b["people"])
    # A low wall that keeps nobody out: wide openings, no gate
    for a, b in [((340, 226), (340, 246)), ((340, 268), (340, 306)), ((346, 180), (366, 172)), ((384, 168), (420, 168))]:
        wall("silk", [a, b])
    # Kio paints what is behind it; ten young trees hide the worst
    for x, z in [(-14, 4), (-10, -4), (-6, 6), (-3, -9), (0, 2), (4, -5), (7, 5), (10, -10), (-9, 11), (2, 11)]:
        tree((back.x + x, back.z + z), "oak", 0.42)

    for name in ["cherry", "tea"]:
        b = BALANCE[name]
        town(name, name, people="seidin", village=True, altar=False, threshold=b["threshold"], food=b["stock"]["food"], wood=b["stock"]["wood"], buildings=[
            ("villa", -17, 6, 90), ("villa", -17, -7, 90), ("villa", 0, -18), ("field", 2, 22, 180, 18, 12)])
        villagers(name, b["people"])

    # Guests of the story, they belong to no town
    person("kio", None, ladder, age=28)
    person("principal", None, stage, age=52)
    person("cherrylady", None, spit, age=74)
    for x, z in [(-4, 3), (1, 5), (5, 1)]:
        rock((spit.x + x, spit.z + z), 0.45, ore=False, toy=False)

    # BALANCE counts in thousandths
    creature(meadow, god=ioshi, species="lion", name="Vorzüglich", growth=BALANCE["lion"]["grow"] / 10, muscle=BALANCE["lion"]["muscle"] / 10, stay=14)
    creature((home.x + 24, home.z + 32), growth=26)
    herd("deer", (200, 260), 6)
    herd("sheep", (306, 360), 6)
    # Paved roads from the own town past the stage to Silkhaven, and to the cherry village
    road([(110, 312), (124, 311), (136, 304), (150, 297), (163, 293), (176, 291), (190, 293), (203, 299), (216, 304), (230, 309), (245, 314), (259, 317), (273, 317), (287, 317), (303, 316), (317, 313), (331, 312), (345, 311), (360, 309), (374, 303), (384, 293), (392, 282), (400, 264)])
    road([(110, 312), (99, 304), (102, 291), (116, 284), (128, 274), (137, 264), (146, 254), (154, 243), (162, 230), (167, 217), (173, 203), (178, 190), (186, 178), (198, 168), (209, 161), (221, 154), (234, 147), (248, 141)])
