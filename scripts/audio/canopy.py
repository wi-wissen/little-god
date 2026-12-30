"""Render additions for the three companions, living wonders and Kambari."""
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, resample_poly, sosfilt

HERE = Path(__file__).resolve().parent
RAW = HERE.parents[1] / 'raw/audio/originale/wonders'
DEST = HERE / 'work/schnitte'
S = 32000
counts = defaultdict(int)


@lru_cache(None)
def source(name):
    path = HERE / 'creatures' / (name + '-01.wav') if '/' in name else RAW / (name + '.wav')
    if name == 'heal':
        path = RAW.parents[1] / 'schnitte/power/heal-01.wav'
    rate, x = read(path)
    x = x.astype(float) / 32768
    if x.ndim > 1:
        x = x.mean(axis=1)
    return resample_poly(x, S, rate)


def trim(x, attack, release):
    for y, seconds in [(x, attack), (x[::-1], release)]:
        n = min(len(x) // 2, round(seconds*S))
        y[:n] *= np.sin(np.linspace(0, np.pi/2, n))**2
    return x


def cut(name, a=0, b=None, speed=1, low=65, high=9900, fade=.07):
    x = source(name)[round(a*S):None if b is None else round(b*S)]
    x = resample_poly(x, 100, round(speed*100))
    x = sosfilt(butter(3, [low, high], btype='bandpass', fs=S, output='sos'), x)
    trim(x, .009, fade)
    return x / np.max(abs(x))


def mix(*layers):
    y = np.zeros(max(round(t*S)+len(x) for t, x, gain in layers))
    for t, x, gain in layers:
        i = round(t*S)
        y[i:i+len(x)] += gain*x
    return y


def bed(x, seconds=.85):
    n = round(seconds*S)
    a = np.linspace(0, np.pi/2, n)
    return np.r_[x[n:-n], x[-n:]*np.cos(a)+x[:n]*np.sin(a)]


def add(key, *takes, loop=False):
    for x in takes:
        if loop:
            x = bed(x)
            level = .061 / x.std()
        else:
            nz = np.flatnonzero(abs(x) > abs(x).max()*.012)
            x = trim(x[max(0, nz[0]-290):nz[-1]+2200].copy(), .002, .033)
            blocks = np.pad(x, (0, 1600-len(x)%1600)).reshape(-1,1600)
            level = .145 / np.sqrt((blocks**2).mean(axis=1).max())
        y = x*min(level, .81/abs(x).max())
        folder = DEST / bank
        folder.mkdir(parents=True, exist_ok=True)
        counts[key] += 1
        write(folder / f'{key}-{counts[key]:02}.wav', S, np.int16(y*32767))


# Preserve the original performances as take 01 in scripts/audio/creatures.
for bank in ('deer', 'panda', 'penguin'):
    for mood in ('Call', 'Happy', 'Roar'):
        counts[bank + mood] = 1
    old = lambda suffix, speed: cut(bank+'/'+bank+suffix, speed=speed)
    if bank == 'deer':
        add('deerCall', mix((0, cut('stag', .3, .92), 1), (.2, old('Call', .96), .42)))
        add('deerHappy', mix((0, cut('stag', 2.8, 3.42, .83), 1), (.44, cut('stag', .31, .87, .92), .67)))
        add('deerRoar', mix((0, cut('stag', 4.86, 5.94, .8), .83), (.53, old('Roar', .93), .75)))
        add('deerHurt', cut('stag', 4.91, 5.57, 1.24))
        add('snort', cut('deer/deerHappy', .02, .8, 1.08), cut('deer/deerHappy', .91, 2.13, .91))
        for a,b,p in [(.74, 1.24, .71), (2.49, 3, .78), (4.01, 4.71, .8)]:
            add('hoof', mix((0, cut('hoof',a,b,p), 1), (.055, cut('hoof',1.57,1.9,.86), .48)))
    elif bank == 'panda':
        add('pandaCall', cut('bear', 2.6, 4.12, 1.13))
        add('pandaHappy', cut('bear', .28, 2.45, .96))
        add('pandaRoar', cut('bear', 4.75, 6.7, .84))
        add('pandaHurt', cut('bear', 2.65, 3.44, 1.33, fade=.16))
        add('bamboo', cut('bamboo', 0,.95), cut('bamboo', .96,1.77,.85), cut('bamboo',1.83,2.95,.94))
        for a,p in [(0,.64),(2.65,.53)]:
            add('sit', mix((0,cut('flipper',a,a+.8,p,43,1350),1),(.1,cut('bamboo',3.13,4.27,.85),.17)))
    else:
        add('penguinCall', cut('rook', 4.62, 6.2, 1.12))
        add('penguinHappy', mix((0,old('Call',1.04),.85),(.91,cut('rook',.84,2.34,1.2),.59)))
        add('penguinRoar', cut('rook', .81, 2.6, .76))
        add('penguinHurt', cut('rook', 4.71,5.51,1.29,fade=.17))
        for a,p in [(0,1.09),(2.67,1.21)]:
            add('flap', cut('flipper',a,a+.78,p))
        for a,b,p in [(0,.75,.9),(2.68,3.54,.8),(2.61,3.56,1.06)]:
            add('waddle', mix((0,cut('flipper',a,b,p,85,3400),1),(.09,cut('hoof',1.91,2.38,p),.31)))

bank = 'roots'
for i,(a,b,c,d) in enumerate([(1.63,2.38,.8,2.24),(2.42,3.34,2.21,3.85),(4.33,5.61,3.86,5.68)]):
    leaf = cut('sprout',a,b,1.09-.13*i)
    root = cut('snare',c,d,.88-.08*i)
    add('leaf', leaf)
    add('bloom', mix((0,leaf,.7),(.13,cut('bamboo',3.09,4.64,.85+.08*i),.43),
                     (.24,trim(root[::-1].copy(),.15,.22),.34)))
    add('bind', mix((0,root,1),(.07,cut('rift',.4,1.33,.81+i*.07,45,520,.36),.55)))
    add('sever', mix((0,cut('sever',2.66 if i==1 else 0,3.55 if i==1 else .9,.86+i*.15),1),
                     (.13,leaf,.3)))

bank = 'hail'
add('ice',cut('ice',.07,8.36,.98,230,8700),loop=True)
for i,(a,b) in enumerate([(.32,1.2),(2.41,3.33),(4.83,5.74),(.33,1.06)]):
    spray = cut('ice',i*1.7+.17,i*1.7+.83,.95+i*.08)
    stone = cut('pellets',a,b,1.23-i*.08)
    add('sleet', mix((0,spray,1),(.045+.073*i,stone,.42)))
    add('hailHit', mix((0,cut('pellets',a,b,.81-.05*i),1),(.06,spray,.52),
                       (.12+.04*i,cut('pellets',2.48,3.23,.99+i*.05),.67)))

bank = 'canopy'
add('canopy', mix((0,cut('crown',.1,9.82,1.19,84,3100),.7),
                  (0,cut('grass',.24,8.41,1,320,6700),.66))[:8*S],loop=True)
for i in range(2):
    glow = cut('heal', .39, 2.77, .76+i*.08, 150, 2600, .56)
    wood = cut('rise',.18+i*.9,4.65,.89+i*.12,46,4400,.54)
    leaves = cut('snare',1.07,5.4,1.05+i*.13,180,8200,.45)
    add('treeRise', mix((0,wood,.75),(.14,cut('break',.25,2.7,.67+i*.13,38,580,.62),.44),
                        (.5,glow,.33),(.58,leaves,.45),(2.25,cut('grass',1,4,1.1),.2)))
    add('treeFall',mix((0,cut('break',.24,3.58,.81+i*.14),1),
                       (.48,cut('rift',4.38,7.36,.85+i*.16,42,1700,.48),.43)))
    add('treeFade',mix((0,trim(wood[::-1].copy(),.56,.91),.08),(.35,leaves,.10),
                       (.31,trim(glow[::-1].copy(),.42,.83),.39),
                       (.5,trim(cut('grass',1,5,1.1),.36,.87),.14)))
for i in range(3):
    add('renew',mix((0,trim(cut('grass',i,i+2.25,1+i*.09),.45,.63),.17),
                    (.05,trim(cut('heal',.54,2.77,.89+i*.08,170,1700,.55),.45,.65),.23),
                    (.23,cut('sprout',2.41+i*.94,3.31+i*.94,1.18),.16),
                    (0,trim(cut('crown',i*2,i*2+2,1.5,130),.27,.46),.17)))

bank = 'fault'
add('fault', cut('rift',1.05,6.54,.79,42,920),loop=True)
for i,a in enumerate([.33,1.65,3.55,5.54]):
    add('fissure',mix((0,trim(cut('rift',a,a+1.63,.88+.07*i,42,5400),.058,.42),1),
                      (.07,cut('break',.5+i*.38,1.4+i*.38,.7+.1*i),.49)))

bank = 'terraces'
add('dryGrass',cut('grass',.12,9.78,.93,210,8200),loop=True)
add('crickets',cut('dusk',.05,8.81,.91,480,7500),loop=True)
add('hornbill',cut('birds',.85,1.81,.83),cut('birds',2.08,3.47,.72),cut('birds',4.49,5.75,.91))
add('jug',cut('ware',.79,1.98,.83),cut('ware',2.88,3.84,.93),cut('ware',4.06,5.05,1.05))
add('wicker',mix((0,cut('bamboo',3.65,5.23,.82,270,4800),.7),(.41,cut('ware',.75,1.17,.77),.43)))
