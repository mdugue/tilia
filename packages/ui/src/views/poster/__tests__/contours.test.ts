import { expect, test } from "bun:test";

import { contoursOf } from "../contours";

const PLACE = { count: 13, radius: 90, x: 80, y: 160 };

test("the same names give the same lines, other names others", () => {
  const lines = contoursOf("Anna Lange\nPaul Wolf", PLACE);
  expect(contoursOf("Anna Lange\nPaul Wolf", PLACE)).toEqual(lines);
  expect(contoursOf("Anna Lange\nPaula Wolf", PLACE)).not.toEqual(lines);
});

test("no line crosses the next one out", () => {
  for (let family = 0; family < 200; family += 1) {
    const away = contoursOf(`Familie ${family}`, PLACE).map((path) =>
      path
        .slice(1, -1)
        .split("L")
        .map((point) => {
          const [x = 0, y = 0] = point.split(" ").map(Number);
          return Math.hypot(x - PLACE.x, y - PLACE.y);
        })
    );
    for (const [ring, distances] of away.entries()) {
      for (const [index, distance] of distances.entries()) {
        expect(distance).toBeLessThan(away[ring + 1]?.[index] ?? Infinity);
      }
    }
  }
});
