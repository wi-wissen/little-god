# Land 1: the beach (docs/kampagne/land-1.md). North is towards z = 0. A sandy bay in the south, the town site behind it, woods and
# a lake in the west, a headland for the creature in the east, the mountain in the north. The people arrive only in the campaign;
# without it this is the bare land.

land(no=1, style="beach", seed=11)

home = place("town", 252, 298)
table = place("Ptable", 252, 342)
# The open square between the centre, the houses, the altar and the field: here the table belongs
place("Psquare", 252, 314)
beach = place("Pbeach", 253, 382)
oven = place("Poven", 222, 306)
hill = place("Phill", 330, 352)
cape = place("Pcrea", 368, 390)
# Where the creature sleeps behind the dune
dune = place("Pdune", 304, 352)
peak = place("Ppeak", 236, 128)
# A flat stone on the shore, for the oven
place("Pslab", 219, 380)
# The same spots by their everyday names
place("lake", 142, 246)
place("beach", 253, 382)
place("creature", 304, 352)
place("mountain", 236, 128)
# It has rolled out of Mira's luggage, beside the boats (k2)
place("Pbottle", 243, 385)
# Hide and seek on the meadow in the west (k1)
place("Pbush", 209, 345)
place("Pbush2", 221, 354)
place("Pfoot", 210.2, 344.4)
place("Pbehind", 221, 352.9)
place("Pseek1", 217, 341)
place("Pseek2", 227, 346)
place("Pseek3", 214, 351)
place("Pseek4", 200, 349)

island((256, 250), r=210, h=4, fray=26, beach=70)
island((364, 386), r=68, h=4, fray=10)
rolling(h=11, long=130, knoll=4, cell=40, dell=2)
# A chain with side ridges in the north
massif([(146, 146), (196, 112), (236, 128), (296, 112), (352, 154)], r=66, h=34, cell=30, rough=560)
massif(peak, r=60, h=34, cell=26, rough=520)
cliff([(120, 110), (190, 62), (256, 48), (330, 62), (400, 112)], r=34, h=9)
# The cape: a head of rock above the sea, bare towards the south-east
massif([(376, 392), (404, 402)], r=40, h=16, cell=20, rough=420)
cliff([(385, 418), (412, 384), (418, 352)], r=16, h=9, edge=10, fray=6)
erode(steps=8, force=760, creep=260)
ledges(step=7, force=800)
erode(steps=3, force=900, creep=120)
plateau(cape, r=15, y=9, edge=24, fray=3)
# Behind the sand the land rises slowly
plateau([(196, 386), (222, 374), (254, 366), (286, 374), (306, 390)], r=8, y=2.6, edge=38, fray=4)
# The bay with a broad strip of sand
bay((254, 464), r=54, depth=6, edge=44, fray=5)
plateau([(186, 418), (212, 393), (254, 380), (296, 393), (316, 410)], r=6, y=0.9, edge=18, fray=3)
# Only the square of the town is level; people hold their table on the way down to the beach
plateau(home, r=20, y=5, edge=58, fray=4)
plateau(table, r=9, y=3, edge=26)
# Dunes on both sides of the bay
dunes([(150, 372), (196, 380)], r=20, h=5, gap=24, edge=26, fray=6)
dunes([(300, 372), (326, 350)], r=14, h=5, gap=24, edge=24, fray=6)
# The lake lies in a shallow dip, its stream comes from the foot of the mountain
plateau([(178, 186), (150, 226), (142, 246)], r=14, y=1.8, edge=50, fray=5)
river([(182, 180), (168, 198), (160, 212), (152, 228), (142, 246)], r=2, depth=1.5, edge=8, fray=2, cell=10)
lake("lake", r=14, depth=4, edge=18, fray=5)

# The table free above the card of whoever speaks, the town just below the bars, also on a phone
view((252, 337))
# Three boats lie on the sand
prop("boat", (236, 384), 167)
prop("boat", (251, 388), 189)
prop("boat", (268, 386), 202.15)
# Oda's oven leans at the wall of her house, its mouth towards the beach
prop("oven", (223, 312), 0)


@build
def nature():
    player()
    free = [(home, 64), (cape, 18), (beach, 40), ((352, 270), 9), ((130, 290), 9)]
    for x, z, r, n in [(236, 128, 44, 16), (290, 122, 34, 9), (180, 128, 34, 7), (384, 384, 26, 5), (146, 244, 32, 4), (330, 330, 40, 3)]:
        rocks((x, z), r, n, spacing=5, free=free)
    for x, z, r, n in [
        (172, 296, 32, 46), (118, 292, 34, 44), (106, 232, 24, 24), (176, 214, 24, 30), (338, 262, 34, 52), (392, 268, 34, 44),
        (368, 326, 26, 30), (320, 208, 26, 34), (168, 366, 28, 26), (250, 216, 20, 20), (396, 206, 28, 28),
    ]:
        forest((x, z), r, n, free=free)
    for x, z, r, n in [(180, 150, 28, 26), (292, 140, 28, 26), (236, 178, 26, 24), (348, 160, 26, 20)]:
        forest((x, z), r, n, species="pine", free=free)
    # A few single trees around the town
    for spot in [(316, 318), (190, 330), (212, 236), (300, 238), (310, 350), (196, 268)]:
        forest(spot, 9, 2, size=(0.8, 1), free=free)


@build(story=True)
def people():
    # Trees and rocks within the reach of a very small god
    for x, z, r, n in [(214, 276, 12, 9), (286, 266, 12, 9), (210, 330, 9, 5), (298, 324, 9, 4)]:
        forest((x, z), r, n, size=(0.75, 1), free=[(table, 10), (home, 40)])
    for spot in [(300, 290), (232, 256), (270, 252)]:
        rock(spot, 0.9)
    # A flat one lies on the shore
    rock("Pslab", 0.6, toy=False)

    town("home", home, god=0, food=1200, wood=1200, ore=0, buildings=[
        ("field", 12, 34, 180, 20, 14, {"ripe": 50})])
    building("home", "villa", (222, 306), 90, tag="hearth1")
    building("home", "villa", (228, 290), 90, tag="hearth2")
    # Mira is alone with the table; everybody else is up in the square, within call
    person("mira", "home", (table.x - 2, table.z + 3), age=9)
    x, z = home.x, home.z
    person("oda", "home", (x + 3, z + 14), age=68)
    person("bero", "home", (230, 312), age=31)
    villagers("home", 14, at=[(x - 6, z + 13), (x, z + 15), (x + 7, z + 13)])
    villagers("home", 3, at=[(x - 9, z + 14)], age=8)
    relic("table", table)
    creature(dune, tied=True)
    herd("sheep", (168, 330), 6)
    herd("deer", (330, 236), 5)
