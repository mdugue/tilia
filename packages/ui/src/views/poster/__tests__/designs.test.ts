import { describe, expect, test } from "bun:test";

import { storedRecord } from "../../../lib/stored";
import { sameState } from "../../../state/draft-steps";
import { designFrom, designOf, freshName } from "../designs";
import type { Design } from "../designs";
import { parseKept, withPerson, withPoster } from "../kept";
import { DEFAULT_LOOK } from "../look";
import { reused } from "../slot";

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
    expect(sameState(stored(design), design)).toBe(true);
    expect(sameState(stored(design), START)).toBe(false);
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

test("a part of a choice that says the same stays the same object", () => {
  const before = { left: { a: [1] }, other: { b: 1 } };
  expect(reused(before, { left: { a: [1] }, other: { b: 1 } })).toBe(before);
  const next = reused(before, { left: { a: [1] }, other: { b: 2 } });
  expect(next.left).toBe(before.left);
  expect(next.other).toEqual({ b: 2 });
});
