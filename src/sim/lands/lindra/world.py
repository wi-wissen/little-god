# Land 8: Lindra (docs/kampagne/land-8.md). The old harbour in the south, a barrier of rock across the middle with Sootgate in its gap and a
# narrow second pass in the west, Ashground behind it, and Highforge, a walled capital on the roofs of old Lindra, at the foot of the
# mountain that Tezca has been holding for 58 years. When all three are won, the table of the first beach has to be put beside him, and the campaign ends.

land(no=8, style="lindra", seed=83)

home = place("town", 250, 440)
gate = place("gate", 250, 300)
ash = place("ash", 110, 220)
forge = place("forge", 300, 130)
market = place("Pmarket", 205, 215)
key = place("Pkey", 372, 140)
house = place("Phouse", 150, 236)
ladder = place("Pladder", 95, 250)
# The free spot beside Tezca, and the threshold where Bero and the bearers have put the table down
place("Ptable8", 372, 148)
place("Pentry8", 364.6, 143)
mole = place("Pmole", 250, 478)
place("Pridge", 196, 326)
place("Pdoor", 150, 244)
place("Pstoop", 149, 241.6)
# In the rock beside the mole a door leads up to the mountain; three bolts, one for each town
place("Pgate8", 207, 502.6)
place("Pwave8", 217, 494)
# Oda and Mira beside the slab in the pavement, once the boulders have to go
place("Pslab", 206.6, 224.4)
place("Pstep", 209, 225)
# Before the own altar: the bench of the scribe, his writing board, and those who wait (q5)
place("Pdesk", 263.4, 445)
place("Pscribe", 262.1, 445)
place("Pserve", 266.4, 443.2)
place("Pcasket", 263.4, 451.2)
queue = [(262.4, 448), (261.6, 450.6), (260.6, 453), (259.4, 455.4), (258, 457.8), (256.4, 460.2)]
for i, (x, z) in enumerate(queue):
    place(f"Pwait{i + 1}", x, z)
place("Phorn", 264.2, 443.4)
# An old swing above the eastern bay, two children who dare not (k1)
place("Pswing", 322.5, 463)
place("Pchild1", 318, 466)
place("Pchild2", 316.6, 463.4)
# Somebody carries his boat to the water and sees nothing of it (k2)
for i, (x, z) in enumerate([(174, 354), (186, 358), (184, 369), (173, 366)]):
    place("Pwalk" + str(i + 1), x, z)

island((256, 256), r=240, h=5, fray=20, beach=44)
# Rising to the north
plateau([(120, 160), (390, 170)], r=34, y=11, edge=92, fray=8)
rolling(h=7, long=130, knoll=4, cell=40, dell=2)
# The mountain that everybody sees from everywhere
massif((415, 85), r=104, h=74, cell=34, rough=420)
# Light cliffs along both coasts
cliff([(30, 180), (24, 240), (36, 330), (70, 400), (120, 448)], r=12, h=15, edge=10, fray=8, cell=30)
cliff([(486, 330), (466, 390), (420, 438), (360, 470)], r=12, h=15, edge=10, fray=8, cell=30)
cliff([(100, 60), (180, 28), (270, 24)], r=12, h=13, edge=10, fray=8, cell=30)
# Hills above the harbour, west and east
massif([(112, 396), (132, 366)], r=46, h=14, cell=50, rough=100)
massif([(392, 398), (384, 358)], r=50, h=15, cell=50, rough=100)
# The barrier from sea to sea; two gaps
BARRIER = [[(96, 294), (124, 302), (150, 298), (198, 301)], [(302, 300), (346, 290), (390, 294), (440, 282), (505, 276)], [(0, 288), (44, 290)]]
for line in BARRIER:
    massif(line, r=30, h=44, cell=22, rough=480)
erode(steps=6, force=800, creep=140)
ledges(step=6, force=900)
erode(steps=3, force=900, creep=0)
# Nobody climbs over it
for line in BARRIER:
    cliff(line, r=7, h=14, edge=8, fray=5, cell=15)
plateau([(70, 262), (70, 292), (72, 322)], r=6, y=8, edge=9)
# Olives grow on steps above the harbour
terrace([(112, 396), (132, 366)], r=36, step=2.6, edge=18, fray=6)
terrace([(392, 398), (384, 358)], r=40, step=2.6, edge=18, fray=6)
# The harbour with what is left of a mole
bay([(250, 512), (250, 498)], r=22, depth=4, edge=22, fray=4)
plateau([(226, 474), (222, 500)], r=3, y=1.4, edge=5)
# Only the squares of the towns are level, from there the land goes on softly
plateau(home, r=24, y=5, edge=120, fray=5)
plateau(gate, r=36, y=8, edge=14)
plateau([(206, 324), (294, 324)], r=6, y=8, edge=9)
plateau(ash, r=24, y=10, edge=48, fray=4)
plateau(forge, r=54, y=15, edge=34, fray=3)
plateau(market, r=16, y=12, edge=20)
plateau(key, r=9, y=16, edge=14)

# No ash and no vents here, only the course the mountain takes once somebody pulls the stone
volcano((415, 85), lanes={"forge": [(388, 112), (374, 118), (358, 126)]}, dry=True)

view((252, 456))
prop("swingframe", "Pswing", 0)
# The cleft of the keystone, the mountain behind it: whoever has won Sootgate sees it and the fingers in it, in the open room the whole hand
prop("cleftfingers", "Pkey", 0, since="gate_won", until="room")
prop("clefthand", "Pkey", 0, since="room", until="last")
prop("cleft", "Pkey", 0, since="last")
# Somebody has tried before to hold the slope: old supports to both sides of the stone (joke1, end.n10)
prop("supports", "Pkey", 0)
prop("boat", (244, 492), 180)
prop("boat", (258, 494), 167)
prop("boat", (270, 490), 193.4)

TOWNS = BALANCE["towns"]
START = BALANCE["start"]
HELP = BALANCE["help"]


def field(x, z, angle=180):
    return ("field", x, z, angle, 20, 14, {"ripe": 40})


@build
def nature():
    player()
    free = [(home, 56), (gate, 46), (ash, 48), (forge, 68), (market, 18), (key, 14), (house, 22), (ladder, 8), ((70, 292), 16)]
    # Ore in all: about 30 000
    for x, z, r, n in [(420, 380, 26, 15), (60, 180, 24, 15), (240, 110, 20, 14), (262, 90, 14, 6)]:
        rocks((x, z), r, n, size=(0.8, 1.1), spacing=4, free=free)
    for x, z, r, n, species in [(150, 420, 36, 40, "olive"), (350, 420, 36, 40, "olive"), (90, 360, 34, 50, "oak"), (180, 150, 30, 35, "oak")]:
        forest((x, z), r, n, species=species, free=free)
    # Within the first border of the own town
    for spot in [(196, 410), (306, 408), (212, 388), (292, 386)]:
        forest(spot, 11, 8, species="olive", size=(0.75, 1), free=[(home, 42)])
    for spot in [(192, 432), (308, 442), (232, 386), (272, 382), (200, 396), (304, 396)]:
        rock(spot, 1.1)


@build(story=True)
def people():
    tezca = rival_god("tezca", "ash", "cunning", skill=2, unlocked=[
        "house", "hut", "highrise", "tavern", "prison", "pillory", "cave", "granary", "armoury", "archery", "siegeworks", "strongWall", "heal"])
    town("home", home, god=0, threshold=START["hold"], **START["stock"], buildings=[
        ("villa", -20, 8, 90), ("villa", -20, -4, 90), ("villa", -12, -19), ("villa", 0, -20), ("villa", -34, 4, 90), ("villa", 12, -20),
        ("temple", 36, -12, 180), ("armoury", 24, 14, 270), ("pen", -36, -24), field(40, 16), field(-52, 8, 90), field(0, 27)])
    villagers("home", START["people"])
    person("mira", "home", (home.x - 4, home.z + 12), age=27)
    person("oda", "home", (home.x + 4, home.z + 13), age=86)
    person("bero", "home", (home.x - 10, home.z + 12), age=49)
    army("home", "sword", START["platoon"], (home.x - 12, home.z - 26), level=2, angle=180)
    army("home", "bow", START["platoon"], (home.x + 14, home.z - 27), level=2, angle=180)
    # Help is as strong for every history: people of a friend, swords of a vassal, archers for whoever did not get Ioshi's petals
    if flag("friend"):
        villagers("home", HELP["settlers"], at=[(mole.x - 8, mole.z - 6), (mole.x + 8, mole.z - 6)])
    if flag("vassal"):
        army("home", "sword", HELP["swords"], (home.x - 34, home.z + 24), level=HELP["level"], angle=180)
    if not flag("petal"):
        army("home", "bow", HELP["archers"], (home.x + 44, home.z - 24), angle=180)

    town("gate", gate, god=tezca, people="ash", threshold=TOWNS["gate"]["threshold"], food=9000, wood=4000, ore=3000, buildings=[
        ("house", -18, 5, 90), ("house", -18, -7, 90), ("house", -11, -18), ("house", 0, -18), ("hut", 12, -18),
        ("armoury", 22, 12, 270), ("prison", 24, -16, 270), ("pillory", 9, 13), field(-10, -34, 0), field(14, -36, 0)])
    villagers("gate", TOWNS["gate"]["people"])
    # The wall closes the gap in the rock
    wall("gate", [(206, 324), (294, 324)], gate=(250, 324))
    army("gate", "sword", TOWNS["gate"]["guard"], (gate.x, gate.z + 16), level=2)

    town("ash", ash, god=tezca, people="ash", threshold=TOWNS["ash"]["threshold"], food=12000, wood=5000, ore=4000, buildings=[
        # The first one is Oda's
        ("villa", 40, 16), ("house", -18, 8, 90), ("house", -18, -4, 90), ("house", -12, -18), ("house", 0, -18), ("house", 12, -18), ("house", 24, -14, 270),
        ("armoury", 25, 13, 270), ("prison", -34, 0, 90), ("cave", -34, -16, 90), ("pillory", 9, 16), field(0, 32), field(24, 34)])
    villagers("ash", TOWNS["ash"]["people"])
    army("ash", "sword", TOWNS["ash"]["guard"], (ash.x + 4, ash.z + 20), level=2)

    town("forge", forge, god=tezca, people="ash", threshold=TOWNS["forge"]["threshold"], food=20000, wood=12000, ore=12000, buildings=[
        ("highrise", -16, 8, 90, {"storeys": 3}), ("highrise", -16, -3, 90, {"storeys": 3}), ("highrise", -12, -17, 0, {"storeys": 3}),
        ("highrise", 0, -17, 0, {"storeys": 3}), ("highrise", 12, -17, 0, {"storeys": 2}), ("hut", -28, 6, 90), ("hut", -28, -4, 90),
        ("tavern", 24, -26, 270), ("armoury", 24, 14, 270), ("archery", 33, -2, 270), ("siegeworks", -40, 14, 90), ("prison", -30, -24, 90),
        ("cave", -40, -8, 90), ("pillory", 9, 15), ("pillory", -9, 15), ("temple", 0, -40), field(0, 36), field(24, 35)])
    villagers("forge", TOWNS["forge"]["people"])
    # Eight sides around the capital, its gate in the south
    x, z = forge.x, forge.z
    ring = [(x + a, z + b) for a, b in [(-60, -25), (-60, 25), (-25, 60), (25, 60), (60, 25), (60, -25), (25, -60), (-25, -60), (-60, -25)]]
    wall("forge", ring[:5], type="strongWall", gate=(x, z + 60))
    wall("forge", ring[4:], type="strongWall")
    army("forge", "sword", TOWNS["forge"]["guard"] // 2, (x - 8, z + 22), level=4)
    army("forge", "bow", TOWNS["forge"]["guard"] // 2, (x + 14, z + 22), level=4)

    # Later, the wolf
    creature((x + 10, z + 24), god=tezca, species="wolf", name="Später", growth=70, muscle=50, stay=(forge, 35))
    # Six boulders on the old market; like everything of the story the hand may lift them everywhere
    for n, (a, b) in enumerate([(0, 0), (6, 3), (-6, 3), (4, -6), (-5, -5), (0, 8)]):
        rock((market.x + a, market.z + b), 1, name=f"market{n + 1}")
    creature((home.x + 26, home.z + 32), growth=55)
    # The old paved roads: from the harbour through Sootgate to Highforge, and from Sootgate to Ashground
    road([(256, 409), (247, 399), (235, 388), (238, 373), (240, 360), (244, 345), (249, 331), (249, 318), (237, 314), (224, 309), (219, 295), (217, 281), (221, 266), (224, 253), (227, 238), (235, 227), (247, 219), (261, 213), (275, 207), (288, 202), (298, 191), (291, 179), (284, 168), (289, 155), (298, 144)])
    road([(217, 288), (212, 280), (202, 272), (188, 267), (174, 267), (160, 268), (147, 271), (133, 272), (119, 270), (106, 268), (96, 258), (96, 245), (108, 234)])
