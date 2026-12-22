import { describe, expect, test } from "bun:test";

import type { PickArea } from "../draw/scene";
import { namedOn, nameHeightOf, placesIn } from "../find";
import { personMark, pickFromMarks } from "../pick";
import { layoutSun } from "../sun";
import { treeOf } from "./family-tree";
import { WORDS } from "./words";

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
      "anna"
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
      "anna"
    );
    expect(places).toHaveLength(1);
    expect(places[0]?.box.right).toBe(30);
  });

  test("the frame follows the shape that is the place, else the box around", () => {
    const field = "M0 0L10 0L5 10Z";
    const [slot] = placesIn(
      [area("anna", [0, 0, 10, 10], field), area("anna", [4, 4, 6, 6])],
      "anna"
    );
    expect(slot?.outline.d).toBe(field);
    const [bar] = placesIn(
      [area("anna", [0, 0, 10, 4]), area("anna", [8, 0, 20, 4])],
      "anna"
    );
    expect(bar?.outline.d).toBe("M0 0H20V4H0Z");
  });
});

test("someone only named in a partner's shape is found there", () => {
  const mark = personMark("anna", 2, ["ben", "carl"]);
  const pick = pickFromMarks({
    group: mark["data-group"],
    named: mark["data-named"],
    person: mark["data-person"],
    pick: mark["data-pick"],
  });
  if (!pick) {
    throw new Error("the mark says nothing");
  }
  const areas = [{ ...area("anna", [0, 0, 10, 10]), pick }];
  expect(placesIn(areas, "carl")).toHaveLength(1);
  expect(placesIn(areas, "anna")).toHaveLength(1);
  expect(placesIn(areas, "dora")).toHaveLength(0);
});

test("without a field of their own a name counts as high as most are", () => {
  expect(nameHeightOf({ ...NO_ONE_DRAWN, nameSizes: [1, 3, 9] }, "anna")).toBe(
    3
  );
});

test("only whose name a founder's disc carries is offered by the search", async () => {
  const snapshot = await treeOf([
    [["Adam", "Berta"], ["Dora"]],
    [["Adam", "Carla"], ["Emil"]],
  ]);
  const idOf = (name: string) =>
    [...snapshot.persons.keys()].find((id) =>
      snapshot.namesByPerson.get(id)?.some((each) => each.given === name)
    ) ?? "";
  const sun = layoutSun(snapshot, idOf("Dora"), WORDS);
  const named = namedOn({ boxes: [], sun });
  const founder = sun.fans.find((fan) => fan.founderId === idOf("Adam"));
  expect(founder?.partnerIds).toHaveLength(2);
  expect(named.has(founder?.partnerIds[0] ?? "")).toBe(true);
  expect(named.has(founder?.partnerIds[1] ?? "")).toBe(false);
  expect(named.has(idOf("Emil"))).toBe(true);

  // A field too small for its name does not call for the largest zoom.
  const fans = sun.fans.map((fan) => ({
    ...fan,
    segments: fan.segments.map((segment) => ({
      ...segment,
      fontSize: 0,
      lines: [],
    })),
  }));
  expect(
    nameHeightOf({ nameSizes: [2, 3, 4], sun: { ...sun, fans } }, idOf("Emil"))
  ).toBe(3);
});
