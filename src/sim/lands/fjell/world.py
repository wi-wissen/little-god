# Land 3: Fjell (docs/kampagne/heimkehr/land-3.md). Two chains of mountains cut the north-east off; between their ends lies the Echo valley,
# the only way for the army of Hromm. His town Grimholt stands on a rock with one ramp in the south, a wall and a gate across it.
# The own town lies near the bay in the south-west, Icenose beside a frozen lake in the north-west, Murrdal south of chain B.

# snow: it lies from this height on
land(no=3, style="fjell", seed=31, snow=19)

home = place("town", 130, 380)
grim = place("grim", 370, 130)
ice = place("ice", 150, 150)
murr = place("murr", 350, 330)
echo = place("Pecho", 250, 200)
mayor = place("Pmayor", 150, 168)
gap = place("Pwall", 372, 366)
peak = place("Ppeak", 224, 124)
gate = place("Pgate", 370, 186)
place("lake", 112, 192)
# The clamp in the block that carries the wall above the houses of Murrdal
place("Pclamp", 362, 367.6)
# Behind the gate of Grimholt: where the drum calls the guards down, and the fire at which the relief warms itself
place("Pguard", 384, 178)
place("Pguard2", 380, 176)
place("Pfire", 386, 150)
place("Pfire1", 388, 151)
place("Pfire2", 384.5, 151.5)
place("Pgirl", 253, 203)
# The mill in the valley between the own town and Murrdal: miller, the yard, Veit's house
mill = place("Pmill", 218, 386)
place("Pmiller", 220, 391)
place("Phatch", 217, 392.5)
place("Pyard", 224, 391)
place("Pveit", 233, 390)
# A guard sleeps standing in the snow, a fire burns a few steps away (k1). Outside of the wall is the wrong side
place("Pdozer", 399, 167)
place("Pcamp", 394, 160)
# A snowman without a head, two children, and the head far up on the slope (k2)
place("Pball", 221, 171)
place("Pbody", 211, 194)
place("Pkid1", 208, 196)
place("Pkid2", 214, 197)
place("Pout1", 370, 204)
place("Pout2", 398, 198)
place("Pout3", 342, 198)

island((256, 256), r=233, h=6, fray=14, beach=36)
rolling(h=11, long=130, knoll=3, cell=36, dell=2)
# Chain A down to the north coast, chain B to the east coast, both too steep to climb
CHAIN_A = [(196, 10), (206, 34), (199, 60), (214, 82), (222, 100), (223, 124), (235, 150)]
CHAIN_B = [(270, 250), (300, 243), (330, 253), (366, 242), (402, 249), (440, 238), (470, 245), (500, 240)]
massif(CHAIN_A, r=48, h=58, cell=26, rough=520)
massif(CHAIN_B, r=42, h=54, cell=24, rough=520)
# Rain has formed all of it; what people and the story need comes after
erode(steps=8, force=900, creep=160)
ledges(step=8, force=900)
erode(steps=4, force=1300, creep=0)
# A crown of rock along both chains: nobody gets over a saddle
cliff(CHAIN_A, r=8, h=17, edge=8, fray=7, cell=15)
cliff(CHAIN_B, r=8, h=17, edge=8, fray=7, cell=15)
plateau(peak, r=6, y=64, edge=12)
# The Echo valley between their ends
plateau([(286, 186), (250, 200), (214, 226)], r=14, y=9, edge=26, fray=6)
# Grimholt on its rock, the ramp in the south
plateau([(300, 120), (320, 180), (370, 214), (424, 190), (440, 130), (400, 72), (340, 72), (300, 120)], r=14, y=6, edge=20, fray=8)
# A rock with noses and notches, broken steps before it
plateau([(312, 96), (318, 132)], r=12, y=12, edge=9, fray=7, cell=16)
plateau([(428, 168), (442, 140)], r=10, y=13, edge=8, fray=6, cell=16)
plateau([(396, 66), (372, 60)], r=9, y=14, edge=8, fray=6, cell=16)
plateau([(348, 104), (392, 132), (350, 132), (390, 100)], r=33, y=21, edge=8, fray=11, cell=21)
plateau(grim, r=48, y=21, edge=8)
plateau([(370, 170), (370, 188)], r=12, y=20, edge=8)
plateau([(370, 203), (370, 207)], r=8, y=13, edge=10)
bay((82, 452), r=24, depth=7, edge=36, fray=5)
# Only the squares of the towns are level, from there the land goes on softly
plateau(home, r=20, y=7, edge=84, fray=4)
plateau(ice, r=24, y=8, edge=52, fray=4)
# All water lies at sea level: a wide shallow hollow leads down to the lake
plateau("lake", r=17, y=1.2, edge=66, fray=6)
lake("lake", r=14, depth=3, edge=12, fray=3)
plateau([(350, 330), (372, 362)], r=20, y=7, edge=40, fray=4)

view((142, 404))
prop("boat", (103, 423), 61.5)
prop("boat", (115, 432), 79.1)
prop("campfire", "Pcamp", 0)
prop("snowbody", "Pbody", 0)
prop("campfire", "Pfire", 0)
prop("mill", "Pmill", 0)
prop("cottage", (235, 384), 350)
# Twenty sacks for Veit. Ten of them pay for the deed; if nobody does it, all twenty lie on his cart by sunset
prop("sackrow", (223.5, 387), 0, until="settled")
prop("sackrow", (223.5, 388.6), 0, until="handed")
prop("sackcart", (229, 388), 80, since="settled")
prop("veithat", (232.5, 388), 40, since="eaten")


@build
def nature():
    player()
    free = [(home, 58), (ice, 38), (murr, 40), (grim, 54), (echo, 24), (mayor, 8), (gap, 36), (gate, 26)]
    # Little ore: about 7000 in all
    for spot in [(60, 350), (300, 285)]:
        rocks(spot, 18, 4, size=(0.9, 1.3), spacing=5, free=free)
    # Nothing but pines up here
    for x, z, r, n in [
        (90, 300, 40, 60), (210, 330, 40, 55), (420, 330, 34, 45), (300, 170, 26, 30), (100, 120, 28, 26), (290, 410, 30, 30), (420, 90, 22, 18),
        (190, 230, 26, 24),
    ]:
        forest((x, z), r, n, species="pine", free=free)
    # Within the first border of the own town
    for spot in [(84, 368), (104, 336), (152, 334), (176, 362), (172, 404)]:
        forest(spot, 11, 7, species="pine", size=(0.75, 1), free=[(home, 42)])
    for spot in [(84, 380), (120, 334), (176, 384)]:
        rock(spot, 1.25)


@build(story=True)
def people():
    hromm = rival_god("hromm", "fjell", "warlike", skill=1, unlocked=["house", "armoury", "archery"])

    town("home", home, god=0, food=3000, wood=5000, ore=1000, buildings=[
        ("villa", -24, 8, 90), ("villa", -24, -6, 90), ("villa", -12, -24), ("field", 12, 34, 180, 20, 14), ("field", -12, 34, 180, 20, 14)])
    villagers("home", 28)
    person("mira", "home", (home.x - 4, home.z + 13), age=13)
    person("oda", "home", (home.x + 5, home.z + 13), age=72)

    town("ice", ice, people="fjell", village=True, altar=False, threshold=BALANCE["ice"]["threshold"], food=1000, wood=500, buildings=[
        ("house", -18, 4, 90), ("house", 18, 2, 270), ("field", 0, -24, 0, 18, 12)])
    person("icenose", "ice", (mayor.x + 3, mayor.z + 2), age=44)
    villagers("ice", BALANCE["ice"]["people"] - 1)

    town("murr", murr, people="fjell", village=True, altar=False, threshold=BALANCE["murr"]["threshold"], food=1200, wood=700, ore=200, buildings=[
        ("house", -18, 4, 90), ("house", 18, 2, 270), ("house", 2, -19), ("field", -32, -14, 90, 16, 14), ("field", 32, -16, 270, 16, 14)])
    person("grit", "murr", (gap.x, gap.z - 3), age=58)
    villagers("murr", BALANCE["murr"]["people"] - 1)
    # Thirty years of work, one stone missing
    wall("murr", [(342, 366), (367, 366)])
    wall("murr", [(377, 366), (402, 366)])

    town("grim", grim, god=hromm, people="fjell", threshold=BALANCE["grim"]["threshold"], food=3500, wood=4000, ore=4000, buildings=[
        ("house", -18, 6, 90), ("house", -12, -22), ("house", 2, -22), ("house", 14, -22), ("house", -20, -10, 90),
        ("armoury", 24, 14, 270), ("archery", 40, 4, 270), ("storehouse", 30, -8, 270),
        ("field", 0, 32, 180, 20, 14), ("field", -26, 24, 180, 18, 14)])
    person("hromm", "grim", (grim.x, grim.z + 12), age=48)
    person("ulf", "grim", (grim.x + 6, grim.z + 12), age=26)
    villagers("grim", BALANCE["grim"]["people"] - 2)
    wall("grim", [(340, 188), (400, 188)], gate=(370, 188))

    # The rocks that spoil the echo
    for x, z in [(-9, -3), (-4, 5), (1, -5), (5, 4), (10, -2)]:
        rock((echo.x + x, echo.z + z), 1.1, toy=False)
    creature((home.x + 26, home.z + 10), growth=12)
    herd("deer", (200, 400), 6)
    herd("sheep", (90, 250), 6)
    herd("deer", (300, 360), 5)
