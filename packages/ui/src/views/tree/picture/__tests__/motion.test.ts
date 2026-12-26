import { describe, expect, test } from "bun:test";

import type { Everyone } from "../../../everyone/layout";
import type { BentSlot } from "../../../fan/scene/types";
import { mixRoute } from "../../glide";
import {
  alignRoutes,
  goneFrom,
  isRebuilt,
  mixStand,
  planMotion,
  seenThrough,
  sizeOf,
  standsOf,
  tethered,
} from "../motion";
import { AS_IS } from "../outline";
import type { OtherPart, TreePicture } from "../types";
import { line, person, picture } from "./pictures";

const STRAIGHT = [
  { x: 100, y: 60 },
  { x: 100, y: 120 },
];
const STEPPED = [
  { x: 100, y: 60 },
  { x: 100, y: 80 },
  { x: 300, y: 80 },
  { x: 300, y: 120 },
];

const plan = (before: TreePicture, after: TreePicture, seen = AS_IS) =>
  planMotion(
    {
      crowded: before.crowd !== undefined,
      lines: before.lines,
      stands: standsOf(before, 1),
    },
    after,
    standsOf(after, 1),
    seen
  );

const everyone = (...ids: string[]): Everyone => ({
  dots: ids.map((personId, index) => ({ personId, x: index * 10, y: 0 })),
  height: 100,
  person: { next: 10, width: 10 },
  small: true,
  threads: [],
  width: 100,
});

const slot = (startAngle: number): BentSlot => ({
  avatar: null,
  badge: null,
  circle: null,
  closeUp: null,
  d: "",
  fromAfar: null,
  implexGroup: null,
  sex: "U",
  shape: {
    endAngle: startAngle + 1,
    innerRadius: 50,
    outerRadius: 100,
    scale: 1,
    startAngle,
  },
  texts: [],
});

const fanAt = (startAngle: number) =>
  picture([person("a", 0, 0, { bent: slot(startAngle) })], [], {
    kind: "fan",
  });

const stand = (x: number, y: number) => ({
  height: 48,
  scale: 1,
  seen: AS_IS,
  width: 170,
  x,
  y,
});

describe("alignRoutes", () => {
  test("routes of the same shape are taken as they are", () => {
    expect(alignRoutes(STEPPED, STEPPED)).toEqual({
      from: STEPPED,
      to: STEPPED,
    });
  });

  test("a straight route grows its step at the height the other has it", () => {
    expect(alignRoutes(STRAIGHT, STEPPED)?.from).toEqual([
      { x: 100, y: 60 },
      { x: 100, y: 80 },
      { x: 100, y: 80 },
      { x: 100, y: 120 },
    ]);
    expect(alignRoutes(STEPPED, STRAIGHT)?.to).toHaveLength(STEPPED.length);
  });

  test("routes that differ more have no counterpart", () => {
    const long = [...STEPPED, { x: 400, y: 120 }, { x: 400, y: 200 }];
    expect(alignRoutes(STRAIGHT, long)).toBeNull();
  });

  test("a line stays right-angled all the way", () => {
    const aligned = alignRoutes(STRAIGHT, STEPPED);
    const half = aligned ? mixRoute(aligned, 1 / 2) : [];
    expect(half[0]).toEqual({ x: 100, y: 60 });
    expect(half.at(-1)).toEqual({ x: 200, y: 120 });
    expect(half[0]?.x).toBe(half[1]?.x);
    expect(half[1]?.y).toBe(half[2]?.y);
    expect(half[2]?.x).toBe(half[3]?.x);
  });
});

describe("planMotion", () => {
  const before = picture(
    [person("a", 0, 0), person("b", 300, 0)],
    [line("p:a", "p:b", STRAIGHT)]
  );

  test("moves what changed place, lets new things enter, leaves the rest", () => {
    const after = picture(
      [person("a", 0, 0), person("b", 500, 0), person("c", 0, 200)],
      [line("p:a", "p:b", STEPPED), line("p:a", "p:c", STRAIGHT)]
    );
    const motion = plan(before, after);
    expect([...motion.parts.keys()]).toEqual(["p:b"]);
    expect(motion.parts.get("p:b")?.from.x).toBe(300);
    expect(motion.parts.get("p:b")?.to.x).toBe(500);
    expect([...motion.lines.keys()]).toEqual(["p:a>p:b"]);
    expect([...motion.entering].toSorted()).toEqual(["p:a>p:c", "p:c"]);
  });

  test("a picture that only moved as a whole is still once the view is held", () => {
    const shifted = picture(
      [person("a", 0, 344), person("b", 300, 344)],
      [
        line(
          "p:a",
          "p:b",
          STRAIGHT.map(({ x, y }) => ({ x, y: y + 344 }))
        ),
      ]
    );
    expect(sizeOf(plan(before, shifted, { dx: 0, dy: 344, k: 1 }))).toBe(0);
    expect(sizeOf(plan(before, shifted))).toBe(3);
  });

  test("the same persons in another arrangement keep their boxes and lines", () => {
    const columns = picture(
      [person("a", 0, 0), person("b", 260, -40, { scale: 0.5 })],
      [line("p:b", "p:a", STEPPED)],
      { kind: "pedigree" }
    );
    const motion = plan(before, columns);
    expect(motion.entering.size).toBe(0);
    const move = motion.parts.get("p:b");
    expect(move && mixStand(move, 1 / 2)).toMatchObject({
      scale: 0.75,
      x: 280,
      y: -20,
    });
    // The other picture had it under another name: it starts at its persons.
    expect([...motion.lines.keys()]).toEqual(["p:b>p:a"]);
  });

  test("the sign of a couple goes along with the partners", () => {
    const union: OtherPart = {
      height: 40,
      key: "u:1",
      kind: "other",
      rides: ["p:a", "p:b"],
      scale: 1,
      view: null,
      width: 40,
      x: 250,
      y: 100,
    };
    const after = picture([person("a", 100, 0), person("b", 400, 0), union]);
    const motion = plan(before, after);
    expect(motion.entering.has("u:1")).toBe(true);
    expect(motion.parts.get("u:1")?.from).toMatchObject({ x: 150, y: 100 });
  });

  test("a card of the fan that stays as it is does not move", () => {
    expect(sizeOf(plan(fanAt(0), fanAt(0)))).toBe(0);
    expect(sizeOf(plan(fanAt(0), fanAt(1)))).toBe(1);
  });

  test("out of everybody the persons of a tree come from their dots", () => {
    const crowd = picture([], [], { crowd: everyone("a", "b", "c") });
    const motion = plan(crowd, before);
    expect([...motion.parts.keys()]).toEqual(["p:a", "p:b"]);
    expect(motion.parts.get("p:a")?.from.face).toBe(true);
    // Between dots there was no such line to be seen: it appears on its way.
    expect(motion.entering.has("p:a>p:b")).toBe(true);
    expect(motion.lines.has("p:a>p:b")).toBe(true);
  });

  test("into everybody only those are followed who were shown", () => {
    const crowd = picture([], [], { crowd: everyone("a", "b", "c") });
    const motion = plan(before, crowd);
    expect([...motion.parts.keys()]).toEqual(["p:a", "p:b"]);
    expect(motion.entering.size).toBe(0);
  });
});

describe("tethered", () => {
  test("both ends of a new line are at its persons", () => {
    const points = tethered(
      STEPPED,
      { from: stand(0, 0), to: stand(100, 60) },
      { from: stand(50, 500), to: stand(300, 120) }
    );
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points.at(-1)).toEqual({ x: 50, y: 500 });
  });
});

describe("goneFrom", () => {
  test("names what the next picture no longer has", () => {
    const shown = picture(
      [person("a", 0, 0), person("b", 0, 0)],
      [line("p:a", "p:b", STRAIGHT)]
    );
    const next = picture([person("b", 0, 0), person("c", 0, 0)]);
    expect([...(goneFrom(shown, next) ?? [])]).toEqual(["p:a", "p:a>p:b"]);
    expect(goneFrom(next, next)).toBeNull();
  });

  test("nobody is gone where everybody is shown", () => {
    const shown = picture([person("a", 0, 0)]);
    const all = picture([], [], { crowd: everyone("a", "b") });
    expect(goneFrom(shown, all)).toBeNull();
    expect([...(goneFrom(all, shown) ?? [])]).toEqual(["p:b"]);
  });
});

describe("seenThrough", () => {
  test("what was in the window is at the same place of it afterwards", () => {
    const before = { x: 40, y: 20, zoom: 2 };
    const now = { x: 100, y: 0, zoom: 0.5 };
    const seen = seenThrough(before, now);
    const point = { x: 30, y: 70 };
    const inWindow = point.x * before.zoom + before.x;
    expect((point.x * seen.k + seen.dx) * now.zoom + now.x).toBeCloseTo(
      inWindow,
      9
    );
  });
});

describe("isRebuilt", () => {
  test("another branch of the same tree is not another picture", () => {
    const shown = picture([person("a", 0, 0)]);
    expect(isRebuilt(shown, picture([person("b", 0, 0)]))).toBe(false);
    expect(isRebuilt(shown, picture([], [], { rootId: "b" }))).toBe(true);
    expect(isRebuilt(shown, picture([], [], { kind: "fan" }))).toBe(true);
  });
});
