import { describe, expect, test } from "bun:test";

import type { PickArea } from "../draw/scene";
import { hostsOf, nameHeightOf, placesIn } from "../find";

/** A shape of a person, an upright box. */
const area = (
  personId: string,
  [left, top, right, bottom]: [number, number, number, number],
  d = "M0 0Z"
): PickArea => ({
  box: { bottom, left, right, top },
  d,
  matrix: [1, 0, 0, 1, 0, 0],
  pick: { group: null, kind: "person", personId },
});

const NO_ONE_DRAWN = { boxes: [], nameSizes: [] };

describe("placesIn", () => {
  test("shapes that touch are one place, the others places of their own", () => {
    const places = placesIn(
      [
        area("anna", [100, 50, 140, 60]),
        area("anna", [0, 10, 40, 14]),
        area("ben", [0, 0, 5, 5]),
        // The name goes on past the end of the bar.
        area("anna", [2, 11, 60, 13]),
      ],
      new Set(["anna"])
    );
    expect(places.map((place) => place.box)).toEqual([
      { bottom: 14, left: 0, right: 60, top: 10 },
      { bottom: 60, left: 100, right: 140, top: 50 },
    ]);
  });

  test("a shape that joins two others makes them one place", () => {
    const places = placesIn(
      [
        area("anna", [0, 0, 10, 10]),
        area("anna", [20, 0, 30, 10]),
        area("anna", [8, 4, 22, 6]),
      ],
      new Set(["anna"])
    );
    expect(places).toHaveLength(1);
    expect(places[0]?.box.right).toBe(30);
  });

  test("the frame follows the shape that is the place, else the box around", () => {
    const field = "M0 0L10 0L5 10Z";
    const hosts = new Set(["anna"]);
    const [slot] = placesIn(
      [area("anna", [0, 0, 10, 10], field), area("anna", [4, 4, 6, 6])],
      hosts
    );
    expect(slot?.outline.d).toBe(field);
    const [bar] = placesIn(
      [area("anna", [0, 0, 10, 4]), area("anna", [8, 0, 20, 4])],
      hosts
    );
    expect(bar?.outline.d).toBe("M0 0H20V4H0Z");
  });
});

describe("hostsOf", () => {
  test("someone named under a partner is found at the partner's disc", () => {
    const centre = {
      fontSize: 4,
      lines: [],
      partner: "Ben",
      partnerId: "ben",
      personId: "anna",
      radius: 10,
      x: 0,
      y: 0,
      years: "",
    };
    const drawn = {
      ...NO_ONE_DRAWN,
      fan: {
        align: "middle" as const,
        centre,
        empty: [],
        height: 20,
        legend: [],
        marks: [],
        nameSizes: [],
        segments: [],
        shown: 2,
        width: 20,
      },
    };
    expect(hostsOf(drawn, "ben")).toEqual(new Set(["ben", "anna"]));
    expect(hostsOf(drawn, "anna")).toEqual(new Set(["anna"]));
  });
});

test("without a field of their own a name counts as high as most are", () => {
  expect(nameHeightOf({ ...NO_ONE_DRAWN, nameSizes: [1, 3, 9] }, "anna")).toBe(
    3
  );
});
