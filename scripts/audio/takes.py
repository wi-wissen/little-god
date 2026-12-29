"""Wolf calls and granary takes."""

from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt, resample_poly
import numpy as np


def render(raw, dest):
    w = dest / "takes"
    s = 48000

    def n(t):
        return round(s * t)

    def fade(x):
        return np.sin(np.clip(x, 0, 1) * np.pi / 2) ** 2

    def sound(p, a, b, rate=1, lo=44, hi=13500, fa=0.009, fo=0.06, st=False):
        sr, x = read(raw / "auswahl" / (p + ".wav"))
        assert sr == s
        x = x[n(a) : n(b)].astype(float) / 32768
        if not st:
            x = x.mean(axis=1, keepdims=True)
        x = sosfilt(butter(2, [lo, hi], fs=s, btype="bandpass", output="sos"), x, axis=0)
        x = resample_poly(x, 100, round(rate * 100), axis=0)
        x *= (fade(np.arange(len(x)) / n(fa)) * fade(np.arange(len(x))[::-1] / n(fo)))[:, None]
        return x / max(abs(x).max(), 1e-8)

    def mix(*m):
        x = np.zeros((max(n(t) + len(a) for t, g, a in m), max(a.shape[1] for t, g, a in m)))
        for t, g, a in m:
            x[n(t) : n(t) + len(a)] += g * a
        return x

    def export(name, a, b, target, drive=1):

        for label, x in [("A", a), ("B", b)]:
            x = np.tanh(x * drive)
            l = min(n(0.4), len(x))
            energy = np.cumsum(np.r_[0, np.mean(x * x, axis=1)])
            m = np.sqrt(((energy[l:] - energy[:-l]) / l).max())
            x *= min(0.82 / abs(x).max(), 10 ** (target / 20) / m)
            y = np.int16(np.round(x * 32767))
            write(w / (name + "-" + label + ".wav"), s, y)

    export(
        "01-Wolf",
        sound("wolf", 0.25, 3.54, 0.9, 82, 6000, 0.06, 0.24),
        sound("wolfB", 0.39, 4.87, 0.86, 84, 6000, 0.055, 0.34),
        -20,
    )
    export(
        "03-Kornspeicher",
        mix(
            (0, 1, sound("korn", 1.33, 2.52, 1.04)),
            (0.235, 0.25, sound("weizen", 0.07, 1.23, 0.84, 520, 11200)),
        ),
        mix(
            (0, 0.24, sound("weizen", 1.47, 2.87, 0.82, 270, 9000)),
            (0.245, 1, sound("korn", 1.31, 2.5, 0.82)),
            (0.56, 0.23, sound("weizen", 0.11, 0.99, 0.69, 350, 9100)),
        ),
        -20,
        2.3,
    )
