"""Fills up a flight: `python between.py <scene> <frames> <planned> <count> <out>`.

`frames` holds some of the `planned` frames of a flight as `scenes.py`
rendered them; written are `count` frames at 1920 × 1080, evenly in time.
Where the camera is at every moment is known, and the scenes are almost flat,
so a picture in between is its two neighbours seen from there, laid over each
other. What stands a little higher or lower is moved by a small optical flow.
A video codec's own interpolation smears the edges.
"""

import os
import sys

import cv2
import numpy as np
from paper import Vector, aim, begin, bpy, camera, world_to_camera_view
from scenes import TUTORIALS, flight_of

SIZE = (1920, 1080)
REACH = 0.12
# The border of a picture that has moved in fades over this many pixels.
EDGE = 24


class Flight:
    def __init__(self, scene):
        begin(*SIZE, 1)
        self.at = flight_of(TUTORIALS[scene]())
        eye, target, _ = self.at(0)
        self.eye = camera(eye, target, 64)

    def corners(self, t, around, z):
        """Four points of the table around `around`, where they are seen at `t`."""
        aim(self.eye, *self.at(t))
        bpy.context.view_layer.update()
        points = []
        for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            at = Vector((around[0] + dx * REACH, around[1] + dy * REACH, z))
            x, y, _ = world_to_camera_view(bpy.context.scene, self.eye, at)
            points.append((x * SIZE[0] - 0.5, (1 - y) * SIZE[1] - 0.5))
        return np.float32(points)

    def seen(self, image, source, t, z=0.02):
        """What was taken at `source`, seen from where the camera is at `t`."""
        around = self.at((source + t) / 2)[1]
        turn = cv2.getPerspectiveTransform(self.corners(source, around, z), self.corners(t, around, z))
        inside = np.zeros((SIZE[1], SIZE[0]), np.float32)
        inside[EDGE:-EDGE, EDGE:-EDGE] = 1
        inside = cv2.warpPerspective(cv2.GaussianBlur(inside, (0, 0), EDGE / 3), turn, SIZE)
        picture = cv2.warpPerspective(image, turn, SIZE, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        return picture, inside[..., None]


def moved(image, flow, part):
    height, width = flow.shape[:2]
    x, y = np.meshgrid(np.arange(width, dtype=np.float32), np.arange(height, dtype=np.float32))
    return cv2.remap(image, x + flow[..., 0] * part, y + flow[..., 1] * part, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def grey(image):
    small = cv2.resize(image, (SIZE[0] // 2, SIZE[1] // 2), interpolation=cv2.INTER_AREA)
    return cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)


def between(first, second, part):
    """`first` and `second` show the same moment, but for what is not flat."""
    # The camera draws back, so only the later picture reaches to the edges.
    (first, inside), (second, _) = first, second
    first = (first * inside + second * (1 - inside)).astype(np.uint8)
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    there = cv2.resize(dis.calc(grey(first), grey(second), None), SIZE) * 2
    back = cv2.resize(dis.calc(grey(second), grey(first), None), SIZE) * 2
    # A point of the picture between lies `part` of the way along the flow.
    one = moved(first, there, -part)
    two = moved(second, back, -(1 - part))
    return cv2.addWeighted(one, 1 - part, two, part, 0)


def main():
    scene, folder, planned, count, out = sys.argv[1:]
    planned, count = int(planned), int(count)
    os.makedirs(out, exist_ok=True)
    flight = Flight(scene)
    known = sorted(int(name[:-4]) for name in os.listdir(folder) if name.endswith(".png"))
    pictures = {}

    def picture(frame):
        if frame not in pictures:
            for old in [key for key in pictures if key < frame - 4]:
                del pictures[old]
            small = cv2.imread(os.path.join(folder, f"{frame:03d}.png"))
            pictures[frame] = cv2.resize(small, SIZE, interpolation=cv2.INTER_CUBIC)
        return pictures[frame]

    for index in range(count):
        t = index / (count - 1)
        frame = t * (planned - 1)
        before = max(k for k in known if k <= frame + 1e-6)
        after = min((k for k in known if k >= frame - 1e-6), default=before)
        if before == after:
            image = picture(before)
        else:
            part = (frame - before) / (after - before)
            image = between(
                flight.seen(picture(before), before / (planned - 1), t),
                flight.seen(picture(after), after / (planned - 1), t),
                part,
            )
        cv2.imwrite(os.path.join(out, f"{index:03d}.png"), image, [cv2.IMWRITE_PNG_COMPRESSION, 1])


main()
