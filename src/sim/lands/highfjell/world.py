# Land 4: the High Fjell (docs/kampagne/heimkehr/land-4.md). A highland that rises in three steps to the north: the flat south with the only
# beach, a broad terrace with Thunderstead, the hot spring and the wrestling ring, and on top High Hromm behind its strong wall. Cliffs
# part the steps, two ramps lead up each time. Hromm can become a friend, a vassal, or go on fighting.

# snow: it lies from this height on
land(no=4, style="fjell", seed=47, snow=25)

home = place("town", 256, 430)
thun = place("thun", 120, 250)
high = place("high", 300, 110)
steam = place("steam", 410, 290)
ring = place("Pduel", 240, 270)
spring = place("Pspring", 398, 268)
place("Paltar", 316, 106)
place("Pwest", 190, 330)
place("Peast", 330, 330)
place("Penna", 262, 398)
place("Pbread", 236, 420)
peak = place("Ppeak", 200, 80)
grass = place("Pgrass", 340, 140)
place("Pbeach", 256, 490)
place("Pfront", 300, 380)
# The hut of the shepherds with a sheep on its roof (k1)
place("Phut", 256, 345)
place("Pewe2", 247, 351)
place("Pewe3", 266, 349)
# Two neighbours and the tree between their huts (k2)
place("Pquarrel", 176, 428)
place("Pleft", 173, 433)
place("Pright", 179, 433)
place("Psky1", 173, 445)
place("Psky2", 179, 445)
# The sunny side, where a second tree would do
place("Psunny", 183, 431)
place("Pyard", 262, 353)
# On the wall over the southern gate stands the sister of Enna; Pinside is behind it
place("Psister", 336, 186)
# The bath: heaps of boots, the coat of a captain, the way of a soldier on tiptoe, and the map table of the own camp at the edge of the town
place("Pboots", 402, 283)
place("Pcoat", 397, 285)
place("Pbook", 398.3, 285.9)
place("Pspy1", 389, 293)
place("Pspy2", 394, 289)
place("Pmap", 292, 404)
# Three guards on the piece with the crack, where they come down and where they go then
for i, x in enumerate([242, 245.5, 249]):
    place("Pcrack" + str(i + 1), x, 189)
    place("Pfoot" + str(i + 1), x, 197)
    place("Paway" + str(i + 1), x - 14, 205 + i)
place("Pinside", 350, 176)
place("Pgate", 350, 196)
# The middle of the ramps: two up to the terrace, two up to High Hromm
LOWER = [(190, 326), (330, 326)]
UPPER = [(220, 190), (350, 187)]

island((256, 262), r=235, h=5.5, fray=12, beach=40)
rolling(h=6, long=130, knoll=3, cell=38)
# A shore of rock everywhere but in the south
cliff([(180, 484), (90, 432), (40, 350)], r=12, h=8, edge=14, fray=6)
cliff([(332, 484), (424, 432), (474, 350)], r=12, h=8, edge=14, fray=6)
# First step: a gentle rise to 12 m
plateau([(112, 310), (400, 310)], r=54, y=12, edge=44, fray=8)
# Second step: broken cliffs up to 20 m, with noses and notches
plateau([(112, 180), (106, 246), (150, 258), (196, 252), (262, 234), (322, 254), (366, 260), (404, 240), (404, 178), (330, 200), (180, 200), (112, 180)], r=70, y=20, edge=6, fray=9, cell=26)
# Third step: 31 m
plateau([(174, 119), (222, 121), (286, 107), (346, 117), (366, 114)], r=72, y=31, edge=6, fray=8, cell=24)
# The highland rolls, too
rolling(h=5, long=120, knoll=2, cell=34)
# Its roof: a chain in the north, cut off above the sea
massif([(120, 86), (160, 58), (200, 66), (246, 38), (300, 32), (350, 42), (396, 74)], r=37, h=42, cell=26, rough=560)
massif(peak, r=40, h=20, cell=18, rough=420)
erode(steps=5, force=700, creep=60)
ledges(step=6, force=800)
# A place to stand on the peak
plateau(peak, r=4, y=48, edge=16)
# Gorges: they cut into the second step from below, branch and end at walls
for line, y in [([(262, 316), (270, 300), (292, 290), (302, 272)], 12.6), ([(270, 300), (268, 282)], 12.6), ([(82, 326), (74, 300), (84, 282), (78, 262)], 12.6), ([(430, 306), (440, 284)], 12.6)]:
    plateau(line, r=3, y=y, edge=8, fray=3, cell=11)
# Two broad ramps for each cliff
for x, z in LOWER:
    for south, y in [(20, 15), (10, 16.8), (0, 18.6), (-10, 20.4), (-20, 22.4)]:
        plateau([(x - 5, z + south), (x + 5, z + south)], r=6, y=y, edge=11)
for x, z in UPPER:
    plateau([(x - 5, z), (x + 5, z)], r=6, y=26, edge=16)
# Only the squares of the towns are level, from there the land goes on softly
plateau(home, r=20, y=6, edge=80, fray=4)
plateau(thun, r=22, y=21, edge=42, fray=4)
plateau(high, r=46, y=31, edge=14, fray=3)
plateau([(398, 270), (410, 292)], r=16, y=21, edge=22, fray=3)
plateau(ring, r=25, y=20.5, edge=26)

view((256, 446))
# Steam above the hot spring
atmosphere(vents=[(spring, 1), ((405, 262), 0.6), ((391, 274), 0.5)])
prop("boat", (244, 494), 167)
prop("boat", (264, 496), 193.4)
prop("turfhut", "Phut", 12)
prop("turfhut", (166, 427), 14)
prop("turfhut", (186, 427), -14)
prop("plantspot", "Psunny", 0, until="k2.g")
# Two sides, two heaps of boots before the bath; ropes keep everybody off the wall with the crack
prop("boots", (402, 281), 15, since="q3.g")
prop("coat", "Pcoat", 30, since="q3.g")
prop("bathbolt", (398, 272), 0, since="q5.b")
prop("maptable", "Pmap", 10)
prop("cordon", (245, 196), 0, since="q2.g")


@build
def nature():
    player()
    free = [(home, 56), (thun, 46), (high, 62), (steam, 34), (ring, 27), (spring, 16)] + [(ramp, 20) for ramp in LOWER + UPPER]
    # The ore of the land: about 14 000
    for x, z, r, n in [(300, 380, 16, 6), (90, 330, 20, 8), (395, 150, 24, 9)]:
        rocks((x, z), r, n, size=(0.78, 1.08), spacing=5, free=free)
    # Nothing but pines
    for x, z, r, n in [(140, 390, 42, 60), (370, 410, 40, 55), (420, 220, 30, 35), (222, 372, 18, 12), (296, 452, 16, 10)]:
        forest((x, z), r, n, species="pine", free=free)
    # Wood within the first border of the own town
    for spot in [(204, 446), (306, 404), (214, 398), (312, 446)]:
        forest(spot, 11, 7, species="pine", size=(0.75, 1), free=[(home, 44)])


@build(story=True)
def people():
    hromm = rival_god("hromm", "fjell", "warlike", skill=1, unlocked=[
        "house", "cottage", "armoury", "archery", "siegeworks", "tavern", "heal", "strongWall"])

    start = BALANCE["home"]["stock"]
    town("home", home, god=0, food=start["food"], wood=start["wood"], ore=start["ore"], buildings=[
        ("villa", -24, 8, 90), ("villa", -24, -6, 90), ("villa", -13, -24), ("villa", 0, -24), ("pen", 38, 16, 270),
        ("field", 11, 35, 180, 20, 14, {"ripe": 40}), ("field", -13, 35, 180, 20, 14)])
    villagers("home", BALANCE["home"]["n"])
    # Mira, her grandmother and the roofer come along into every land, six years older than in land 1
    person("mira", "home", (home.x - 3, home.z + 13), age=15, sex="female")
    person("oda", "home", (home.x + 3, home.z + 13), age=74, sex="female")
    person("bero", "home", (home.x - 16, home.z + 2), age=37, sex="male")
    # Land 3 went well for the people of Murrdal: some of them come along
    if flag("murr"):
        villagers("home", 4, at=[(home.x + 8, home.z + 20)])

    # Thunderstead
    b = BALANCE["thun"]
    town("thun", thun, god=hromm, people="fjell", threshold=b["threshold"], food=b["stock"]["food"], wood=b["stock"]["wood"], ore=b["stock"]["ore"], buildings=[
        ("house", -19, 8, 90), ("house", -19, -4, 90), ("house", -4, -20), ("house", 8, -20), ("armoury", 24, 14, 270),
        ("field", 0, 32, 180, 20, 14), ("field", -24, 32, 180, 18, 14)])
    villagers("thun", b["people"] - b["swords"])
    army("thun", "sword", b["swords"], (142, 276))

    # High Hromm behind its strong wall
    b = BALANCE["high"]
    town("high", high, god=hromm, people="fjell", threshold=b["threshold"], food=b["stock"]["food"], wood=b["stock"]["wood"], ore=b["stock"]["ore"], buildings=[
        ("house", -19, 8, 90), ("house", -19, -4, 90), ("house", -31, 2, 90), ("house", -10, -20), ("house", 2, -20), ("house", 14, -20),
        ("armoury", 24, 14, 270), ("archery", 42, 14, 270), ("tavern", 34, -8, 270), ("storehouse", -46, 4, 90), ("siegeworks", -40, 24, 90),
        ("field", 0, 32, 180, 20, 14), ("field", 22, 32, 180, 20, 14), ("field", 0, 48, 180, 20, 12)])
    villagers("high", b["people"] - b["swords"] - b["bows"])
    army("high", "sword", b["swords"], (236, 166))
    army("high", "bow", b["bows"], (340, 160))
    wall("high", [(176, 196), (190, 189), (250, 189), (264, 196)], gate=(220, 189), type="strongWall")
    wall("high", [(306, 194), (320, 186), (380, 186), (394, 194)], gate=(350, 186), type="strongWall")

    # The bath by the hot spring
    b = BALANCE["steam"]
    town("steam", steam, people="fjell", village=True, altar=False, threshold=b["threshold"], food=b["stock"]["food"], wood=b["stock"]["wood"], buildings=[
        ("house", 16, 5, 270), ("house", 16, -7, 270), ("field", 4, 24, 180, 18, 12)])
    villagers("steam", b["people"])
    person("bathkeeper", "steam", (402, 276), age=56)
    # The spring is blocked
    for spot in [(396, 266), (400, 266), (396, 270), (400, 270)]:
        rock(spot, 0.6, ore=False, toy=False)

    # Buttercup is only a cow, but she is his cow (BALANCE counts in thousandths)
    creature(grass, god=hromm, species="cow", name="Butterblume", growth=BALANCE["cow"]["grow"] / 10, muscle=BALANCE["cow"]["muscle"] / 10, stay=14)
    creature((home.x + 24, home.z + 32), growth=20)
    herd("sheep", (330, 250), 6)
    herd("deer", (180, 290), 5)
    # Paved roads to Thunderstead and to the hot spring, up the ramps
    road([(256, 442), (242, 447), (228, 447), (219, 436), (214, 421), (207, 407), (198, 396), (189, 385), (182, 374), (181, 360), (187, 347), (190, 336), (190, 318), (189, 303), (184, 292), (171, 288), (156, 286), (142, 281), (131, 272), (122, 264)])
    road([(256, 442), (245, 435), (241, 420), (238, 406), (240, 393), (248, 382), (260, 376), (273, 371), (286, 366), (299, 363), (314, 357), (326, 347), (330, 336), (330, 318), (331, 303), (338, 293), (352, 290), (372, 292), (386, 299), (398, 303), (408, 302)])
