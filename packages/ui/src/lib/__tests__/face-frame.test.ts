import { expect, test } from "bun:test";

import { faceFrame } from "../face-frame";

const WIDE = { height: 100, width: 200 };

test("the frame shows the square around the middle of the region", () => {
  // A face of 40 x 40 px with its middle at (50, 50) in a 200 x 100 picture.
  const frame = faceFrame({ height: 0.4, width: 0.2, x: 0.15, y: 0.3 }, WIDE);
  expect(frame).toEqual({ height: 2.5, left: -0.75, top: -0.75, width: 5 });
});

test("a region that is not square is held whole, as far as the picture reaches", () => {
  // 100 px wide, 20 px high: the square is 100 px, the whole height.
  const frame = faceFrame({ height: 0.2, width: 0.5, x: 0.5, y: 0 }, WIDE);
  expect(frame).toEqual({ height: 1, left: -1, top: -0, width: 2 });
});

test("without a region or a size the picture is shown whole", () => {
  expect(faceFrame(null, WIDE)).toBeNull();
  expect(
    faceFrame({ height: 0.4, width: 0.2, x: 0, y: 0 }, { height: 0, width: 0 })
  ).toBeNull();
  expect(
    faceFrame({ height: 0.4, width: 0.2, x: 0, y: 0 }, undefined)
  ).toBeNull();
});
