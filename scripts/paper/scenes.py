"""The paper scenes of the app, the tutorials and the lexicon (see README.md).

    python scenes.py <scene> <width> <height> <samples> <out.png>
    python scenes.py <tutorial> <width> <height> <samples> <folder> <from> <to> <frames>
"""

import json
import math
import os
import sys

import bpy
from mathutils import Vector
from shapely.geometry import LineString, Polygon

from paper import (
    BIG, GOLD, RED, RIM, STEP, TAU, aim, begin, blob, book, camera, circle, curve,
    dashes, flatten, mix, nobody, on_picture, picture, portrait, rect, render, sector,
    sheet, straight, terraces, thread, turned, valleys,
)

BERRY = ["#efe5da", "#e6cfc2", "#d9b0a3", "#c58d83", "#a96a66", "#84474a", "#5f3136"]
BLUE = ["#e6e8ec", "#ced5e1", "#abb8cf", "#8496b6", "#5c729a", "#3f537c", "#2d3b5b"]
FOREST = ["#e9ebe2", "#d1dbca", "#adc1ab", "#84a288", "#5b816c", "#3e6354", "#2c4a3d"]
UMBER = ["#efe7dc", "#e2d0b9", "#cfb290", "#b08c67", "#8a674a", "#684a34", "#4e3626"]
PETROL = ["#e6ebea", "#ccdbda", "#a5c2c4", "#79a2a7", "#508088", "#37636c", "#284951"]
PLAIN = ("#dccfc0", "#c9b5a2")
GREEN = ("#cdd8cc", "#aebfae")
ROSE = ("#e2c9bf", "#cf9f92")

flat = lambda x, y: 0.001  # noqa: E731


def fan(x, y, rings, quarters, card, missing=()):
    """A fan chart of stacked sheets. `rings` are (inner, outer, places)."""
    top = len(rings) - 1
    for g, (r0, r1, places) in enumerate(rings):
        z = card + (top - g + 1) * 0.0022
        for k in range(places):
            a0, a1 = -6 + 192 * k / places, -6 + 192 * (k + 1) / places
            gap = 0.0009
            turn = math.degrees(gap / ((r0 + r1) / 2))
            shape = sector(x, y, r0 + gap, r1 - gap, a0 + turn, a1 - turn)
            if (g, k) in missing:
                dashes(list(shape.buffer(-0.004).exterior.segmentize(0.003).coords), lambda *_: card, "#8a93a5", 0.0016, 2, 4)
                continue
            quarter = quarters[3 - int((k + 0.5) * 4 / places)]
            sheet(shape, z, quarter[min(g, len(quarter) - 1)], thick=(top - g + 1) * 0.0022, bevel=0.0003)
    return card + (top + 1) * 0.0022


QUARTERS = [
    ("#566c98", "#8a9dc0", "#bac6db", "#d5dbe4"),
    ("#4f8582", "#8bb1ab", "#bcd3cd", "#d6e0d9"),
    ("#b06a62", "#cf9a8f", "#e6c8bf", "#ebdacf"),
    ("#bf9450", "#d9b983", "#ecd9b8", "#eee1ca"),
]


# ---------------------------------------------------------------- Tutorials
# The words stand on the left third, so what is told lies right of it. Each
# scene answers with the place the camera starts close to.


def kinship():
    left, right, top = (0.0, -0.125), (0.40, -0.09), (0.215, 0.165)
    height = terraces(
        valleys([(*left, 0.205, 71), (*right, 0.175, 74), (*top, 0.14, 77)], 6), BERRY
    )
    for at, a, b, r in (
        (left, (0.03, 0.09), (0.10, 0.17), 0.066),
        (right, (0.41, 0.10), (0.33, 0.17), 0.060),
    ):
        thread(curve(at, a, b, top), height, gaps=[(at, r), (top, 0.047)])
    portrait("f-1900-02.jpg", *left, height(*left), 0.062)
    portrait("m-1880-02.jpg", *right, height(*right), 0.056)
    portrait("m-1850-02.jpg", *top, height(*top), 0.044)
    return top


def views():
    x, y = 0.245, -0.12
    height = terraces([blob(x, y + 0.092, r, i + 11, 0.011, 1.10) for i, r in enumerate((0.302, 0.281, 0.261))], BLUE[:3] + [BLUE[4]])
    card = height(x, y)
    top = fan(x, y, [(0.061, 0.115, 2), (0.115, 0.168, 4), (0.168, 0.214, 8), (0.214, 0.247, 16)], QUARTERS, card)
    portrait("f-1900-02.jpg", x, y, top, 0.050)
    for file, r, a in (
        ("f-1880-01.jpg", 0.088, 42), ("m-1880-02.jpg", 0.088, 138),
        ("fs-1850-02.jpg", 0.1415, 18), ("m-1850-01.jpg", 0.1415, 66),
        ("f-1850-01.jpg", 0.1415, 114), ("m-1850-02.jpg", 0.1415, 162),
    ):
        a = math.radians(a)
        portrait(file, x + r * math.cos(a), y + r * math.sin(a), top - (0 if r < 0.11 else 0.0022), 0.019)
    return (x, y)


def open_gedcom():
    x, base, half = 0.215, -0.085, 0.275
    sheet(BIG, 0, FOREST[0])
    flap = Polygon([(x - half, base), (x + half, base), (x + 0.112, 0.225), (x - 0.112, 0.225)])
    sheet(flap.buffer(-0.02).buffer(0.02, quad_segs=24), 0.0026, FOREST[3])
    sheet(flap.buffer(-0.032).buffer(0.02, quad_segs=24), 0.0036, mix(FOREST[3], FOREST[2], 0.5), thick=0.001, bevel=0.0002)
    bottom = -0.262
    sheet(rect(x - half - 0.005, bottom, x + half + 0.005, base + 0.004, 0.008), 0.0052, FOREST[4])
    inside = rect(-1, bottom + 0.01, 1, 1)
    z = 0.0052
    tones = ["#f4f1e6", FOREST[1], FOREST[3], FOREST[5]]
    radii = (0.248, 0.197, 0.146, 0.093)
    tops = []
    for i, r in enumerate(radii):
        shape = blob(x, base, r, i + 41, 0.006).intersection(inside)
        z += STEP
        sheet(shape, z, mix(tones[i], tones[max(0, i - 1)], 0.5) if i else "#fbf9f0")
        z += STEP * 0.8
        sheet(shape.buffer(-0.0055), z, tones[i])
        tops.append(z)
    main = (x, base + 0.03)
    portrait("m-1850-01.jpg", *main, z, 0.05)
    for file, k, a in (
        ("f-1850-01.jpg", 2, 128), ("ms-1880-01.jpg", 2, 52), ("fc-1880-01.jpg", 1, 146),
        ("f-1880-02.jpg", 1, 90), ("m-1880-02.jpg", 1, 34), ("mc-1900-01.jpg", 0, 113), ("f-1900-02.jpg", 0, 67),
    ):
        r = (radii[k] - 0.0055 + radii[k + 1]) / 2
        a = math.radians(a)
        portrait(file, x + r * math.cos(a), base + r * math.sin(a), tops[k], 0.0175)
    z += 0.0042
    for side in (-1, 1):
        wing = Polygon([(x + side * half, base + 0.004), (x + side * half, bottom), (x, -0.183)])
        sheet(wing.buffer(-0.004).buffer(0.004), z, FOREST[3], thick=z - 0.004)
    front = Polygon([(x - half, bottom), (x + half, bottom), (x, -0.152)]).intersection(rect(x - half + 0.002, -1, x + half - 0.002, 1))
    sheet(front, z + 0.0026, FOREST[2], thick=z - 0.002)
    sheet(front.buffer(-0.011).buffer(0.004), z + 0.0036, mix(FOREST[2], FOREST[1], 0.35), thick=0.001, bevel=0.0002)
    return main


def backup():
    height = terraces([blob(0.215, 0.0, r, i + 21, 0.012, 1.25) for i, r in enumerate((0.30, 0.272, 0.244))], UMBER[:3] + [UMBER[4]])
    z = height(0.215, 0)

    def copy(x, y, degrees, z, file, tones, s):
        page = rect(-0.128 * s, -0.17 * s, 0.128 * s, 0.17 * s, 0.006)
        for k in range(3):
            sheet(turned(page, degrees + (0.9, -0.7, 0)[k], x, y), z + 0.0028 * (k + 1), ("#e9dfcd", "#f1e9da", "#fbf7ee")[k])
        z += 0.0084
        for k, r in enumerate((0.10, 0.079, 0.058)):
            z += 0.0022
            sheet(blob(x, y + 0.022 * s, r * s, k + 5, 0.006), z, tones[k], thick=0.002)
        portrait(file, x, y + 0.022 * s, z, 0.043 * s)
        for k, width in enumerate((0.13, 0.08)):
            line = turned(rect(-width * s / 2, -0.0016, width * s / 2, 0.0016), degrees, x + 0.005 * (1 - k), y - (0.116 + 0.018 * k) * s)
            sheet(line, z - 0.0044 - 0.0016, "#a89b86", thick=0.001, bevel=0.0002)

    copy(0.325, 0.02, -9, z, "f-1880-01.jpg", UMBER[1:4], 0.92)
    main = (0.125, -0.01)
    copy(*main, 5, z + 0.010, "f-1880-01.jpg", (UMBER[2], UMBER[3], UMBER[5]), 1.05)
    return (main[0], main[1] + 0.02)


def add_relatives():
    father, mother = (0.065, 0.135), (0.365, 0.135)
    child, new = (0.065, -0.15), (0.365, -0.15)
    height = terraces(
        valleys([(*father, 0.150, 71), (*mother, 0.145, 74), (*child, 0.155, 77), (*new, 0.16, 80)], 5, every=0.125), PETROL
    )
    middle = (father[1] + child[1]) / 2 + 0.005
    x = (father[0] + mother[0]) / 2
    thread(straight(father, mother), height, gaps=[(father, 0.056), (mother, 0.056)])
    thread(straight((x, father[1]), (x, middle), 40), height)
    thread(straight((x, middle), (child[0], middle)) + straight((child[0], middle), child, 40)[1:], height, gaps=[(child, 0.062)])
    dashes(straight((x + 0.006, middle), (new[0], middle), 48) + straight((new[0], middle), (new[0], new[1] + 0.06), 24)[1:], height, GOLD, 0.0034, 3, 5, 0.004)
    portrait("m-1880-02.jpg", *father, height(*father), 0.054)
    portrait("fs-1880-01.jpg", *mother, height(*mother), 0.054)
    portrait("f-1900-02.jpg", *child, height(*child), 0.060)
    z = height(*new)
    sheet(circle(*new, 0.064), z + 0.0026, RIM)
    dashes(list(circle(*new, 0.056).exterior.coords), lambda *_: z + 0.0026, GOLD, 0.0022, 3, 5)
    plus = rect(-0.021, -0.0028, 0.021, 0.0028).union(rect(-0.0028, -0.021, 0.0028, 0.021))
    sheet(turned(plus, 0, *new), z + 0.0046, GOLD, thick=0.002)
    return new


TUTORIALS = {
    "add-relatives": add_relatives, "backup": backup, "kinship": kinship,
    "open-gedcom": open_gedcom, "views": views,
}


def flight_of(start):
    """Where the camera is at a time from 0 (close to `start`) to 1 (above it all)."""
    far_eye, far = Vector((0.0, -0.90, 1.98)), Vector((0.0, -0.005, 0))
    near = Vector((*start, -0.03))
    near_eye = near + Vector((0.035, -0.65, 0.39))
    close, wide = near_eye - near, far_eye - far

    def at(t):
        ease = 0.06 * t + 0.94 * t * t * t * (t * (6 * t - 15) + 10)
        target = near.lerp(far, ease)
        # Even to the eye: the distance grows by the same factor every frame.
        distance = close.length ** (1 - ease) * wide.length**ease
        away = close.normalized().lerp(wide.normalized(), ease).normalized() * distance
        return target + away, target, 2.4 + 8.6 * ease

    return at


def tutorial(scene, out, flight):
    """The still, or every `step`th frame of a flight of `frames`."""
    at = flight_of(TUTORIALS[scene]())
    eye, target, _ = at(1)
    eye = camera(eye, target, 64)
    if not flight:
        render(out)
        return
    first, last, frames, *step = flight
    cycles = bpy.context.scene.cycles
    cycles.max_bounces = cycles.diffuse_bounces = 2
    cycles.adaptive_threshold = 0.06
    cycles.denoising_prefilter = cycles.denoising_quality = "FAST"
    for frame in range(first, last, *step):
        aim(eye, *at(frame / (frames - 1)))
        render(os.path.join(out, f"{frame:03d}.png"))


# ------------------------------------------------------------------ Lexicon
# Pictures without words; where the words go is written beside them.


def cousin2():
    y = 0.20
    radii = (0.60, 0.455, 0.31, 0.165)
    colors = ["#ecece1", "#d3dbc9", "#aec0a5", "#7f9b7f", "#4f7263"]
    height = terraces([blob(0, y, r, i + 31, 0.006) for i, r in enumerate(radii)], colors, STEP * 1.1)
    words = {"top": (0, y)}
    for side, angles, files in (
        ("left", (213, 222, 228), ("f-1880-01.jpg", "m-1900-01.jpg", "f-1900-02.jpg")),
        ("right", (-33, -42, -48), ("m-1880-01.jpg", "fs-1880-01.jpg", "mc-1900-01.jpg")),
    ):
        way = [(-0.045 if side == "left" else 0.045, y)]
        for k, a in enumerate(angles):
            r = (radii[3 - k] + radii[2 - k]) / 2 - 0.003
            way.append((r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a))))
        for k, (a, b) in enumerate(zip(way, way[1:])):
            thread(straight(a, b), height, width=0.0052, gaps=[(a, 0.054 if k == 0 else 0.048), (b, 0.056 if k == 2 else 0.048)])
        for k, (file, at) in enumerate(zip(files, way[1:])):
            portrait(file, *at, height(*at), 0.054 if k == 2 else 0.046)
            words[f"{side}{k + 1}"] = at
    portrait("m-1850-02.jpg", -0.05, y, height(0, y), 0.052)
    portrait("fs-1850-02.jpg", 0.05, y, height(0, y) + 0.0004, 0.052)
    return words


def generations(rows, colors, marked, r, y0, every):
    """An ahnentafel as steps: every generation lies one sheet deeper."""
    edges = [y0 + every * (k + 0.5) for k in range(rows - 1)]
    height = terraces([rect(-1.6, e, 1.6, 1.6) for e in edges], colors, STEP * 1.1)
    words, places = {}, {}
    for row in range(rows):
        count = 2**row
        for k in range(count):
            places[count + k] = (-0.58 + 1.16 * (k + 0.5) / count, y0 + every * row)
    for number, at in places.items():
        if number > 1:
            child = places[number // 2]
            bend = (at[0], child[1])
            way = straight(child, bend, 60) + straight(bend, at, 60)[1:]
            thread(way, height, width=0.0042, gaps=[(child, r * 1.02), (at, r * 1.02)])
    for number, at in places.items():
        z = height(*at)
        sheet(circle(*at, r * 1.08), z + 0.0026, RIM)
        sheet(circle(*at, r), z + 0.004, marked.get(number, "#fbf8f1"), thick=0.0014)
        words[str(number)] = at
    return words, height, places


def kekule():
    words, _, _ = generations(3, BERRY[:3], {1: BERRY[5]}, 0.066, -0.245, 0.235)
    return words


def ahnenschwund():
    same = {8: GOLD, 12: GOLD, 9: BLUE[4], 13: BLUE[4]}
    words, _, _ = generations(4, UMBER[:4], same, 0.050, -0.275, 0.182)
    return words


def faecher():
    sheet(BIG, 0, BLUE[0])
    y = -0.235
    page = blob(0, y, 0.50, 3, 0.004).intersection(rect(-1, y - 0.075, 1, 1))
    sheet(page.buffer(-0.01).buffer(0.01), 0.003, "#f7f5ee")
    top = fan(0, y, [(0.095, 0.21, 2), (0.21, 0.325, 4), (0.325, 0.44, 8)], QUARTERS, 0.003, {(2, 0), (2, 1), (2, 5)})
    portrait("f-1900-02.jpg", 0, y, top, 0.078)
    for file, r, a in (
        ("f-1880-01.jpg", 0.155, 42), ("m-1880-02.jpg", 0.155, 138), ("fs-1850-02.jpg", 0.268, 18),
        ("m-1850-01.jpg", 0.268, 66), ("f-1850-01.jpg", 0.268, 114), ("m-1850-02.jpg", 0.268, 162),
    ):
        a = math.radians(a)
        portrait(file, r * math.cos(a), y + r * math.sin(a), top - (0 if r < 0.2 else 0.0022), 0.036)
    return {}


SHARED_CM = (3485, 2613, 1754, 866, 229, 73)


def centimorgan():
    sheet(BIG, 0, PETROL[0])
    words = {}
    for k, cm in enumerate(SHARED_CM):
        y = 0.27 - 0.108 * k
        full, length = 0.51, max(0.012, 0.51 * cm / SHARED_CM[0])
        sheet(rect(-0.15, y - 0.032, -0.15 + full, y + 0.032, 0.006), 0.0022, "#f8f7f1", thick=0.002)
        layers = 4 - min(3, k * 3 // 5)
        for i in range(layers):
            sheet(rect(-0.15, y - 0.032, -0.15 + length - 0.004 * i, y + 0.032, 0.005), 0.0048 + 0.0024 * i, PETROL[min(5, 6 - layers + i)], thick=0.0024)
        words[f"label{k + 1}"] = (-0.175, y)
        words[f"value{k + 1}"] = (0.385, y)
    return words


def forms():
    sheet(BIG, 0, FOREST[0])
    words = {}
    for k, x in enumerate((-0.40, 0.0, 0.40)):
        sheet(rect(x - 0.175, -0.235, x + 0.175, 0.31, 0.012), 0.003, "#f9f8f1")
        ground = lambda *_: 0.003  # noqa: E731
        rows = [[(0, 1)]]
        if k == 0:
            rows = [[(0, -0.17)], [(-0.072, 0.035), (0.072, 0.035)], [(-0.117, 0.235), (-0.039, 0.235), (0.039, 0.235), (0.117, 0.235)]]
            ways = [(0, 0), (0, 1), (0, 0), (0, 1), (1, 2), (1, 3)]
            links = [(rows[0][0], b) for b in rows[1]] + [(rows[1][i // 2], b) for i, b in enumerate(rows[2])]
        else:
            rows = [[(0, 0.235)], [(-0.09, 0.035), (0, 0.035), (0.09, 0.035)], [(-0.125, -0.17), (-0.055, -0.17), (0.055, -0.17), (0.125, -0.17)]]
            if k == 2:
                rows[2] = rows[2][:2]
            links = [(rows[0][0], b) for b in rows[1]] + [(rows[1][0 if b[0] < 0 else 2], b) for b in rows[2]]
        for a, b in links:
            thread(straight((x + a[0], a[1]), (x + b[0], b[1])), ground, width=0.004, lift=0.0014)
        for depth, row in enumerate(rows):
            for dx, y in row:
                r = 0.034 if depth == 0 else 0.024
                sheet(circle(x + dx, y, r), 0.0075, FOREST[5] if depth == 0 else FOREST[3], thick=0.004)
                sheet(circle(x + dx, y, r * 0.72), 0.009, FOREST[4] if depth == 0 else FOREST[2], thick=0.0014)
        words[f"label{k + 1}"] = (x, -0.30)
    return words


FIGURES = {
    "ahnenschwund": ahnenschwund, "centimorgan": centimorgan, "cousin2": cousin2,
    "faecher": faecher, "forms": forms, "kekule": kekule,
}


def figure(scene, out):
    words = FIGURES[scene]()
    camera((0, -0.42, 2.25), (0, 0, 0), 64, 16)
    with open(os.path.splitext(out)[0] + ".json", "w", encoding="utf-8") as file:
        json.dump(on_picture(words), file)
    render(out)


# ---------------------------------------------------------------------- App
# Small things on a clear ground, for a light and a dark page.


def app_persons():
    nobody(-0.128, 0.012, 0.062, PLAIN)
    nobody(0.128, 0.012, 0.062, GREEN)
    nobody(0, -0.008, 0.082, ROSE, 0.006)


def app_families():
    thread(straight((-0.135, 0.085), (0.135, 0.085)), flat, width=0.004)
    thread(straight((0, 0.085), (0, -0.075), 40), flat, width=0.004)
    nobody(-0.135, 0.085, 0.062, PLAIN)
    nobody(0.135, 0.085, 0.062, GREEN)
    nobody(0, -0.075, 0.074, ROSE)


def app_tree():
    child = (0, -0.115)
    parents = [(-0.105, 0.012), (0.105, 0.012)]
    elders = [(-0.165, 0.122), (-0.055, 0.122), (0.055, 0.122), (0.165, 0.122)]
    for a, b in [(child, p) for p in parents] + [(parents[k // 2], e) for k, e in enumerate(elders)]:
        turn = (b[0], a[1] + 0.055)
        thread(curve(a, (a[0], turn[1]), (b[0], turn[1]), b, 60), flat, width=0.004)
    nobody(*child, 0.058, ROSE)
    for at, tones in zip(parents, (PLAIN, GREEN)):
        nobody(*at, 0.044, tones)
    for k, at in enumerate(elders):
        nobody(*at, 0.033, (PLAIN, ROSE, GREEN, PLAIN)[k])


def app_kinship():
    left, right, top = (-0.155, -0.075), (0.155, -0.075), (0, 0.105)
    for at, side in ((left, -1), (right, 1)):
        thread(curve(at, (side * 0.155, 0.05), (side * 0.10, 0.105), top), flat, width=0.004)
    nobody(*left, 0.066, ROSE)
    nobody(*right, 0.066, GREEN)
    nobody(*top, 0.046, PLAIN)


def app_media():
    for k, (file, x, y, a) in enumerate((
        ("m-1880-01.jpg", -0.135, 0.012, 9), ("f-1850-01.jpg", 0.135, 0.02, -8), ("fc-1880-01.jpg", 0, -0.02, -1.5),
    )):
        z = 0.003 + 0.0036 * k
        sheet(turned(rect(-0.092, -0.125, 0.092, 0.105, 0.003), a, x, y), z, "#fbf7ee")
        corners = list(turned(rect(-0.079, -0.070, 0.079, 0.088), a, x, y).exterior.coords)[:4]
        picture(file, (corners, [(0, 0), (1, 0), (1, 1), (0, 1)]), z + 0.0002)


def app_sources():
    book(0, 0, 0.185, 0.27, 0, -7, "#47604f", (1, 4), 11)


def app_places():
    tones = ["#dfe7d3", "#c6d6be", "#a5bfa3", "#82a38b", "#5e8576", "#436a63"]
    hills = []
    for i in range(6):
        t = i / 6 * 0.86
        hills.append(blob(-0.03 + 0.05 * t, 0.03 * t, 0.17 * (1 - t), 61, 0.05, 1.35))
        sheet(hills[i].buffer(0.004), 0.0032 * (i + 1), tones[i])

    def height(x, y):
        return 0.0032 * sum(hill.buffer(0.006).contains(circle(x, y, 0.001)) for hill in hills)

    dashes(curve((-0.21, -0.05), (-0.12, -0.15), (0.02, -0.12), (0.10, 0.02), 100)[4:92], height, width=0.004)
    sheet(circle(0.105, 0.03, 0.017), 0.0168, RED)
    sheet(circle(0.105, 0.03, 0.007), 0.0188, RIM)


def app_numbers():
    for k, (h, color) in enumerate(((0.09, "#ecd9b8"), (0.15, "#e6c8bf"), (0.12, "#cdd8cc"), (0.215, "#a5bfa3"), (0.265, "#5e8576"))):
        x = -0.17 + 0.085 * k
        for i in range(3):
            sheet(rect(x - 0.032 + 0.003 * i, -0.13, x + 0.032 - 0.003 * i, -0.13 + h - 0.003 * i, 0.004), 0.003 + 0.0026 * i, mix("#ffffff", color, 0.62 + 0.19 * i))


def app_poster():
    x, y = 0.235, 0.158
    sheet(rect(-x, -y, x, y, 0.002).difference(rect(-x + 0.010, -y + 0.010, x - 0.010, y - 0.010)), 0.014, "#33415f", thick=0.014, bevel=0.0008)
    sheet(rect(-x + 0.008, -y + 0.008, x - 0.008, y - 0.008), 0.004, "#f7f3ea", thick=0.004)
    at = -0.092
    top = fan(0, at, [(0.036, 0.083, 2), (0.083, 0.128, 4), (0.128, 0.168, 8), (0.168, 0.196, 16)], QUARTERS, 0.004)
    sheet(circle(0, at, 0.034), top + 0.002, RIM)
    sheet(circle(0, at, 0.030), top + 0.0034, ROSE[0], thick=0.0014)


def app_checked():
    for k, (r, color) in enumerate(((0.145, "#dfe7d3"), (0.122, "#c6d6be"), (0.099, "#5e8576"))):
        sheet(blob(0, 0, r, k + 3, 0.007), 0.003 * (k + 1), color)
    tick = LineString([(-0.042, 0.0), (-0.012, -0.031), (0.047, 0.035)]).buffer(0.0075, join_style="round")
    sheet(tick, 0.0125, RIM, thick=0.0035)


APP = {
    "checked": app_checked, "families": app_families, "kinship": app_kinship, "media": app_media,
    "numbers": app_numbers, "persons": app_persons, "places": app_places, "poster": app_poster,
    "sources": app_sources, "tree": app_tree,
}


# ------------------------------------------------------------------ Versions
# The picture at the top of a version on the site (public/heroes).

SEA = ["#ebe2d0", "#d3dcd2", "#b0c7c5", "#86a8ae", "#5d8591", "#426775", "#2f4f5e"]


def ways():
    """0.7.0: two ways of life across the water meet on one island."""
    places = [
        (-0.64, 0.25, 0.37, 3, 0.05), (0.64, -0.25, 0.37, 8, 0.05),
        (0, 0, 0.135, 5, 0.03), (-0.205, -0.165, 0.034, 6, 0.03), (0.205, 0.165, 0.034, 7, 0.03),
    ]
    land = Polygon()
    for x, y, r, seed, amount in places:
        land = land.union(blob(x, y, r, seed, amount, 1.25 if r == 0.135 else 1))
    regions = []
    for i in range(len(SEA) - 1):
        shore = land.buffer(0.021 * i + 0.0012 * i * i).buffer(0.03).buffer(-0.03)
        regions.append(BIG.buffer(-0.05).difference(shore))
    height = terraces(regions, SEA)
    left, right = (-0.068, 0.0), (0.068, 0.0)
    for side, end in ((-1, left), (1, right)):
        home, stop = (side * 0.415, -side * 0.145), (side * 0.205, side * 0.165)
        gaps = [(home, 0.040), (stop, 0.012), (end, 0.066)]
        first = curve(home, (side * 0.30, -side * 0.12), (side * 0.29, side * 0.10), stop)
        second = curve(stop, (side * 0.15, side * 0.20), (side * 0.13, side * 0.09), end)
        for part in (first, second):
            thread(part, height, gaps=gaps, width=0.0036)
        sheet(circle(*stop, 0.0125), 0.0035, RED, thick=0.0035)
        sheet(circle(*stop, 0.0055), 0.0052, RIM, thick=0.0016)
        portrait("fc-1880-01.jpg" if side < 0 else "mc-1880-01.jpg", *home, 0, 0.036)
    portrait("f-1900-02.jpg", *left, 0, 0.060)
    portrait("m-1900-01.jpg", *right, 0, 0.060)


HEROES = {"0.7.0": ways}


def hero(version, out):
    HEROES[version]()
    camera((0, -0.80, 1.72), (0, -0.012, 0), 64, 11)
    render(out)


def main():
    scene, width, height, samples, out, *flight = sys.argv[1:]
    small = scene.removeprefix("app-")
    clear = scene.startswith("app-")
    begin(int(width), int(height), int(samples), clear)
    if clear:
        APP[small]()
        camera((0, -0.62, 1.45), (0, -0.004, 0), 92, 16)
        render(out)
    elif scene in HEROES:
        hero(scene, out)
    elif scene in FIGURES:
        figure(scene, out)
    else:
        tutorial(scene, out, [int(value) for value in flight])


if __name__ == "__main__":
    main()
