"""Hand, building and impact layers from the first Foley sessions."""

import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt, resample_poly


def render(raw, dest):
    out = dest / "island"
    s = 48000

    def n(t):
        return int(round(s * t))

    def pick(f, a, b, rate=1, lo=45, hi=13500):
        sr, x = read(raw / "insel" / (f + ".wav"))
        assert sr == s
        x = x[n(a) : n(b)].mean(axis=1) / 32768
        x = sosfilt(butter(2, [lo, hi], fs=s, btype="bandpass", output="sos"), x)
        x = resample_poly(x, 100, round(rate * 100))
        x[:96] *= np.linspace(0, 1, 96)
        k = min(n(0.05), len(x) // 4)
        x[-k:] *= np.linspace(1, 0, k) ** 2
        return x / max(abs(x))

    def arrange(*parts):
        x = np.zeros(max(n(t) + len(p) for t, g, p in parts))
        for t, g, p in parts:
            x[n(t) : n(t) + len(p)] += g * p
        return x

    def save(f, x, pk):
        y = x * 10 ** (pk / 20) / max(abs(x))
        write(out / (f + ".wav"), s, np.int16(y * 32767))
        return y

    tree = pick("baum", 1.31, 2.34, 0.83)
    root = pick("baum", 0.11, 0.98, 0.69)
    grain = pick("baum", 0.58, 1.08, 0.94, 510)
    stone = pick("stein", 0.247, 1.05, 0.95, 34)
    log = pick("stamm", 0.266, 0.72, 0.81)
    h = [
        pick("hammer", a, b, k) for a, b, k in [(0.519, 0.98, 0.96), (2.276, 2.74, 0.94), (2.886, 3.38, 0.98)]
    ]
    leaf = pick("baum", 1.36, 1.685, 1.16, 270, 9100)
    wood = pick("stamm", 0.261, 0.45, 0.56)
    hit = pick("stein", 0.249, 0.6, 1.28, 64)
    water = pick("wasser", 0.048, 1.79, 0.86, 75)
    save(
        "01-Pinie",
        arrange(
            (0, 0.48, root),
            (0.065, 0.24, leaf),
            (0.39, 0.21, wood),
            (0.087, 0.94, tree),
            (0.56, 0.23, hit),
            (0.57, 0.115, grain),
            (0.71, 0.052, leaf),
        ),
        -3.2,
    )
    save(
        "02-Feldstein",
        arrange(
            (0, 0.86, stone),
            (0, 0.22, pick("baum", 0.391, 0.86, 0.75, 140, 4450)),
            (0.043, 0.17, pick("stein", 0.255, 0.61, 1.54, 50)),
            (0.074, 0.05, grain),
        ),
        -5.7,
    )
    save(
        "03-Holzstapel",
        arrange(
            (0, 0.95, log),
            (0.002, 0.66, wood),
            (0.012, 0.33, hit),
            (0.158, 0.52, pick("stamm", 0.265, 0.61, 0.62)),
            (0.253, 0.29, pick("stamm", 0.267, 0.566, 0.89)),
            (0.315, 0.12, pick("stamm", 0.265, 0.62, 0.77)),
            (0.072, 0.16, leaf),
            (0.253, 0.082, grain),
        ),
        -3.5,
    )
    save(
        "04-Wassersprung",
        arrange((0, 1, water), (0.09, 0.17, pick("wasser", 0.072, 0.41, 0.58, 70, 550)), (0.025, 0.11, hit)),
        -3.4,
    )
    for i, x in enumerate(h):
        save("Hammer-" + str(i + 1), x, -6)
