import { describe, expect, test } from "bun:test";

import { storedRecord } from "../../../lib/stored";
import { designFrom, designOf, freshName, sameDesign } from "../designs";
import type { Design } from "../designs";
import { parseKept, withPerson, withPoster } from "../kept";
import { DEFAULT_LOOK } from "../look";
import { sameChoice } from "../slot";

const SHOWN = {
  format: "poster",
  kind: "fan",
  part: "ancestors",
  personId: "p1",
  plain: false,
} as const;

const NOTHING = parseKept(null);
const START: Design = designFrom(SHOWN, DEFAULT_LOOK, NOTHING);

/** As the database gives it back. */
const stored = ({ kind, part, personId, ...settings }: Design) =>
  designOf({
    kind,
    part,
    personId,
    settings: storedRecord(JSON.stringify(settings)),
  });

const seen = (look: Partial<typeof DEFAULT_LOOK>): Design =>
  designFrom(SHOWN, { ...DEFAULT_LOOK, ...look }, NOTHING);

describe("a kept design", () => {
  test("comes back as it was kept", () => {
    const kept = withPoster(
      withPerson(NOTHING, "p1", {
        left: { apart: true, branches: [], families: { f1: "none" } },
        reach: null,
      }),
      "fan:ancestors:p1",
      { paper: "A2", title: "Für Oma" }
    );
    const look = { ...DEFAULT_LOOK, own: { Wolf: "#aa3311" } };
    const design = designFrom(SHOWN, look, kept);
    expect(design.poster.title).toBe("Für Oma");
    expect(design.person.reach).toBeNull();
    expect(sameDesign(stored(design), design)).toBe(true);
    expect(sameDesign(stored(design), START)).toBe(false);
  });

  test("says that it changed for a choice, not for a look at the wall", () => {
    expect(sameDesign(seen({ wall: true }), START)).toBe(true);
    expect(sameDesign(seen({ frame: true }), START)).toBe(false);
    expect(sameDesign({ ...START, kind: "tree" }, START)).toBe(false);
  });

  test("written by another version is read as far as it goes", () => {
    const design = designOf({
      kind: "spiral",
      part: "cousins",
      personId: "p1",
      settings: { format: "mug", look: { font: 7, frame: true } },
    });
    expect(design).toMatchObject({ format: "poster", kind: "tree" });
    expect(design.look).toEqual({ ...DEFAULT_LOOK, frame: true });
  });

  test("gets a name no other one has", () => {
    expect(freshName("Fächer", new Set())).toBe("Fächer");
    expect(freshName("Fächer", new Set(["Fächer", "Fächer 2"]))).toBe(
      "Fächer 3"
    );
  });
});

test("choices are the same whatever the order they were made in", () => {
  expect(
    sameChoice({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })
  ).toBe(true);
  expect(sameChoice({ a: 1 }, { a: 1, b: undefined })).toBe(true);
  expect(sameChoice({ a: [1] }, { a: [1, 2] })).toBe(false);
  expect(sameChoice({ a: null }, { a: undefined })).toBe(false);
});
