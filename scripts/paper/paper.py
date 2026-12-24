"""Cut paper in Blender: sheets with a thickness, lit by one soft sun.

One unit is a metre, a sheet is about 2 to 3 mm thick. `z` is always the
height of the top of a sheet.
"""

import math
import os
import random

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from shapely.geometry import LineString, Point, Polygon

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORTRAITS = os.path.join(ROOT, "packages/ui/src/demo-portraits/images")

GOLD = "#cfa75a"
RED = "#b5594a"
RIM = "#faf6ec"
STEP = 0.0032
TAU = 2 * math.pi
BIG = Polygon([(-1.7, -1.7), (1.7, -1.7), (1.7, 1.7), (-1.7, 1.7)])

_papers = {}


# ---------------------------------------------------------------- Materials


def linear(color):
    values = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(
        v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values
    ) + (1,)


def mix(a, b, t):
    pairs = [(int(a[i : i + 2], 16), int(b[i : i + 2], 16)) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in pairs)


def material(name, color="#ffffff", image=None, rough=0.95, bump=0.16, scale=620):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Specular IOR Level"].default_value = 0.3
    shader.inputs["Base Color"].default_value = linear(color)
    if image:
        texture = nodes.new("ShaderNodeTexImage")
        texture.image = bpy.data.images.load(image, check_existing=True)
        texture.extension = "EXTEND"
        links.new(texture.outputs[0], shader.inputs["Base Color"])
    if bump:
        coordinates = nodes.new("ShaderNodeTexCoord")
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = scale
        noise.inputs["Detail"].default_value = 2
        relief = nodes.new("ShaderNodeBump")
        relief.inputs["Strength"].default_value = bump
        relief.inputs["Distance"].default_value = 0.001
        links.new(coordinates.outputs["Object"], noise.inputs["Vector"])
        links.new(noise.outputs[0], relief.inputs["Height"])
        links.new(relief.outputs[0], shader.inputs["Normal"])
    return m


def card(color):
    if color not in _papers:
        _papers[color] = material("paper " + color, color)
    return _papers[color]


# ------------------------------------------------------------------- Shapes


def outlines(shape):
    """The rings of points of a shapely shape, holes included."""
    parts = shape.geoms if hasattr(shape, "geoms") else [shape]
    return [
        list(ring.coords)[:-1]
        for part in parts
        if part.geom_type == "Polygon" and not part.is_empty
        for ring in [part.exterior, *part.interiors]
    ]


def rect(x0, y0, x1, y1, r=0.0):
    shape = Polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
    return shape.buffer(-r).buffer(r, quad_segs=8) if r else shape


def circle(x, y, r):
    return Point(x, y).buffer(r, quad_segs=40)


def waves(seed, amount):
    rnd = random.Random(seed)
    return [
        (n, rnd.uniform(-1, 1) * amount / n**0.5, rnd.uniform(0, TAU))
        for n in (2, 3, 4, 5, 7)
    ]


def blob(x, y, r, seed, amount=0.007, stretch=1.0, n=300):
    """A circle cut by hand."""
    w = waves(seed, amount)
    points = []
    for k in range(n):
        a = TAU * k / n
        d = r * (1 + sum(c * math.sin(f * a + p) for f, c, p in w))
        points.append((x + stretch * d * math.cos(a), y + d * math.sin(a)))
    return Polygon(points)


def sector(x, y, r0, r1, a0, a1, n=30):
    angles = [math.radians(a0 + (a1 - a0) * k / n) for k in range(n + 1)]
    outer = [(x + r1 * math.cos(a), y + r1 * math.sin(a)) for a in angles]
    inner = [(x + r0 * math.cos(a), y + r0 * math.sin(a)) for a in reversed(angles)]
    return Polygon(outer + inner)


def curve(a, b, c, d, n=120):
    def at(t):
        return tuple(
            (1 - t) ** 3 * a[i]
            + 3 * (1 - t) ** 2 * t * b[i]
            + 3 * (1 - t) * t * t * c[i]
            + t**3 * d[i]
            for i in (0, 1)
        )

    return [at(k / n) for k in range(n + 1)]


def straight(a, b, n=60):
    return [
        (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)
        for k in range(n + 1)
    ]


# ------------------------------------------------------------------- Sheets


def link(name, data):
    thing = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(thing)
    return thing


def flatten(thing):
    """A curve as a mesh: quicker to render, and its points can be moved."""
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(thing.evaluated_get(graph))
    flat = link(thing.name, mesh)
    flat.matrix_world = thing.matrix_world.copy()
    bpy.data.objects.remove(thing)
    return flat


def sheet(shape, z, color, thick=0.0026, bevel=0.0004):
    """A sheet cut to `shape`, its top at `z`."""
    data = bpy.data.curves.new("sheet", "CURVE")
    data.dimensions = "2D"
    data.fill_mode = "BOTH"
    data.extrude = thick / 2 - bevel
    data.bevel_depth = bevel
    data.bevel_resolution = 1
    data.offset = -bevel
    for points in outlines(shape):
        spline = data.splines.new("POLY")
        spline.points.add(len(points) - 1)
        spline.use_cyclic_u = True
        for point, (x, y) in zip(spline.points, points):
            point.co = (x, y, 0, 1)
    data.materials.append(card(color))
    thing = link("sheet", data)
    thing.location.z = z - thick / 2
    return flatten(thing)


def terraces(regions, colors, step=STEP, pair=0.0055):
    """Sheets on each other, each with a window that is smaller than the one
    above; every edge is doubled by a fine one in the tone between. Answers
    with the height at a point."""
    z = 0
    heights = [0]
    for i, region in enumerate(regions):
        sheet(BIG.difference(region), z, colors[i])
        z -= step
        inner = region.buffer(-pair - 0.004).buffer(0.004, quad_segs=16)
        sheet(BIG.difference(inner), z, mix(colors[i], colors[i + 1], 0.5))
        z -= step
        heights.append(z)
    sheet(BIG, z, colors[len(regions)])

    def height(x, y):
        point = Point(x, y)
        for i, region in enumerate(regions):
            if not region.contains(point):
                return heights[i]
        return heights[-1]

    return height


def valleys(places, levels, first=1.10, every=0.115, soft=5.5):
    """Contour lines around several places that run into one another further
    out. `places` are (x, y, radius, seed)."""
    import numpy as np
    from contourpy import contour_generator

    xs = np.linspace(-1.0, 1.0, 1200)
    ys = np.linspace(-0.6, 0.6, 720)
    grid_x, grid_y = np.meshgrid(xs, ys)
    total = 0
    for x, y, r, seed in places:
        angle = np.arctan2(grid_y - y, grid_x - x)
        wobble = 1 + sum(c * np.sin(n * angle + p) for n, c, p in waves(seed, 0.03))
        distance = np.hypot(grid_x - x, grid_y - y) / (r * wobble)
        total = total + np.exp(-soft * distance)
    lines = contour_generator(xs, ys, -np.log(total) / soft)
    regions = []
    for i in range(levels):
        shape = Polygon()
        for points in lines.lines(first - every * i):
            if len(points) > 20:
                shape = shape.union(Polygon(points).buffer(0))
        regions.append(shape.simplify(0.00025))
    return regions


def thread(points, height, color=GOLD, width=0.0032, lift=0.003, gaps=()):
    """A strip lying over the steps, but not under the circles in `gaps`
    ((x, y), radius)."""
    points = [
        p for p in points if all(math.dist(p, at) > radius for at, radius in gaps)
    ]
    if len(points) < 2:
        return
    tops = [height(*p) for p in points]
    tops = [max(tops[max(0, i - 6) : i + 7]) for i in range(len(tops))]
    tops = [
        sum(tops[max(0, i - 7) : i + 8]) / len(tops[max(0, i - 7) : i + 8])
        for i in range(len(tops))
    ]
    vertices, faces = [], []
    for i, (x, y) in enumerate(points):
        before, after = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]
        length = math.dist(before, after) or 1
        across = (
            -(after[1] - before[1]) / length * width / 2,
            (after[0] - before[0]) / length * width / 2,
        )
        for side, drop in ((1, 0.0012), (1, 0), (-1, 0), (-1, 0.0012)):
            z = tops[i] + lift - drop
            vertices.append((x + side * across[0], y + side * across[1], z))
        if i:
            now, last = 4 * i, 4 * (i - 1)
            faces += [(last + k, last + k + 1, now + k + 1, now + k) for k in range(3)]
    mesh = bpy.data.meshes.new("thread")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(card(color))
    link("thread", mesh)


def dashes(points, height, color=RED, width=0.0025, dash=4, every=6, lift=0.0014):
    for k in range(0, len(points) - dash, every):
        part = points[k : k + dash]
        sheet(
            LineString(part).buffer(width / 2, cap_style="flat"),
            max(height(*p) for p in part) + lift,
            color,
            thick=0.0012,
            bevel=0.0002,
        )


# ------------------------------------------------------------------- Things


def picture(file, corners, z):
    """A photograph printed on the sheet below it."""
    path = os.path.join(PORTRAITS, file)
    name = "photo " + file
    print_ = bpy.data.materials.get(name) or material(
        name, image=path, rough=0.6, bump=0
    )
    points, uvs = corners
    mesh = bpy.data.meshes.new("photo")
    mesh.from_pydata([(x, y, z) for x, y in points], [], [tuple(range(len(points)))])
    layer = mesh.uv_layers.new()
    for loop in mesh.loops:
        layer.data[loop.index].uv = uvs[loop.vertex_index]
    mesh.materials.append(print_)
    link("photo", mesh)


def portrait(file, x, y, z, r):
    """A round print on thin card."""
    lift = 0.0024
    sheet(circle(x, y, r * 1.06), z + lift - 0.0003, RIM, thick=lift, bevel=0.0003)
    n = 120
    angles = [TAU * k / n for k in range(n)]
    points = [(x + r * math.cos(a), y + r * math.sin(a)) for a in angles]
    uvs = [(0.5 + 0.49 * math.cos(a), 0.5 + 0.49 * math.sin(a)) for a in angles]
    picture(file, (points, uvs), z + lift)


def nobody(x, y, r, tones, z=0.0):
    """The place of somebody who is not entered yet."""
    sheet(circle(x, y, r * 1.09), z + 0.0045, RIM)
    sheet(circle(x, y, r), z + 0.0062, tones[0], thick=0.0016)
    s = r / 0.062
    head = circle(x, y + 0.018 * s, 0.020 * s)
    shoulders = circle(x, y - 0.052 * s, 0.040 * s)
    figure = head.union(shoulders).intersection(circle(x, y, r * 0.985))
    sheet(figure, z + 0.0084, tones[1], thick=0.0018)


def turned(shape, degrees, x, y):
    from shapely import affinity

    return affinity.translate(
        affinity.rotate(shape, degrees, origin=(0, 0)), xoff=x, yoff=y
    )


def book(x, y, width, height, z, degrees, cover, mark, rows):
    """An open book with lines of writing, one of them marked."""
    edge = 0.006
    sheet(
        turned(
            rect(-width - edge, -height / 2 - edge, width + edge, height / 2 + edge, 0.004),
            degrees, x, y,
        ),
        z + 0.003, cover, thick=0.003,
    )
    pages = 5
    for side in (-1, 1):
        for k in range(pages):
            near, far = side * (0.0008 + k * 0.0004), side * (width - 0.0014 * k)
            sheet(
                turned(
                    rect(min(near, far), -height / 2, max(near, far), height / 2),
                    degrees, x, y,
                ),
                z + 0.0046 + k * 0.0015,
                ("#efe7d8", "#f8f3e8")[k % 2],
                thick=0.0014,
                bevel=0.0003,
            )
    top = z + 0.0046 + (pages - 1) * 0.0015
    rnd = random.Random(1)
    length = width - 0.044
    for side in (-1, 1):
        start = 0.02 if side > 0 else -width + 0.024
        for row in range(rows):
            at = height / 2 - 0.026 - (height - 0.052) * row / (rows - 1)
            written = length * (1 if row % 5 != 4 else rnd.uniform(0.4, 0.7))
            marked = mark == (side, row)
            if marked:
                sheet(
                    turned(rect(start - 0.004, at - 0.0048, start + length + 0.004, at + 0.0048), degrees, x, y),
                    top + 0.0007, GOLD, thick=0.001, bevel=0.0002,
                )
            sheet(
                turned(rect(start, at - 0.0009, start + written, at + 0.0009), degrees, x, y),
                top + (0.0011 if marked else 0.0004),
                "#a89b86", thick=0.0007, bevel=0.0001,
            )


# -------------------------------------------------------- Light and picture


def begin(width, height, samples, clear=False):
    """An empty scene; `clear` leaves only the things and their shadow."""
    _papers.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 6
    scene.render.use_persistent_data = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.55 if clear else -0.6
    world = bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    nodes = world.node_tree.nodes
    background = nodes.get("Background") or nodes.new("ShaderNodeBackground")
    output = nodes.get("World Output") or nodes.new("ShaderNodeOutputWorld")
    world.node_tree.links.new(background.outputs[0], output.inputs[0])
    background.inputs[0].default_value = linear("#e6e8ee")
    background.inputs[1].default_value = 0.72
    if clear:
        scene.render.film_transparent = True
        scene.render.image_settings.color_mode = "RGBA"
        mesh = bpy.data.meshes.new("floor")
        mesh.from_pydata([(-2, -2, 0), (2, -2, 0), (2, 2, 0), (-2, 2, 0)], [], [(0, 1, 2, 3)])
        mesh.materials.append(material("floor", bump=0))
        link("floor", mesh).is_shadow_catcher = True
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 3.3 if clear else 3.7
    sun.angle = math.radians(9 if clear else 5.5)
    sun.color = (1, 0.94, 0.87)
    link("sun", sun).rotation_euler = (
        Vector((0.62, -0.34, -0.62 if clear else -0.50)).to_track_quat("-Z", "Y").to_euler()
    )
    sky = bpy.data.lights.new("sky", "AREA")
    sky.size, sky.energy, sky.color = 1.2, 7, (0.9, 0.94, 1)
    lamp = link("sky", sky)
    lamp.location = (0.9, 0.9, 1.2)
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()


def camera(eye, target, lens, blur=11.0):
    data = bpy.data.cameras.new("camera")
    data.lens = lens
    data.clip_start = 0.01
    data.dof.use_dof = True
    thing = link("camera", data)
    bpy.context.scene.camera = thing
    aim(thing, Vector(eye), Vector(target), blur)
    return thing


def aim(thing, eye, target, blur):
    thing.location = eye
    thing.rotation_euler = (target - eye).to_track_quat("-Z", "Y").to_euler()
    thing.data.dof.focus_distance = (target - eye).length
    thing.data.dof.aperture_fstop = blur


def on_picture(places):
    """Where points of the table lie on the picture, as shares of its size."""
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    result = {}
    for name, (x, y) in places.items():
        at = world_to_camera_view(scene, scene.camera, Vector((x, y, 0)))
        result[name] = [round(at[0], 4), round(1 - at[1], 4)]
    return result


def render(file):
    bpy.context.scene.render.filepath = os.path.abspath(file)
    bpy.ops.render.render(write_still=True)
