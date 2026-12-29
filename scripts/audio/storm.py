"""Layer the sky, low rumble and arcs for the first lightning strike."""

import numpy as np
from scipy import signal
from scipy.io.wavfile import read, write


def render(raw, dest):
    s = 48000

    def N(t):
        return round(t * s)

    def env(t):
        return np.sin(np.clip(t, 0, 1) * np.pi / 2) ** 2

    def filt(x, lo, hi):
        return signal.sosfilt(signal.butter(2, [lo, hi], fs=s, btype="bandpass", output="sos"), x, axis=0)

    src = {p.stem: read(p)[1].astype(float) / 32768 for p in (raw / "gewitter").glob("*.wav")}

    def add(k, t, a, b, g, rate=1, lo=32, hi=15500, pan=0, fi=0.004, fo=0.09, rev=False, width=1, decay=0):
        y = src[k][N(a) : N(b)]
        if rev:
            y = y[::-1]
        y = filt(signal.resample_poly(y, 100, round(rate * 100), axis=0), lo, hi)
        mid = y.mean(axis=1, keepdims=True)
        y = mid + (y - mid) * width
        t1 = np.arange(len(y))[:, None] / s
        y *= env(t1 / fi) * env((len(y) / s - t1) / fo) * np.exp(-decay * t1)
        y *= g * np.sqrt(np.array([[1 - pan, 1 + pan]])) / np.max(abs(y))
        i = N(t)
        mix[i : i + len(y)] += y[: len(mix) - i]

    mix = None

    def start(d):
        nonlocal mix
        mix = np.zeros((N(d), 2))

    def finish(name, drive):
        x = filt(mix, 31, 16100)
        low = signal.sosfilt(signal.butter(2, 120, fs=s, output="sos"), x, axis=0)
        x += 0.82 * (low.mean(axis=1, keepdims=True) - low)
        x = np.tanh(x * drive)
        t = np.arange(len(x))[:, None] / s
        x *= env(t / 0.006) * env((len(x) / s - t) / 0.8)
        x *= 0.85 * {"1": 0.89, "2": 0.6, "3": 0.61}[name[0]] / abs(x).max()
        p = str(dest / name)
        write(p + ".wav", s, np.int16(x * 32767))

    start(7.5)
    add("immense", 0, 0.12, 0.91, 0.26, 0.88, 65, 6200, fi=0.25, fo=0.047, width=0.81)
    add("abyss", 0.05, 0.34, 1.27, 0.23, 1.15, 41, 900, fi=0.74, fo=0.035, rev=True, width=0.65)
    add("crack", 0.39, 0.47, 1.04, 0.23, 1.15, 190, 6700, fi=0.34, fo=0.028, rev=True)
    add("arcs", 0.966, 1.902, 3.84, 0.77, 0.94, 100, 13000, decay=1.24)
    add("crack", 0.92, 0.36, 4.52, 0.68, 0.78, 40, 10400, pan=-0.16)
    add("immense", 0.96, 0.82, 6.64, 0.72, 0.92, 57, 7500, width=0.8)
    add("abyss", 1.02, 0.216, 6.5, 0.71, 0.99, 32, 2800, width=0.81, decay=0.27)
    add("storm", 1.06, 1.73, 6.14, 0.66, 0.77, 37, 980)
    add("storm", 3.42, 1.29, 5.93, 0.28, 1.08, 33, 740, pan=0.35, fi=0.43)
    finish("2-Goetterurteil", 1.56)
