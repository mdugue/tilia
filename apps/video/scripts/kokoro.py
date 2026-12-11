# Speaks lines with Kokoro (open weights, Apache 2.0) on this computer.
# Called by voice.ts: stdin is JSON {"lines": [{"text", "out", "speed"?, "ipa"?}],
# "say": {word: IPA}}; the arguments are the folder with kokoro-v1.0.onnx and
# voices-v1.0.bin, the voice, the reading ("en-us", "en-gb", "es", "fr-fr",
# "pt-br") and the speed. A word in "say" is spoken as written there instead of guessed; a line
# with "ipa" is spoken as written there as a whole.
import json
import re
import sys

import soundfile
from kokoro_onnx import Kokoro

folder, voice, lang, speed = sys.argv[1:5]
job = json.load(sys.stdin)
kokoro = Kokoro(f"{folder}/kokoro-v1.0.onnx", f"{folder}/voices-v1.0.bin")
words = job["say"]
pattern = (
    re.compile(r"\b(" + "|".join(map(re.escape, words)) + r")\b") if words else None
)


def phonemes(text):
    """The text in IPA, with the words of `say` as given there."""
    if pattern is None:
        return kokoro.tokenizer.phonemize(text, lang)
    out = ""
    for index, part in enumerate(pattern.split(text)):
        if index % 2:
            out += words[part]
        elif part.strip():
            lead = " " if part[0].isspace() else ""
            tail = " " if part[-1].isspace() else ""
            out += lead + kokoro.tokenizer.phonemize(part, lang).strip() + tail
        else:
            out += part
    return out


for line in job["lines"]:
    samples, rate = kokoro.create(
        line.get("ipa") or phonemes(line["text"]),
        voice=voice,
        speed=float(speed) * line.get("speed", 1),
        is_phonemes=True,
    )
    soundfile.write(line["out"], samples, rate)
    print(line["out"], flush=True)
