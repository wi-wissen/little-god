"""Split the approved fireball and healing takes into spell phases."""

import numpy as np
from scipy import signal as sig
from scipy.io.wavfile import read, write


def render(source, dest):
    w = dest
    s = 48000

    def r(k):
        return read(source / (k + ".wav"))[1] / 32768.0

    def n(t):
        return round(t * s)

    def db(d):
        return 10 ** (d / 20)

    def level(x, d):
        return x * db(d) / np.std(x)

    def smooth(t, a, b):
        u = np.clip((t - a) / (b - a), 0, 1)
        return u * u * (3 - 2 * u)

    def time(x):
        return np.arange(len(x))[:, None] / s

    def cut(x, a, b, fi=0.01, fo=0.05):
        y = x[n(a) : n(b)]
        t = time(y)
        return y * smooth(t, 0, fi) * smooth(t, len(y) / s, len(y) / s - fo)

    def filt(x, lo, hi):
        return sig.sosfilt(sig.butter(2, [lo, hi], fs=s, btype="bandpass", output="sos"), x, axis=0)

    def save(k, x):
        write(w / (k + ".wav"), s, np.int16(np.clip(x, -1, 1) * 32766))

    fire = filt(r("Feuerball"), 40, 12000)
    cast = level(cut(fire, 0.145, 1.22, 0.008, 0.54), -23)
    hit = level(cut(fire, 0.85, 3.94, 0.035, 0.6), -27)
    bounce = level(cut(fire, 1.34, 2.1, 0.015, 0.43), -26)
    heal = level(cut(filt(r("Heilung"), 75, 1540), 0.12, 2.98, 0.02, 0.67), -26)
    for k, x in [("cast", cast), ("hit", hit), ("bounce", bounce), ("heal", heal)]:
        save(k, x)
