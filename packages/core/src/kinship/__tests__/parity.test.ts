import { beforeAll, describe, expect, test } from "bun:test";

import { nearest } from "tree-utile/relate";
import type { Relationship } from "tree-utile/relate";
import { term } from "tree-utile/terms";
import { de } from "tree-utile/terms/de";

import { describeKinship, findKinship } from "..";
import type { Kinship } from "..";
import { openTestStore } from "../../demo/__tests__/support";
import { createLargeDemoTree } from "../../demo/large/tree";
import type { TreeSnapshot } from "../../snapshot";
import { kinGraphOf } from "../kin-data";
import { referenceFamily } from "./family";

/*
 * Both kinship engines side by side, until the views switch to tree-utile:
 * for every person of a tree, what the old engine and the library say that
 * person is to one fixed person.
 */

const ALL_LINKS = {
  descent: ["biological", "unknown", "adoptive", "foster", "guardian", "step"],
} as const;

const STYLE = { generations: "count" } as const;

interface Pair {
  toId: string;
  old: Kinship | null;
  next: Relationship<string> | undefined;
}

const compare = (snapshot: TreeSnapshot, fromId: string, every = 1): Pair[] => {
  const { index } = kinGraphOf(snapshot);
  const toIds = [...snapshot.persons.keys()].filter(
    (_id, position) => position % every === 0
  );
  return toIds.map((toId) => ({
    next: nearest(index, fromId, toId, {
      maxSteps: 30,
      order: "pathKind",
      view: ALL_LINKS,
    })[0],
    old: findKinship(snapshot, fromId, toId),
    toId,
  }));
};

/** Plain blood relatives: the German wording must be identical. */
const isPlainBlood = (kinship: Kinship | null): kinship is Kinship =>
  kinship?.kind === "blood" && !kinship.nonBiological;

const expectSameBloodTerms = (snapshot: TreeSnapshot, pairs: Pair[]): void => {
  const differing: string[] = [];
  for (const { toId, old, next } of pairs) {
    if (!isPlainBlood(old)) {
      continue;
    }
    const expected = describeKinship(old, snapshot, "de");
    const actual = next ? term(next.path, de, STYLE).text : "—";
    if (actual !== expected) {
      differing.push(`${toId}: ${expected} | ${actual}`);
    }
  }
  expect(differing).toEqual([]);
};

const expectSameShape = (pairs: Pair[]): void => {
  const differing: string[] = [];
  for (const { toId, old, next } of pairs) {
    if (!old || old.kind === "self") {
      continue;
    }
    const births = old.kind === "partner" ? 0 : old.up + old.down;
    const expectedKind = old.kind === "blood" ? "blood" : "inLaw";
    const isStepSibling = old.kind === "step" && old.up === 1 && old.down === 1;
    if (isStepSibling) {
      continue;
    }
    if (next?.metrics.kind !== expectedKind || next.metrics.births !== births) {
      differing.push(
        `${toId}: ${old.kind} ${births} | ${next?.metrics.kind} ${next?.metrics.births}`
      );
    }
  }
  expect(differing).toEqual([]);
};

describe("reference family", () => {
  const snapshot = referenceFamily().build();
  const pairs = compare(snapshot, "me");

  test("blood relatives are named alike", () => {
    expectSameBloodTerms(snapshot, pairs);
  });

  test("every relationship has the same kind and distance", () => {
    expectSameShape(pairs);
  });

  test("the library finds everyone the old engine finds", () => {
    expect(pairs.filter(({ old, next }) => old && !next)).toEqual([]);
  });
});

/** Every third person keeps the run short and still covers 12 generations. */
const LARGE_DEMO_SAMPLE = 3;
const LARGE_DEMO_TIMEOUT_MS = 60_000;

describe("large demo", () => {
  let snapshot: TreeSnapshot;
  let pairs: Pair[];

  beforeAll(async () => {
    const store = await openTestStore();
    const { homePersonId } = await createLargeDemoTree(store);
    snapshot = await store.snapshot();
    pairs = compare(snapshot, homePersonId, LARGE_DEMO_SAMPLE);
  }, LARGE_DEMO_TIMEOUT_MS);

  test("blood relatives are named alike", () => {
    expect(pairs.filter(({ old }) => isPlainBlood(old)).length).toBeGreaterThan(
      500
    );
    expectSameBloodTerms(snapshot, pairs);
  });

  test("every relationship has the same kind and distance", () => {
    expectSameShape(pairs);
  });

  test("the library finds everyone the old engine finds", () => {
    expect(pairs.filter(({ old, next }) => old && !next)).toEqual([]);
  });
});
