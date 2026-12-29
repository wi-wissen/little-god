"""Cut three purrs from the same performance and shape the chest resonance."""

import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt, resample_poly
import wave


def render(raw, dest):
    s, x = read(raw / "loewe/purr.wav")
    x = x.astype(float).mean(axis=1) / 32768

    def filt(x, f, t):
        return sosfilt(butter(2, f, btype=t, fs=s, output="sos"), x)

    def sec(t):
        return int(round(s * t))

    def fade(t):
        return np.sin(np.clip(t, 0, 1) * np.pi / 2) ** 2

    for i, (a, b, tempo) in enumerate([(0.16, 2.7, 88), (3.45, 6.09, 93), (7.09, 9.91, 98)], 1):
        y = x[sec(a) : sec(b)]
        if i == 1:
            w = sec(0.04)
            q = fade(np.arange(w) / w)
            j = sec(1.6)
            k = sec(1.68)
            y = np.r_[y[:j], y[j : j + w] * (1 - q) + y[k : k + w] * q, y[k + w :]]
        y = resample_poly(y, 100, tempo)
        y = np.pad(y, (sec(0.02), 3 * s - len(y) - sec(0.02)))
        t = np.arange(len(y)) / s
        y = filt(y, 28, "highpass")
        body = filt(y, 116, "lowpass")
        y = y + 0.60 * (y - body) + 0.24 * filt(body**2 * 4, 80, "highpass")
        y = y / np.std(y) * 0.152
        y = 0.86 * np.tanh(y * 1.52)
        y *= fade(t / 0.125) * fade((2.985 - t) / 0.185)
        y *= 0.775 / max(abs(y))
        p = dest / ("lion-happy-%d.wav" % i)
        write(p, s, np.round(32767 * y).astype(np.int16))
        with wave.open(str(p), "rb") as f:
            assert f.getnframes() == 3 * f.getframerate() and f.getsampwidth() == 2 and f.getnchannels() == 1
            print(p, f.getnframes(), f.getframerate(), round(20 * np.log10(y.std()), 2))
