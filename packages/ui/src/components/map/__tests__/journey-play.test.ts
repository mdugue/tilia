import { describe, expect, test } from "bun:test";

import {
  lengthOf,
  momentAt,
  planJourney,
  shotAt,
  spotAt,
} from "../journey-play";

const HOME = { lat: 51, lng: 13 };
const PORT = { lat: 53.5, lng: 10 };
const FAR = { lat: 40.7, lng: -74 };

const LIFE = planJourney([
  { spot: HOME, visit: "birth" },
  { spot: HOME, visit: "baptism" },
  { spot: PORT, visit: "leaving" },
  { spot: FAR, visit: "arrival" },
]);

describe("a journey that is played", () => {
  test("two events at one place have no way between them", () => {
    expect(LIFE.steps.map(({ ways }) => ways.length)).toEqual([0, 0, 1, 1]);
  });

  test("the longer way takes longer", () => {
    const [toPort, toFar] = LIFE.steps
      .slice(2)
      .map(({ arrives, leaves }) => arrives - leaves);
    expect(toFar).toBeGreaterThan(toPort ?? Number.POSITIVE_INFINITY);
  });

  test("the traveller is at the place the caption names", () => {
    for (const [index, { arrives, spot }] of LIFE.steps.entries()) {
      expect(momentAt(LIFE, arrives)).toEqual({ along: 1, index });
      expect(spotAt(LIFE, arrives)).toEqual(spot);
    }
    expect(momentAt(LIFE, LIFE.duration).index).toBe(3);
  });

  test("without motion they are at the next place at once", () => {
    const leaves = (LIFE.steps[2]?.leaves ?? 0) + 0.1;
    expect(spotAt(LIFE, leaves, 0, true)).toEqual(PORT);
    expect(spotAt(LIFE, leaves)).not.toEqual(PORT);
  });

  test("the view turns to both ends of a way before it begins", () => {
    const leaves = LIFE.steps[3]?.leaves ?? 0;
    expect(shotAt(LIFE, leaves - 0.1)?.points).toEqual([PORT, FAR]);
  });

  test("two who meet each have their own way there", () => {
    const pair = planJourney([
      { spot: HOME, visit: "his birth", who: [0] },
      { spot: FAR, visit: "her birth", who: [1] },
      { spot: PORT, visit: "wedding", who: [0, 1] },
    ]);
    expect(pair.steps[2]?.ways).toEqual([
      { from: HOME, who: 0 },
      { from: FAR, who: 1 },
    ]);
    expect(spotAt(pair, 0, 1)).toBeNull();
    expect(spotAt(pair, pair.duration, 0)).toEqual(PORT);
    expect(spotAt(pair, pair.duration, 1)).toEqual(PORT);
    expect(lengthOf(pair)).toBeGreaterThan(6000);
  });
});
