# Speaks lines with Kokoro (open weights, Apache 2.0) on this computer.
# Called by voice.ts: stdin is a JSON list of {"text", "out"}; the arguments
# are the folder with kokoro-v1.0.onnx and voices-v1.0.bin, the voice, the
# language ("en-us" or "en-gb") and the speed.
import json
import sys

import soundfile
from kokoro_onnx import Kokoro

folder, voice, lang, speed = sys.argv[1:5]
kokoro = Kokoro(f"{folder}/kokoro-v1.0.onnx", f"{folder}/voices-v1.0.bin")
for line in json.load(sys.stdin):
    samples, rate = kokoro.create(
        line["text"], voice=voice, speed=float(speed), lang=lang
    )
    soundfile.write(line["out"], samples, rate)
    print(line["out"], flush=True)
