# Land 2: the small bay (docs/kampagne/heimkehr/land-2.md). The own town lies above a deep bay in the south-west. On the flat east beach
# the salt people of Salthook, on the high plain in the north Overtop, between them an old stair. No enemy: both join whoever
# impresses them, helps them or frightens them.

land(no=2, style="cove", seed=23, snow=70)

home = place("town", 170, 330)
salt = place("salt", 395, 380)
over = place("over", 330, 140)
stair = place("Pstair", 362, 260)
sign = place("Psign", 364, 290)
speech = place("Pspeech", 330, 158)
cape = place("Pcape", 446, 252)
bench = place("Pbench", 372, 362)
smoke = place("Psmoke", 372, 390)
# The fish stand: pan and side of the scales, buyer, the way of the inspector home, the quay with Hein's boat before it
stall = place("Pstall", 418, 394)
place("Ppan", 417.3, 393.7)
place("Pside", 419.1, 393.7)
place("Pmonger", 418.2, 395.9)
# A bench that sees nothing but a wall
place("Pwall2", 372, 367)
place("Pbuyer", 418, 391.2)
place("Pbuyer2", 421, 391.5)
quay = place("Pquay", 425.5, 372)
place("Prow", 430.5, 372)
place("Pdoor", 402, 352)
place("Pdoor2", 384, 352)
# Before the smokehouse
place("Pdoor3", 381, 394)
place("Ptub", 387, 381)
# Where the sheet of the speech lands
place("Psheet", 335, 165)
# Both ends of the stair, where carriers and guides wait, and the way round through the own town
place("Plow", 373, 319)
place("Plow2", 376, 321)
place("Phigh", 356, 210)
place("Phigh2", 353, 208)
place("Pround", 190, 342)
# A shirt in the crown of a tree, below it its owner, beside it a flagpole without a flag (k1)
place("Pcrown", 164, 264)
place("Pcold", 167, 267)
place("Ppole", 178, 268)
# Somebody fishes in the brook (k2)
place("Pangler", 206.2, 385.9)
place("Pstream", 210.4, 389)
place("Pbucket", 205, 387)
place("Pspare", 197, 383)

island((256, 256), r=215, h=4, fray=24, beach=60)
# The high plain, steep towards the south, with hills of its own
plateau([(246, 118), (330, 140), (370, 132)], r=34, y=13, edge=54, fray=12)
rolling(h=8, long=130, knoll=5, cell=50, dell=2)
# A back divides the island from the high plain down to the south coast; the way to Salthook leads over its saddle
massif([(252, 176), (266, 214), (260, 244)], r=88, h=25, cell=76, rough=160)
massif([(280, 318), (286, 350), (286, 376)], r=84, h=22, cell=76, rough=160)
# West of it a brook has dug its valley down to the bay
valley([(206, 172), (218, 214), (212, 252), (224, 290), (226, 318)], r=8, depth=7, edge=56, fray=8, cell=34)
massif([(222, 84), (250, 74), (276, 62)], r=54, h=30, cell=30, rough=640)
# The west falls steeply into the sea
cliff([(74, 176), (52, 224), (50, 268), (70, 306)], r=20, h=17, edge=22, fray=8)
cliff([(264, 190), (312, 200), (340, 204)], r=8, h=8, edge=14, fray=5)
# Rain has formed all of it; what people and the story need comes after
erode(steps=8, force=620, creep=320)
ledges(step=7, force=700)
erode(steps=3, force=700, creep=240)
# The stair: an even slope from the plain down to the beach
plateau([(356, 212), (360, 236)], r=8, y=12, edge=18)
plateau(stair, r=8, y=9, edge=18)
plateau([(366, 286), (374, 316)], r=8, y=5, edge=20)
# The flat east with its cape
plateau(cape, r=12, y=7, edge=26)
bay((105, 425), r=34, depth=7, edge=46, fray=6)
plateau([(140, 392), (166, 398)], r=6, y=1.1, edge=16)
# Only the squares of the towns are level, from there the land goes on softly
plateau(home, r=20, y=6.5, edge=62, fray=4)
plateau(over, r=20, y=19, edge=64, fray=4)
plateau([(385, 360), (388, 394)], r=22, y=2.4, edge=52, fray=4)
# The brook at the bottom of the valley; its last part, below the way to Salthook, carries water
plateau([(226, 318), (232, 346), (224, 370)], r=5, y=3, edge=74, fray=6)
plateau([(224, 370), (208, 392), (180, 408)], r=6, y=1.1, edge=62, fray=6)
river([(228, 356), (223, 372), (209, 390), (193, 401), (166, 412), (136, 420)], r=1.5, depth=0.9, edge=6, fray=2, cell=9)

view((180, 354))
prop("boat", (130, 397), 61.5)
prop("boat", (148, 406), 79.1)
prop("boat", (440, 416), 263.7)
prop("flagpole", "Ppole", 0)
prop("rod", (207.1, 386.7), 55, until="k2.b")
# With a rock on the bucket one bites; with a rock in the brook three lie in the grass
prop("rodbite", (207.1, 386.7), 55, since="k2.b")
prop("threefish", (203.4, 385.2), 20, since="k2.g")
# What the quarrel is about: salt fish below
prop("fishrack", (383, 396), 15)
prop("fishstall", "Pstall", 0)
prop("fishbaskets", (365.4, 261.5), 15, since="q1.g")
# Hein's boat comes in where the two of them look
prop("boat", (474, 261), 300, since="cape")
prop("boat", (374, 446), 20, since="view")
# Everybody sets out: on top of the first basket lies a fish
prop("openbasket", (176, 316), 20, since="goal")
prop("bucket", "Pbucket", 0, until="k2.b")
# The old stair everybody argues about, step by step from the plain down to the beach; near its middle there is a landing
for i in range(42):
    z = 212 + i * 2.5
    x = 356 + 4 * (z - 212) / 24 if z < 236 else 360 + 2 * (z - 236) / 24 if z < 260 else 362 + 12 * (z - 260) / 56
    prop("step", (x, z), 6 if z < 236 else 3 if z < 260 else 12)


@build
def nature():
    player()
    free = [(home, 60), (salt, 40), (over, 42), (stair, 14), (cape, 14), (speech, 12), (bench, 8), (smoke, 16), (stall, 8)]
    for x, z, r, n in [(268, 118, 22, 5), (196, 196, 22, 4), (350, 290, 24, 5), (330, 210, 26, 5)]:
        rocks((x, z), r, n, spacing=5, free=free)
    for x, z, r, n, species in [
        (90, 250, 40, 60, None), (246, 236, 36, 50, None), (300, 330, 28, 30, None), (240, 90, 30, 30, "pine"),
        (170, 170, 30, 30, None), (420, 180, 24, 20, None), (330, 420, 24, 20, None), (80, 340, 22, 20, None), (376, 96, 22, 18, "pine"),
    ]:
        forest((x, z), r, n, species=species, free=free)
    # Within the first border of the own town
    for spot in [(124, 320), (146, 288), (198, 292), (216, 336), (132, 356)]:
        forest(spot, 11, 7, size=(0.75, 1), free=[(home, 42)])
    for spot in [(216, 316), (126, 336), (170, 282), (208, 358), (150, 376)]:
        rock(spot, 1)


@build(story=True)
def people():
    town("home", home, god=0, food=2500, wood=4000, ore=500, buildings=[
        ("villa", -24, 8, 90), ("villa", -24, -6, 90), ("villa", -12, -24), ("field", 12, 34, 180, 20, 14)])
    person("mira", "home", (home.x - 4, home.z + 13), age=11)
    person("oda", "home", (home.x + 5, home.z + 12), age=70)
    person("bero", "home", (home.x + 8, home.z + 14), age=33)
    villagers("home", 21)

    town("salt", salt, village=True, altar=False, threshold=BALANCE["salt"]["threshold"], food=900, wood=500, buildings=[
        ("hut", 1, -18), ("hut", 16, -7, 270), ("hut", 16, 5, 270), ("field", 8, 28, 180, 18, 12)])
    building("salt", "storehouse", smoke, 90, tag="smokehouse")
    person("lotte", "salt", (bench.x + 2, bench.z + 2), age=61)
    person("hein", "salt", (bench.x - 2, bench.z + 2), age=64)
    villagers("salt", BALANCE["salt"]["people"] - 2)

    town("over", over, village=True, altar=False, threshold=BALANCE["over"]["threshold"], food=1500, wood=900, ore=200, buildings=[
        ("house", -18, 4, 90), ("house", 18, 6, 270), ("house", 2, -20), ("field", 24, -14, 270, 16, 14), ("field", -24, -24, 90, 16, 14)])
    person("pim", "over", (speech.x, speech.z + 2), age=52)
    villagers("over", BALANCE["over"]["people"] - 1)

    relic("bench", bench)
    creature((home.x + 26, home.z + 10), growth=6)
    herd("sheep", (250, 300), 7)
    herd("deer", (290, 200), 5)
