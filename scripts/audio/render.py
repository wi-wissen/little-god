"""Rebuild 32 kHz PCM cuts from the original stereo takes in raw/audio."""

import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt, resample_poly
from collections import defaultdict
import tempfile
import island, lion, magic, storm, takes
from pathlib import Path


def render(source, output, dest):
    raw = source / "originale"
    for name in ["island", "takes", "magic"]:
        (dest / name).mkdir()
    for part in [island, lion, storm, takes]:
        part.render(raw, dest)
    magic.render(source / "vorstufen", dest / "magic")
    s = 32000

    banks = defaultdict(list)
    N = lambda t: round(t * s)

    def fade(x):
        return np.sin(np.clip(x, 0, 1) * np.pi / 2) ** 2

    def src(file, a=0, b=None, r=1, lo=43, hi=13900, stereo=False, rev=False):
        if file.startswith("raw/"):
            p = raw / file[4:]
        elif "/" in file:
            p = dest / file
        else:
            p = raw / "produktion" / file
        p = p.with_suffix(".wav")
        rate, x = read(p)
        if rate != 48000:
            raise ValueError(f"{p} must use 48 kHz")
        x = x[round(rate * a) : round(rate * b) if b else None].astype(float) / 32768
        if x.ndim == 1:
            x = x[:, None]
        if not stereo:
            x = x.mean(axis=1, keepdims=True)
        if rev:
            x = x[::-1]
        x = resample_poly(x, 200, round(300 * r), axis=0)
        x = sosfilt(butter(2, [lo, hi], fs=s, btype="bandpass", output="sos"), x, axis=0)
        x *= fade(np.arange(len(x))[:, None] / N(0.004)) * fade(
            np.arange(len(x))[::-1, None] / min(N(0.055), len(x) * 0.25)
        )
        return x / np.max(abs(x))

    def layer(*parts):
        x = np.zeros((max(N(t) + len(p) for t, g, p in parts), 1))
        for t, g, p in parts:
            x[N(t) : N(t) + len(p)] += g * p
        return x

    def add(key, *parts):
        for x in parts:
            if type(x) == str:
                x = src(x)
            if type(x) == tuple:
                x = src(*x)
            # Normalise over the loudest 200 ms, retain transient headroom
            m = min(len(x), N(0.2))
            a = np.r_[0, np.cumsum(np.mean(x * x, axis=1))]
            x = x * min(0.83 / abs(x).max(), 0.16 / np.sqrt((a[m:] - a[:-m]).max() / m))
            assert np.isfinite(x).all() and len(x) > N(0.04), key
            banks[bank].append((key, x))

    def cuts(key, file, ts, r=1, hi=12900):
        for a, b in ts:
            add(key, (file, a, b, r, 60, hi))

    def bed(key, file, r=1, hi=11800, a=0, b=None, d=0.7):
        x = src(file, a, b, r, 55, hi, True)
        m = N(d)
        ramp = fade(np.arange(m)[:, None] / m)
        x = np.vstack([x[m:-m], x[-m:] * np.sqrt(1 - ramp) + x[:m] * np.sqrt(ramp)])
        add(key, x)

    bank = "coast"
    bed("air", "wind", 0.96, 4900)
    bed("surf", "sea", 0.93, 10300, 0.4)
    bed("grove", "leaves", 1, 8700)
    bed("stream", "stream", 0.92)
    bank = "sky"
    bed("rain", "rain", 0.91)
    bed("night", "night", 0.84, 5600)
    bed("gale", "vortex", 0.87, 6000)
    bank = "hearth"
    bed("square", "market", 0.97, 3500)
    bed("prayer", "hush", 0.96, 3000)
    bed("flame", "fire", 1)
    bank = "war"
    bed("army", "march", 0.97, 8200, 0.12, 6.53, 0.39)
    bed("battle", "battle", 0.95, 3400)
    bed("magma", "lava")
    bank = "hands"
    I = "island/"
    A = "raw/auswahl/"
    K = "takes/"
    G = "raw/gewitter/"
    W = "magic/"
    add(
        "tree",
        I + "01-Pinie",
        ("raw/insel/baum", 1.31, 2.27, 0.72),
        layer((0, 1, src("raw/insel/baum", 0.13, 0.91, 0.72)), (0.17, 0.55, src("grain", 0.1, 0.69, 0.66))),
    )
    add(
        "stone",
        I + "02-Feldstein",
        ("rock", 0.02, 1.05, 0.82),
        layer((0, 1, src("rock", 0.02, 0.57)), (0.067, 0.58, src("raw/insel/stein", 0.239, 0.91, 0.88))),
    )
    add(
        "wood",
        I + "03-Holzstapel",
        ("raw/insel/stamm", 0.26, 0.68, 0.67),
        layer(
            (0, 1, src("raw/insel/stamm", 0.26, 0.64)), (0.13, 0.41, src("raw/insel/stamm", 0.265, 0.7, 0.81))
        ),
    )
    add("splash", I + "04-Wassersprung", ("raw/insel/wasser", 0.04, 1.58, 1.1), ("water", 1.95, 4.2, 1.09))
    add("food", K + "03-Kornspeicher-A", K + "03-Kornspeicher-B")
    cuts("sift", A + "weizen", [(0.06, 1.05), (1.72, 2.75)], 0.88)
    cuts("gravel", "roll", [(0.12, 0.7), (1, 1.66), (2.18, 2.8)], 0.97)
    cuts("throw", A + "flug", [(0.15, 0.88), (1.88, 2.6)], 0.94)
    cuts("lift", "grain", [(0, 0.64), (1.05, 1.8), (2.36, 3.3)], 1.26, 6500)
    cuts(
        "step",
        "steps",
        [
            (0.32, 0.68),
            (0.68, 0.99),
            (1, 1.37),
            (1.39, 1.7),
            (1.74, 2.12),
            (2.13, 2.54),
            (2.86, 3.44),
            (3.68, 4.13),
            (4.44, 4.97),
            (5.14, 5.75),
            (5.94, 6.57),
        ],
    )
    cuts("bash", "bash", [(0.02, 0.84), (1.76, 2.63), (3.54, 4.29)])
    bank = "village"
    add("hammer", *[I + "Hammer-" + str(i) for i in [1, 2, 3]])
    cuts("axe", "axe", [(0.215, 0.71), (3.38, 4.05)], 0.85)
    cuts("mine", "pick", [(0.22, 0.84), (1.39, 2), (2.64, 3.37), (3.95, 4.81)], 0.87, 8800)
    cuts("cut", "grain", [(0, 0.73), (1, 1.95), (2.36, 3.51), (3.92, 5.39)])
    cuts("bird", "birds", [(0.17, 2.38), (4.34, 6.25)], 0.88)
    add("sheep", ("sheep", 1.57, 2.7, 0.96))
    cuts("hen", "hens", [(0, 1.77), (4.32, 5.99)])
    add("cheer", ("cheer", 0.01, 2.42, 0.97, 104, 6600), ("cheer", 2.52, 5.99, 1, 104, 6600))
    add("gasp", ("panic", 0.15, 0.6), ("chatter", 0, 1.37))
    add("panic", ("panic", 0.5, 2.97, 0.94, 90, 4800))
    cuts("board", "rumble", [(0.59, 1.7), (2.4, 3.43), (4.5, 5.85)])
    bank = "ui"
    cuts(
        "click",
        "click",
        [(0.09, 0.21), (0.25, 0.39), (0.5, 0.71), (0.75, 0.93), (1.01, 1.18), (1.37, 1.53)],
        0.75,
        6800,
    )
    cuts("coins", "coins", [(0.13, 0.71), (1.72, 2.05), (2.91, 3.49), (4.3, 4.68)], 0.82, 6200)
    cuts("paper", "page", [(0.53, 1.29), (2.93, 3.82)], 1.17)
    add(
        "discover", layer((0, 0.45, src("page", 0.54, 1.31, 1.3)), (0.09, 0.84, src("heal", 0.32, 1.82, 1.6)))
    )
    bank = "body"
    cuts("paw", "paws", [(0.1, 0.91), (2.01, 2.82), (3.89, 4.81), (5.75, 6.75)])
    cuts("chew", "chew", [(0.06, 0.87), (1, 1.99), (2.1, 3.24), (3.32, 4.54), (4.58, 5.72)], 0.88)
    cuts("snore", "snore", [(0.21, 3.1), (3.25, 4.42), (4.85, 6.11), (6.37, 7.77)])
    cuts("breath", "lion", [(7, 8.85)])
    bank = "lion"
    add("lionHappy", *[("./lion-happy-" + str(i), 0, 3) for i in [1, 2, 3]])
    cuts("lionCall", "lion", [(0.21, 1.38), (1.58, 2.84)])
    add("lionRoar", ("lion", 3.08, 6.56))
    cuts("lionHurt", "hurt", [(0, 1.74), (4.92, 6.85)], 0.8)
    bank = "tiger"
    cuts("tigerCall", "tiger", [(0.28, 1.81), (1.86, 3.39), (4.22, 5.13)])
    add("tigerRoar", ("tiger", 5.14, 8.98))
    cuts("tigerHurt", "hurt", [(2.54, 4.21), (5.07, 6.96)], 0.96)
    bank = "wolf"
    add("wolfRoar", K + "01-Wolf-A", K + "01-Wolf-B")
    cuts("wolfCall", "wolfvoc", [(0.84, 2.98), (7.29, 7.82), (7.84, 8.76)], 0.9)
    bank = "ape"
    cuts("apeCall", "ape", [(0.39, 0.89), (1.2, 1.64), (1.92, 2.95), (3.08, 3.68), (5.44, 6.3)], 0.85)
    add("apeRoar", ("ape", 4.02, 5.39, 0.82))
    bank = "cow"
    cuts("cowCall", "cow", [(0.82, 2.11), (2.86, 4.58)], 0.95)
    add("cowRoar", ("cow", 5.4, 7.56, 0.86))
    bank = "combat"
    cuts("blade", "clash", [(0.05, 0.57), (2.9, 3.48), (5.72, 6.65)], 0.85, 9500)
    cuts("siege", "catapult", [(0, 2.1), (2.59, 4.84)])
    add("horn", ("warhorn", 0.05, 3.57, 0.69, 74, 3000))
    add(
        "arrow",
        *[
            layer(
                (0, 0.83, src(A + "bogen", 0.947, 1.38, r)),
                (0.042, 0.65, src(A + "flug", a, b, r * 1.14)),
                (0.007, 0.31, src("axe", 0.245, 0.53, 0.9)),
            )
            for r, a, b in [(1, 0.31, 0.74), (0.92, 2.02, 2.59), (1.15, 1.99, 2.49)]
        ],
    )
    add("collapse", ("collapse", 0.21, 5.87))
    cuts("rubble", "collapse", [(1.42, 2.41), (2.36, 3.65), (3.66, 4.86)])
    bank = "power"
    add("fireCast", W + "cast")
    add("fireHit", W + "hit")
    add("skip", W + "bounce", ("fire", 1.28, 2.16, 0.83))
    add("shield", ("shield", 0.12, 2.91))
    add("heal", layer((0, 0.84, src(W + "heal")), (0.075, 0.61, src("heal", 0.35, 2.94, 1.14))))
    add("water", ("water", 0.18, 4.44))
    add("prepare", ("heal", 0.36, 1.47, 1.58))
    add("fall", ("meteor", 0.04, 1.12))
    add("meteor", ("meteor", 0.84, 5.35))
    bank = "bolt"
    add("charge", ("./2-Goetterurteil", 0, 0.953))
    add("judgement", ("./2-Goetterurteil", 0.95, 7.5))
    cuts("arc", G + "arcs", [(0.027, 0.272), (0.29, 0.531), (1.91, 2.15), (2.17, 2.37)], 1.12)
    add("thunder", (G + "storm", 0.49, 5.82))
    bank = "wonders"
    add("siren", ("siren", 0.15, 6.99, 0.64, 71, 2500))
    add("quake", (G + "abyss", 0.23, 6.1, 0.9))
    add("eruption", (G + "crack", 0.33, 4.74, 0.81))
    add("hurricane", ("vortex", 3.3, 8.99, 0.81))
    bank = "wolf"
    cuts("wolfHappy", "happyWolf", [(0.14, 1.31), (5.62, 6.99)])
    bank = "tiger"
    cuts("tigerHappy", "happyTiger", [(0.04, 2.1), (2.14, 3.06), (3.1, 5.75)], 1.08)
    bank = "cow"
    cuts("cowHappy", "calf", [(0.34, 1.96), (3.88, 5.29)], 0.95, 3300)
    bank = "ape"
    cuts("apeHappy", "happyApe", [(1.36, 2.71), (2.66, 3.81), (3.9, 5.14)], 0.86, 4200)
    bank = "shops"
    cuts("saw", "saw", [(0.13, 1.85), (2.24, 4.52)], 0.92, 7100)
    cuts("clay", "clay", [(0.21, 1.53), (2.56, 3.48)], 0.91)
    cuts("gate", "doors", [(0.82, 2.5), (3.21, 4.68)], 0.93)
    cuts("banner", "flags", [(0.08, 0.94), (1.39, 2.17), (3.07, 3.99), (4.36, 4.97)], 0.76)
    cuts("wave", "push", [(0.48, 1.26), (3.12, 4.32)])
    add("forge", ("forge", 0.44, 3.81, 0.92, 77, 8200))
    cuts("boat", "sails", [(0, 3.49), (3.55, 7.88)])
    cuts("laugh", "banners", [(1.44, 2.57), (2.72, 4.73)], 1.01, 3200)
    cuts("deer", "deer", [(0, 0.53), (2.53, 3.04), (3.96, 4.41)], 0.81)
    for bank, rows in banks.items():
        folder = output / bank
        folder.mkdir(parents=True, exist_ok=True)
        counts = defaultdict(int)
        for key, samples in rows:
            counts[key] += 1
            write(folder / f"{key}-{counts[key]:02}.wav", s, np.int16(samples * 32767))


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    with tempfile.TemporaryDirectory() as work:
        render(root / "raw/audio", root / "scripts/audio/work/schnitte", Path(work))
