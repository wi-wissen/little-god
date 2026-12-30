"""Rebuild the game's indexed sound banks with Python 3 and FFmpeg."""

from pathlib import Path
import argparse, json, wave, subprocess, tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "--rendered", action="store_true", help="use the outputs of render.py instead of the archived cuts"
)
parser.add_argument("banks", nargs="*", help="only rebuild the named banks")
args = parser.parse_args()
here = Path(__file__).resolve().parent
repo = here.parents[1]
root = (here / "work" if args.rendered else repo / "raw/audio") / "schnitte"

index = json.loads((repo / "src/audio/clips.json").read_text())
dest = here / "work/build"
out = dest / "public/audio"
out.mkdir(parents=True, exist_ok=True)
rate = 32000
for bank in sorted({v["bank"] for v in index.values()}):
    if args.banks and bank not in args.banks:
        continue
    cuts = root / bank
    clips = sorted(
        (a, k, i) for k, v in index.items() if v["bank"] == bank for i, (a, b) in enumerate(v["clips"])
    )
    with tempfile.TemporaryDirectory() as folder:
        path = str(Path(folder) / "bank.wav")
        with wave.open(path, "wb") as w:
            channels = None
            for _, key, i in clips:
                p = cuts / f"{key}-{i+1:02}.wav"
                # First takes from the original three companions live next to this script.
                original = here / "creatures" / bank / p.name
                if original.is_file():
                    p = original
                with wave.open(str(p)) as f:
                    if f.getnframes() == 0:
                        raise ValueError(f"{p} is empty")
                    if channels is None:
                        channels = 2 if bank in {"coast", "sky", "hearth", "war"} else 1
                        w.setparams((channels, 2, rate, 0, "NONE", "not compressed"))
                        gap = bytes(channels * 2 * round(0.115 * rate))
                    if (f.getnchannels(), f.getsampwidth(), f.getframerate()) != (channels, 2, rate):
                        raise ValueError(f"{p} must have {channels} channel(s), 16-bit PCM, 32 kHz")
                    w.writeframesraw(gap)
                    index[key]["clips"][i] = [round(w.tell() / rate, 6), round(f.getnframes() / rate, 6)]
                    w.writeframesraw(f.readframes(f.getnframes()))
            w.writeframesraw(gap)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                path,
                "-b:a",
                "112k" if channels == 2 else "80k",
                "-map_metadata",
                "-1",
                str(out / (bank + ".mp3")),
            ],
            check=True,
        )
(dest / "src/audio").mkdir(parents=True, exist_ok=True)
(dest / "src/audio/clips.json").write_text(
    "{\n"
    + ",\n".join("  " + json.dumps(k) + ": " + json.dumps(v) for k, v in sorted(index.items()))
    + "\n}\n"
)
