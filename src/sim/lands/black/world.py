# Land 7: the black shore (docs/kampagne/land-7.md). A volcano fills the middle of a black island; the own town lies on the flat lava
# beach in the south-west behind the beginning of a wall, a village that is tired of war in the west, Tezca's two towns in the east,
# a field camp and open ash between them. Hold out for twenty minutes, then strike back or outshine him.

# No snow on the warm mountain
land(no=7, style="black", seed=71, snow=99)

home = place("town", 120, 400)
slag = place("slag", 330, 370)
ember = place("ember", 390, 170)
cold = place("cold", 130, 180)
camp = place("Pcamp", 262, 385)
# Here Pok stands beside his pot
place("Ppot", 263.6, 386)
vents = [place("Pvent1", 200, 260), place("Pvent2", 210, 180), place("Pvent3", 255, 312), place("Pvent4", 300, 290), place("Pvent5", 335, 215)]
box = place("Pbox", 225, 350)
garden = place("Pgarden", 160, 210)
place("Pbowl", 161.3, 214.4)
crater = place("Pcrater", 265, 215)
place("Pixa", 191, 266)
place("Pwarden", 168, 214)
place("Pson", 159.6, 214.2)
# The landing of the village on the western shore: jetty, boat of those who leave, two chests of ore, the shed of the fishermen (q5)
place("Psea", 12, 162.8)
place("Pboat", 48.8, 199.6)
place("Pchest", 58.4, 204.4)
place("Pcart", 61.6, 207.6)
place("Pmaster", 57.2, 206.2)
place("Pcarter", 62.6, 209.8)
place("Psteps", 56.4, 203)
place("Pcase", 55, 207.4)
place("Pshed", 50, 212)
# Where the column sits down to eat, in the middle of the road
column = [place(f"Prow{i + 1}", 253 - i * 1.7, 388 + (i % 2) * 1.6) for i in range(6)]
# The beach on the first day: a child that stumbles, a wall to hide behind, the other children and the boats
place("Pfall", 107, 419.4)
place("Pwall", 100.4, 419.2)
place("Pwatchman", 112, 423.4)
place("Pflank", 115, 415)
for i, (x, z) in enumerate([(112, 414.4), (113.2, 416.4), (111.4, 416.6)]):
    place(f"Pkid{i + 1}", x, z)
for i, (x, z) in enumerate([(82, 432), (84, 434), (83, 429.6)]):
    place(f"Pashore{i + 1}", x, z)
# The headland beside the only channel to Lindra
place("Pcape", 437, 397)
place("Pstrait", 446, 402)
meadow = place("Pherd", 150, 338)
# Two sheep that have lost the herd, and the soldier who watches over it
place("Pstray1", 176, 322)
place("Pstray2", 181, 327)
place("Pwatch", 158, 350)
place("Pnorth", 120, 318)
lunch = place("Plunch", 232, 420)
gate = place("Pgate", 172, 400)
# On the beach in the south: a soldier, his general's tent, a cat behind the shield and a fish that nobody misses (k1)
place("Pguard", 212, 477)
place("Pcat", 210.4, 478.4)
place("Ptent", 221, 476)
place("Pfish", 201, 481)
# A kettle beside a crack in which lava glows, just too far away (k2)
place("Pglow", 54, 304)
place("Pkettle", 51.6, 309.4)
place("Ptea", 49.4, 310.4)

island((256, 256), r=235, h=4, fray=22, beach=46)
rolling(h=7, long=120, knoll=4, cell=34, dell=2)
# The volcano with its crater
massif(crater, r=118, h=60, cell=34, rough=420)
# Cliffs in the east, flat lava beaches in the west and south
cliff([(400, 70), (460, 150), (482, 250), (462, 350), (420, 420)], r=26, h=14, edge=18, fray=6)
erode(steps=8, force=900, creep=140)
ledges(step=6, force=700)
erode(steps=3, force=1000, creep=60)
plateau(crater, r=17, y=45, edge=26, fray=5, cell=12)
plateau(crater, r=6, y=35, edge=7)
plateau([(38, 220), (46, 300), (62, 380), (104, 446), (190, 476), (270, 492)], r=9, y=1.1, edge=34, fray=8)
# Only the squares of the towns are level, from there the land goes on softly
plateau(home, r=20, y=5, edge=74, fray=4)
plateau(slag, r=22, y=6, edge=48, fray=4)
plateau(ember, r=46, y=8, edge=34, fray=3)
plateau(cold, r=20, y=7, edge=42, fray=4)
plateau(camp, r=14, y=6, edge=22)
# Tongues of lava that ran down to the sea long ago
flow([(238, 262), (222, 296), (214, 330), (190, 352)], r=8, h=3.2, edge=5, fray=4, cell=12)
flow([(280, 262), (282, 300), (292, 334), (286, 352)], r=8, h=3.2, edge=5, fray=4, cell=12)
flow([(300, 196), (330, 184)], r=7, h=3, edge=5, fray=3, cell=12)
flow([(236, 170), (232, 130), (246, 92), (240, 54)], r=10, h=3.6, edge=5, fray=5, cell=12)
flow([(196, 222), (166, 250), (120, 262), (84, 254)], r=9, h=3.2, edge=5, fray=5, cell=12)
flow([(420, 300), (440, 330), (430, 372)], r=9, h=3.4, edge=5, fray=5, cell=12)
# Cracks in the crust
for line in [[(302, 112), (314, 92), (310, 74)], [(150, 292), (164, 302), (172, 318)], [(388, 256), (402, 270), (400, 288)], [(262, 428), (272, 446), (268, 462)]]:
    valley(line, r=1, depth=5, edge=4, fray=1, cell=8)
# Every vent has a small level place, so that a plug stays where it is put
for vent, y in zip(vents, [12, 13, 7, 14, 16]):
    plateau(vent, r=5, y=y, edge=18)

volcano(crater, vents=vents, lanes={
    "east": [(300, 250), (318, 288), (345, 330)],
    "north": [(300, 170), (334, 152), (370, 140)],
    "west": [(215, 225), (201, 229), (190, 235)]})
# The fifth vent is plugged and hardly smokes
atmosphere(ash=0.15, vents=[(vent, 1) for vent in vents[:4]] + [(vents[4], 0.1)])

view((132, 420))
prop("tent", "Ptent", 20)
prop("lavapool", "Pglow", 0)
prop("boat", (76, 432), 237.3)
prop("boat", (88, 446), 219.7)
prop("newwall", (100, 417.6), 4)
prop("jetty", (53.6, 200.6), 225)
prop("boatshed", (48, 214), 135)
prop("fishrack", (43.6, 210), 150)

TOWNS = BALANCE["towns"]
START = BALANCE["start"]


def field(x, z):
    return ("field", x, z, 180, 20, 14, {"ripe": 40})
# The only tomato of the land, at the front of Sefa's bed
prop("tomato", (158.1, 212.2), 10)
# Mouths of stone show where a plug belongs
for vent in vents:
    prop("mouth", vent)


@build
def nature():
    player()
    free = [(home, 56), (slag, 48), (ember, 62), (cold, 38), (camp, 18), (box, 8), (garden, 10), (lunch, 6), (meadow, 8)] + [(vent, 11) for vent in vents]
    # Ore in all: about 30 000
    for x, z, r, n in [(180, 300, 24, 14), (340, 300, 26, 13), (200, 120, 28, 13)]:
        rocks((x, z), r, n, size=(0.9, 1.2), spacing=5, free=free)
    # The bare trunks in the south have little wood
    for x, z, r, n, size in [(70, 330, 36, 55, None), (70, 240, 30, 40, None), (300, 440, 34, 30, (0.3, 0.45))]:
        forest((x, z), r, n, species="pine", size=size, free=free)
    # Within the first border of the own town
    for spot in [(78, 420), (160, 352), (104, 348), (74, 392)]:
        forest(spot, 11, 8, species="pine", size=(0.75, 1), free=[(home, 44)])
    for spot in [(166, 442), (146, 350), (90, 356), (118, 344), (186, 392), (184, 412), (176, 352), (196, 372), (140, 446), (162, 360)]:
        rock(spot, 1)
    # Bare stones for the four vents: without ore nobody carries them off for the store
    for spot in [(130, 330), (66, 408), (180, 432), (204, 356)]:
        rock(spot, 1, ore=False, toy=False)
    # The old plug: like everything of the story the hand may lift it everywhere
    rock(vents[4], 1.3, name="plug")


@build(story=True)
def people():
    tezca = rival_god("tezca", "ash", "cunning", skill=2, unlocked=[
        "house", "hut", "highrise", "tavern", "prison", "pillory", "granary", "armoury", "archery", "siegeworks", "strongWall", "heal"])
    town("home", home, god=0, **START["stock"], buildings=[
        ("villa", -20, 8, 90), ("villa", -20, -4, 90), ("villa", -12, -19), ("villa", 0, -20), ("villa", -34, 4, 90),
        ("temple", 36, -12, 180), ("armoury", 24, 16, 270), ("pen", -36, -24), field(0, 32), field(-24, 32), field(24, 37)])
    villagers("home", START["people"])
    person("mira", "home", (home.x - 4, home.z + 12), age=24)
    person("oda", "home", (home.x + 4, home.z + 13), age=83)
    person("bero", "home", (home.x - 10, home.z + 12), age=46)
    army("home", "bow", START["archers"], (home.x + 44, home.z + 10), angle=90)
    wall("home", [(172, 370), (172, 430)], gate=gate)

    # Fear keeps both towns at work and without joy: hardly any children (PEOPLE.childMood)
    town("slag", slag, god=tezca, people="ash", threshold=TOWNS["slag"]["threshold"], food=9000, wood=4000, ore=3000, buildings=[
        ("house", -18, 8, 90), ("house", -18, -4, 90), ("house", -12, -18), ("house", 0, -18), ("hut", 14, -20),
        ("armoury", 24, 14, 270), ("prison", 34, -8, 270), ("cave", -36, -6, 90), ("pillory", 9, 17), field(0, 32), field(-24, 32)])
    villagers("slag", TOWNS["slag"]["people"])
    army("slag", "sword", TOWNS["slag"]["guard"], (camp.x - 9, camp.z + 6), level=2, angle=270)

    town("ember", ember, god=tezca, people="ash", threshold=TOWNS["ember"]["threshold"], food=16000, wood=8000, ore=8000, buildings=[
        ("house", -18, 8, 90), ("house", -18, -4, 90), ("highrise", -12, -18, 0, {"storeys": 3}), ("highrise", 0, -18, 0, {"storeys": 3}), ("hut", 12, -19),
        ("armoury", 24, 16, 270), ("archery", 32, -4, 270), ("siegeworks", -36, 6, 90), ("prison", 39, 13, 270), ("cave", -36, -12, 90),
        ("pillory", 9, 17), ("pillory", -9, 17), field(0, 34)])
    villagers("ember", TOWNS["ember"]["people"])
    # A ring of eight sides with a gate to the camp and one to the volcano
    x, z = ember.x, ember.z
    ring = [(x + a, z + b) for a, b in [(-52, -22), (-52, 22), (-22, 52), (22, 52), (52, 22), (52, -22), (22, -52), (-22, -52), (-52, -22)]]
    wall("ember", ring[:5], type="strongWall", gate=(x, z + 52))
    wall("ember", ring[4:], type="strongWall")
    army("ember", "sword", TOWNS["ember"]["guard"] // 2, (x - 6, z + 20), level=3)
    army("ember", "bow", TOWNS["ember"]["guard"] // 2, (x + 12, z + 22), level=3)

    town("cold", cold, people="ash", village=True, altar=False, threshold=TOWNS["cold"]["threshold"], food=2500, wood=500, buildings=[
        ("house", -18, 6, 90), ("house", -18, -7, 90), ("hut", 16, 5, 270), field(4, 28), ("field", 30, 30, 180, 8, 8, {"ripe": 30})])
    villagers("cold", TOWNS["cold"]["people"])

    # Later, the wolf
    creature((x + 8, z + 12), god=tezca, species="wolf", name="Später", growth=52, muscle=45, stay=(ember, BALANCE["wolf"]["leash"]))
    herd("sheep", meadow, 8)
    creature((home.x + 30, home.z + 28), growth=42)
