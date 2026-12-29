import { describe, expect, test } from "bun:test";

import {
  coastStep,
  isLetGo,
  keepAtEdges,
  keepInView,
  rowStep,
  releaseVelocity,
  smoothZoomFactor,
  wheelSource,
  wheelZoomFactor,
} from "../gestures";
import type { WheelSample } from "../gestures";

const wheel = (sample: Partial<WheelSample>): WheelSample => ({
  deltaMode: 0,
  deltaX: 0,
  deltaY: 0,
  timeStamp: 1000,
  ...sample,
});

describe("wheelSource", () => {
  test("a wheel that moves in lines is a mouse", () => {
    expect(wheelSource(wheel({ deltaMode: 1, deltaY: 3 }), null)).toBe("mouse");
  });

  test("a large even step along one axis is a mouse notch", () => {
    expect(wheelSource(wheel({ deltaY: -100, wheelDeltaY: 120 }), null)).toBe(
      "mouse"
    );
  });

  test("a few pixels with a legacy notch are a mouse wheel on macOS", () => {
    expect(wheelSource(wheel({ deltaY: 4.25, wheelDeltaY: -120 }), null)).toBe(
      "mouse"
    );
  });

  test("a few pixels whose legacy value follows them are a trackpad", () => {
    expect(wheelSource(wheel({ deltaY: 2, wheelDeltaY: -6 }), null)).toBe(
      "trackpad"
    );
    expect(wheelSource(wheel({ deltaY: 13, wheelDeltaY: -39 }), null)).toBe(
      "trackpad"
    );
  });

  test("a notch of one line on macOS is a mouse, whatever its legacy value", () => {
    // Chromium: whole ticks; WebKit: three times the pixels, as a trackpad.
    expect(wheelSource(wheel({ deltaY: 40, wheelDeltaY: -120 }), null)).toBe(
      "mouse"
    );
    expect(wheelSource(wheel({ deltaY: -40 }), null)).toBe("mouse");
  });

  test("macOS's slow notches in fixed point are a mouse in WebKit too", () => {
    // 6554 / 65536 of a line, times 40 pixels.
    expect(
      wheelSource(
        wheel({ deltaY: 6554 * (40 / 65_536), wheelDeltaY: -12 }),
        null
      )
    ).toBe("mouse");
    expect(wheelSource(wheel({ deltaY: -19_662 * (40 / 65_536) }), null)).toBe(
      "mouse"
    );
  });

  test("whole pixels of a trackpad or a Magic Mouse are not notches", () => {
    for (const deltaY of [1, 3, 4, 5, 10, 25, 39]) {
      expect(
        wheelSource(wheel({ deltaY, wheelDeltaY: -3 * deltaY }), null)
      ).toBe("trackpad");
    }
  });

  test("sideways movement is a trackpad", () => {
    expect(wheelSource(wheel({ deltaX: 3, deltaY: 80 }), null)).toBe(
      "trackpad"
    );
  });

  test("one gesture keeps its first answer, the next one is read anew", () => {
    const start = { source: "trackpad", timeStamp: 1000 } as const;
    expect(wheelSource(wheel({ deltaY: 90, timeStamp: 1050 }), start)).toBe(
      "trackpad"
    );
    expect(wheelSource(wheel({ deltaY: 90, timeStamp: 1400 }), start)).toBe(
      "mouse"
    );
  });
});

describe("smoothZoomFactor", () => {
  test("small steps zoom gently, up and down alike, and large ones are capped", () => {
    const inwards = smoothZoomFactor(wheel({ deltaY: -4 }));
    expect(inwards).toBeGreaterThan(1);
    expect(inwards).toBeLessThan(1.05);
    expect(inwards * smoothZoomFactor(wheel({ deltaY: 4 }))).toBeCloseTo(1);
    expect(smoothZoomFactor(wheel({ deltaY: -500 }))).toBeCloseTo(
      smoothZoomFactor(wheel({ deltaY: -50 }))
    );
  });
});

describe("wheelZoomFactor", () => {
  test("away from the user zooms in, towards zooms out by the same step", () => {
    const inwards = wheelZoomFactor(wheel({ deltaY: -100 }));
    const outwards = wheelZoomFactor(wheel({ deltaY: 100 }));
    expect(inwards).toBeCloseTo(1.2);
    expect(inwards * outwards).toBeCloseTo(1);
  });

  test("a line-based notch zooms like a pixel-based one", () => {
    expect(wheelZoomFactor(wheel({ deltaMode: 1, deltaY: -3 }))).toBeCloseTo(
      1.2
    );
  });

  test("a step is never larger than one notch and never too small to feel", () => {
    expect(wheelZoomFactor(wheel({ deltaY: -900 }))).toBeCloseTo(1.2);
    expect(wheelZoomFactor(wheel({ deltaY: -4 }))).toBeGreaterThan(1.05);
    expect(wheelZoomFactor(wheel({ deltaY: 0 }))).toBe(1);
  });
});

describe("isLetGo", () => {
  test("a mouse without a button holds nobody any more", () => {
    expect(isLetGo({ buttons: 0, pointerType: "mouse" })).toBe(true);
    expect(isLetGo({ buttons: 1, pointerType: "mouse" })).toBe(false);
  });

  test("a finger on the glass is never let go", () => {
    expect(isLetGo({ buttons: 0, pointerType: "touch" })).toBe(false);
  });
});

describe("releaseVelocity", () => {
  test("a drag let go while moving keeps its speed", () => {
    const trail = [
      { time: 0, x: 0, y: 0 },
      { time: 16, x: 16, y: -8 },
      { time: 32, x: 32, y: -16 },
    ];
    const velocity = releaseVelocity(trail, 40);
    expect(velocity?.x).toBeCloseTo(1);
    expect(velocity?.y).toBeCloseTo(-0.5);
  });

  test("a drag that rested before it was let go stops", () => {
    const trail = [
      { time: 0, x: 0, y: 0 },
      { time: 16, x: 30, y: 0 },
    ];
    expect(releaseVelocity(trail, 200)).toBeNull();
  });

  test("a slow drag and a single sample stop", () => {
    expect(
      releaseVelocity(
        [
          { time: 0, x: 0, y: 0 },
          { time: 50, x: 2, y: 0 },
        ],
        55
      )
    ).toBeNull();
    expect(releaseVelocity([{ time: 0, x: 0, y: 0 }], 5)).toBeNull();
    expect(releaseVelocity([], 5)).toBeNull();
  });

  test("only the last moments count, and a flick has a top speed", () => {
    const trail = [
      { time: 0, x: 0, y: 0 },
      { time: 400, x: 0, y: 0 },
      { time: 410, x: 200, y: 0 },
    ];
    expect(releaseVelocity(trail, 415)?.x).toBeCloseTo(4);
  });
});

describe("coastStep", () => {
  test("a coast slows down and comes to rest", () => {
    let velocity: { x: number; y: number } | null = { x: 1, y: 0 };
    let travelled = 0;
    let frames = 0;
    while (velocity && frames < 1000) {
      const step = coastStep(velocity, 16);
      expect(Math.abs(step.dx)).toBeLessThanOrEqual(Math.abs(velocity.x) * 16);
      travelled += step.dx;
      ({ velocity } = step);
      frames += 1;
    }
    expect(velocity).toBeNull();
    expect(travelled).toBeGreaterThan(200);
    expect(travelled).toBeLessThan(280);
  });
});

describe("keepInView", () => {
  test("leaves an offset alone while enough of the content shows", () => {
    expect(keepInView(-300, 0, 2000, 800)).toBe(-300);
    expect(keepInView(100, 0, 2000, 800)).toBe(100);
  });

  test("stops content larger than the frame at the middle", () => {
    expect(keepInView(900, 0, 2000, 800)).toBe(400);
    expect(keepInView(-5000, 0, 2000, 800)).toBe(-1600);
  });

  test("keeps content smaller than half the frame whole", () => {
    expect(keepInView(-50, 0, 200, 800)).toBe(0);
    expect(keepInView(700, 0, 200, 800)).toBe(600);
    expect(keepInView(300, 0, 200, 800)).toBe(300);
  });

  test("counts from where the content starts", () => {
    expect(keepInView(0, 1000, 3000, 800)).toBe(-600);
  });
});

describe("keepAtEdges", () => {
  test("a picture smaller than the frame stands in its middle", () => {
    expect(keepAtEdges(-300, 0, 100, 500)).toBe(200);
  });

  test("a larger one leaves no empty room at an edge", () => {
    expect(keepAtEdges(40, 0, 800, 500)).toBe(0);
    expect(keepAtEdges(-900, 0, 800, 500)).toBe(-300);
    expect(keepAtEdges(-120, 0, 800, 500)).toBe(-120);
  });
});

describe("rowStep", () => {
  // A union below two partners, their parents' union above the left one.
  const spots = [
    { key: "grandparents", x: 100, y: 0 },
    { key: "father", x: 100, y: 100 },
    { key: "mother", x: 320, y: 100 },
    { key: "union", x: 210, y: 180 },
    { key: "child", x: 210, y: 280 },
  ];
  const others = (key: string) => spots.filter((spot) => spot.key !== key);

  test("goes to the nearest row, not to what is straight ahead", () => {
    expect(rowStep({ x: 210, y: 180 }, others("union"), false)).toBe("father");
    expect(rowStep({ x: 215, y: 180 }, others("union"), false)).toBe("mother");
    expect(rowStep({ x: 320, y: 100 }, others("mother"), false)).toBe(
      "grandparents"
    );
  });

  test("goes down the same way and stops at the last row", () => {
    expect(rowStep({ x: 100, y: 100 }, others("father"), true)).toBe("union");
    expect(rowStep({ x: 210, y: 180 }, others("union"), true)).toBe("child");
    expect(rowStep({ x: 210, y: 280 }, others("child"), true)).toBeUndefined();
  });
});
