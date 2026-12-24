"""Puts rendered scenes where the app and the site take them from.

    python publish.py app <folder with app-*.png>
    python publish.py lexicon <folder with *.png and *.json>
"""

import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
APP = "checked families kinship media numbers persons places poster sources tree".split()
LEXICON = "ahnenschwund centimorgan cousin2 faecher forms kekule".split()
APP_SIZE = (640, 480)
LEXICON_WIDTHS = (1280, 640)
# What the shadow catcher leaves on an empty table.
FAINT = 7


def app(folder):
    for name in APP:
        image = Image.open(os.path.join(folder, f"app-{name}.png")).convert("RGBA")
        alpha = image.getchannel("A").point(lambda a: 0 if a < FAINT else a)
        image.putalpha(alpha)
        image.resize(APP_SIZE, Image.LANCZOS).save(
            os.path.join(ROOT, f"packages/ui/src/assets/paper/paper-{name}.webp"), quality=82, method=6
        )


def short(share):
    percent = round(100 * share, 1)
    return int(percent) if percent == int(percent) else percent


def lexicon(folder):
    places = {}
    target = os.path.join(ROOT, "apps/site/public/lexicon")
    os.makedirs(target, exist_ok=True)
    for name in LEXICON:
        image = Image.open(os.path.join(folder, f"{name}.png")).convert("RGB")
        for width in LEXICON_WIDTHS:
            small = image.resize((width, width * image.height // image.width), Image.LANCZOS)
            suffix = "" if width == LEXICON_WIDTHS[0] else f"-{width}"
            small.save(os.path.join(target, f"{name}{suffix}.webp"), quality=80, method=6)
        with open(os.path.join(folder, f"{name}.json"), encoding="utf-8") as file:
            places[name] = {k: [short(v) for v in at] for k, at in json.load(file).items()}
    with open(os.path.join(ROOT, "apps/site/src/pages/figure-places.ts"), "w", encoding="utf-8") as file:
        file.write("// Written by `scripts/paper/publish.py lexicon`; `bun fmt` lays it out.\n\n")
        file.write("/** Where the words of each picture stand, in percent of its width and height. */\n")
        file.write(f"export const FIGURE_PLACES = {json.dumps(places)};\n")


{"app": app, "lexicon": lexicon}[sys.argv[1]](sys.argv[2])
