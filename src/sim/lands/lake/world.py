# Land 6: the silent lake (docs/kampagne/heimkehr/v2/drehbuch.md). A ring of land around a round lake with a walk along the shore, hills in the west and
# east, a ridge in the north whose coast is steep. Ioshi holds Mirrormead in the west and Moonpier behind its ring of walls in the
# north-east, three villages belong to nobody. From a grey landing place in the east come the envoys of the ash, for her as for the player.

land(no=6, style="lake", seed=73)

home = place("town", 256, 440)
mirror = place("mirror", 90, 250)
moon = place("moon", 420, 170)
reed = place("reed", 380, 370)
mist = place("mist", 130, 400)
fly = place("fly", 250, 90)
ferry1 = place("Pferry1", 256, 345)
ferry2 = place("Pferry2", 256, 165)
# Where the ferry lies in the north and in the south, its way when it is adrift and its course along the western shore; who waits for it
place("Pboat2", 262, 186)
place("Pboat1", 250, 335)
for i, (x, z) in enumerate([(257, 206), (256, 240), (252, 300)]):
    place("Pdrift" + str(i + 1), x, z)
for i, (x, z) in enumerate([(246, 200), (214, 214), (200, 236), (200, 280), (212, 306), (236, 328)]):
    place("Pwest" + str(i + 1), x, z)
for i, (x, z) in enumerate([(259.5, 170.5), (261, 169), (254, 170.5), (252.5, 169)]):
    place("Pnorth" + str(i + 1), x, z)
for i, (x, z) in enumerate([(254, 341), (257.5, 342.5), (260, 341)]):
    place("Psouth" + str(i + 1), x, z)
# The well with its rain barrels, the inlet from the lake and people with empty buckets
count_at = place("Pcount", 340, 256)
place("Pinlet", 330, 256)
place("Pbucket1", 342.5, 259)
place("Pbucket2", 344, 257.5)
place("Pjetty2", 266, 182)
place("Pjetty1", 254.5, 334.5)
plan = place("Pplan", 180, 372)
# The lower half lies a little apart: one must be able to choose
place("Pplan2", 187, 373)
place("Pash", 492, 300)
middle = place("Plake", 256, 256)
place("Pbo", 322, 404)
# Their orders with twelve names at the flag, the border post with the falcon, the way across the fields; where the patrol comes from and stands
place("Pnames", 319, 403)
place("Pfalcon", 331, 396)
place("Pfield", 372, 408)
place("Ppatrol1", 362, 372)
place("Ppatrol2", 364, 374)
place("Pbo1", 325, 401)
place("Pbo2", 326, 403.5)
# Guards of Ioshi at the southern landing
for i, (x, z) in enumerate([(248, 343), (264, 343), (246, 346), (266, 346)]):
    place("Pguard" + str(i + 1), x, z)
place("Pwatch", 362, 236)
lion = place("Plion", 352, 200)
camp = place("Pcamp", 474, 300)
# Four hens on one side of a bay, the fifth on the other (k1)
place("Phens", 171.6, 233.2)
for i, (x, z) in enumerate([(171.4, 230.8), (173.4, 233), (171.8, 235.6), (169.6, 233.4), (199, 199)]):
    place("Phen" + str(i + 1), x, z)
place("Phengirl", 174.6, 231.4)
# Two lanterns, a narrow arm of the lake between them; the one in the east lies in the grass (k2)
place("Plight1", 284, 191)
place("Plight2", 315, 194)
place("Pgrass", 318.5, 197.5)
place("Pwaiter", 286.5, 193)
place("Pwife", 312.5, 196)

island((256, 256), r=240, h=4, fray=12, beach=46)
rolling(h=9, long=130, knoll=4, cell=42, dell=2)
# Half a ring of mountains in the north, open to the south; it falls steeply into the sea
massif([(60, 330), (40, 314)], r=36, h=16, cell=26, rough=260)
massif([(34, 176), (56, 130), (98, 82), (156, 46), (214, 28), (262, 22), (318, 28), (358, 50)], r=42, h=56, cell=28, rough=540)
massif((441, 300), r=34, h=15, cell=26, rough=200)
cliff([(110, 66), (160, 38), (210, 22), (310, 22), (370, 48)], r=14, h=6, edge=18)
erode(steps=8, force=760, creep=300)
ledges(step=7, force=750)
erode(steps=3, force=900, creep=140)
# All water lies at sea level: a wide shallow hollow leads down to the lake, and around it goes the walk
plateau(middle, r=92, y=1.2, edge=64, fray=6)
lake([(230, 232), (262, 226), (290, 250), (284, 282), (248, 292), (222, 266), (230, 232)], r=36, depth=6, edge=16, fray=10, cell=34)
# Bays of its own, one long and shallow, and a tongue of land from the north
lake([(200, 292), (188, 308)], r=8, depth=1.4, edge=16, fray=5, cell=16)
lake([(318, 292), (328, 300)], r=9, depth=2.5, edge=12, fray=4, cell=16)
lake([(196, 226), (186, 214)], r=7, depth=1, edge=14, fray=4, cell=16)
# The well of the villages beside the shore
plateau([(count_at.x, count_at.z), (354, 258)], r=5, y=1, edge=12, fray=3, cell=12)
plateau([(296, 178), (286, 196), (278, 214), (264, 228)], r=3, y=0.9, edge=12, fray=4, cell=14)
# Only the squares of the towns are level, from there the land goes on softly
plateau(home, r=20, y=5, edge=80, fray=4)
plateau(mirror, r=30, y=5, edge=58, fray=4)
plateau(moon, r=42, y=5.5, edge=30, fray=3)
plateau(reed, r=16, y=3.5, edge=40, fray=4)
plateau(mist, r=16, y=3.5, edge=42, fray=4)
plateau(fly, r=24, y=8, edge=30, fray=4)
plateau(camp, r=14, y=1.6, edge=18)
# Hollows full of reed outside the walk, long and bent
for line in [[(156, 338), (168, 350), (182, 362)], [(344, 352), (354, 338), (362, 324)], [(134, 204), (142, 184)], [(338, 158), (352, 168)]]:
    plateau(line, r=5, y=0.8, edge=26, fray=5, cell=14)
    lake(line, r=0.5, depth=0.45, edge=7, fray=3, cell=9)

view((256, 456))
prop("boat", (490, 292), 87.9)
prop("boat", (491, 306), 94.9)
prop("boat", (248, 490), 167)
prop("foundation", (184, 393), 20)
prop("lamppost", "Plight1", 90)
prop("lamppost", "Plight2", 270)

TOWNS = BALANCE["towns"]


def field(x, z, width, depth):
    return ("field", x, z, 180, width, depth)


@build
def nature():
    player()
    free = [(home, 48), (mirror, 48), (moon, 54), (reed, 32), (mist, 32), (fly, 32), (plan, 12), (count_at, 12), (camp, 20), (ferry1, 12), (ferry2, 12)]
    for x, z, r, n in [(60, 330, 34, 12), (440, 300, 32, 12), (200, 60, 30, 10)]:
        rocks((x, z), r, n, spacing=5, size=(0.85, 1.15), free=free)
    for x, z, r, n, species in [(160, 330, 28, 35, "cypress"), (350, 330, 28, 35, "cypress"), (70, 160, 36, 50, "oak"), (330, 90, 34, 45, "oak")]:
        forest((x, z), r, n, species=species, free=free)
    # Within the first border of the own town
    for spot in [(200, 424), (310, 428), (214, 470), (300, 474), (232, 386)]:
        forest(spot, 12, 8, size=(0.75, 1), free=[(home, 42)])


@build(story=True)
def people():
    ioshi = rival_god("ioshi", "seidin", "splendid", skill=1, unlocked=[
        "house", "cottage", "manor", "temple", "baths", "amphitheatre", "well", "nameWell", "column", "meadow", "tavern", "archery", "armoury", "strongWall", "heal"])
    # A god nobody has met yet; he has no mind of his own here, the story sends his boats
    tezca = rival_god("tezca", "ash", None)

    town("home", home, god=0, **BALANCE["home"]["stock"], buildings=[
        ("villa", -24, 8, 90), ("villa", -24, -6, 90), ("villa", -13, -24), ("villa", 0, -24), ("pen", 38, 16, 270),
        ("field", 11, 35, 180, 20, 14, {"ripe": 40}), field(-13, 35, 20, 14), ("temple", 24, -28)])
    villagers("home", BALANCE["home"]["n"])
    person("mira", "home", (home.x - 3, home.z + 13), age=21, sex="female")
    person("oda", "home", (home.x + 3, home.z + 13), age=80, sex="female")
    person("bero", "home", (home.x - 16, home.z + 2), age=43, sex="male")

    town("mirror", mirror, god=ioshi, people="seidin", threshold=TOWNS["mirror"]["threshold"], **TOWNS["mirror"]["stock"], buildings=[
        ("temple", -30, -4, 90), ("well", -11, 12), ("column", -7, 20), ("column", 7, 20), ("well", 11, 12),
        ("villa", -14, -24), ("villa", -2, -24), ("villa", 10, -24), ("villa", 22, -24), ("villa", -2, -40), ("villa", 10, -40),
        field(26, 28, 18, 14), field(26, 46, 18, 14)])
    villagers("mirror", TOWNS["mirror"]["people"])

    town("moon", moon, god=ioshi, people="seidin", threshold=TOWNS["moon"]["threshold"], **TOWNS["moon"]["stock"], buildings=[
        ("temple", -26, 2, 90), ("well", -10, 12), ("column", -5, 20), ("column", 7, 20), ("archery", 24, 14, 270),
        ("villa", -14, -22), ("villa", -2, -22), ("villa", 10, -22), ("villa", 22, -22), ("villa", -2, -35),
        field(2, 34, 18, 14), field(-20, 32, 16, 14)])
    villagers("moon", TOWNS["moon"]["people"] - TOWNS["moon"]["bows"])
    army("moon", "bow", TOWNS["moon"]["bows"], (396, 206))
    ring = [(18, 50), (46, 28), (50, -14), (26, -44), (-20, -46), (-46, -20), (-46, 22), (-20, 50), (18, 50)]
    wall("moon", [(moon.x + x, moon.z + z) for x, z in ring], gate=(412, 220))

    for name, spot in [("reed", reed), ("mist", mist), ("fly", fly)]:
        village = TOWNS[name]
        third = [("villa", 0, -18)] if village["people"] > 20 else []
        town(name, spot, people="seidin", village=True, altar=False, threshold=village["threshold"], **village["stock"],
             buildings=[("villa", -17, 6, 90), ("villa", -17, -7, 90)] + third + [field(2, 22, 18, 12)])
        villagers(name, village["people"])
    # Where the grey sails land: a tent and nobody. No village: those would vanish with the last soldier. Nothing impresses the envoys
    town("ash", camp, god=tezca, people="ash", altar=False, threshold=BALANCE["envoys"]["proud"], food=1500)

    # Guests of the story: two builders with one plan, a ferrywoman, a man who fetches water
    person("anju", None, (plan.x, plan.z + 2), age=33, sex="female")
    person("rako", None, (plan.x + 3, plan.z + 2), age=31, sex="male")
    person("nuri", None, (ferry2.x, ferry2.z + 3), age=58, sex="female")
    person("umi", None, (count_at.x, count_at.z + 2), age=46, sex="male")
    creature(lion, god=ioshi, species="lion", name="Vorzüglich", growth=BALANCE["lion"]["grow"] / 10, muscle=BALANCE["lion"]["muscle"] / 10, stay=14)
    creature((home.x + 24, home.z + 32), growth=32)
    herd("deer", (170, 210), 6)
    herd("sheep", (330, 390), 6)
    # Paved roads around the lake: in the west to Mirrormead, in the east to the reed village
    road([(256, 452), (245, 445), (241, 430), (234, 419), (234, 406), (236, 393), (232, 379), (222, 370), (210, 366), (199, 358), (190, 347), (180, 334), (169, 324), (161, 311), (154, 300), (146, 287), (137, 275), (126, 266), (108, 262)])
    road([(256, 452), (270, 450), (281, 442), (290, 432), (298, 422), (306, 409), (312, 397), (317, 385), (325, 376), (338, 377), (352, 383), (366, 385), (378, 384)])
