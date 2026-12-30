import { beforeAll, describe, expect, test } from "bun:test";

import { createDemoTree, openTreeStore } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { nearestTo } from "../../../components/canvas/placement";
import { syntheticSnapshot } from "../../graph/model/__tests__/fixtures";
import { standsInCrowd } from "../../tree/picture/stands";
import { personKey } from "../../tree/picture/types";
import { dotKey, groupsOfTree, layoutGroups, PHONE_SHAPE } from "../layout";
import type { Everyone } from "../layout";
import { CHOSEN_ZOOM } from "../near";

let snapshot: TreeSnapshot;
let picture: Everyone;

beforeAll(async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  snapshot = await store.snapshot();
  picture = layoutGroups(groupsOfTree(snapshot));
});

describe("everybody as dots", () => {
  test("everyone has one dot, also who is joined to nobody", () => {
    const ids = picture.dots.map(({ personId }) => personId);
    expect(ids.toSorted()).toEqual([...snapshot.persons.keys()].toSorted());
  });

  test("no two dots lie on each other, and all are in the picture", () => {
    for (const dot of picture.dots) {
      const others = picture.dots.filter((other) => other !== dot);
      expect(nearestTo(others, dot, 6)).toBeNull();
      expect(dot.x).toBeWithin(0, picture.width + 1);
      expect(dot.y).toBeWithin(0, picture.height + 1);
    }
  });

  test("a phone's picture is no wider and holds everybody", () => {
    const phone = layoutGroups(groupsOfTree(snapshot), PHONE_SHAPE);
    expect(phone.width).toBeLessThanOrEqual(picture.width);
    expect(phone.dots).toHaveLength(picture.dots.length);
  });

  test("the dot nearest to the pointer, none where it is empty", () => {
    const [first] = picture.dots;
    if (!first) {
      throw new Error("The demo family has persons");
    }
    expect(nearestTo(picture.dots, { x: first.x + 1, y: first.y }, 6)).toBe(
      first
    );
    expect(nearestTo(picture.dots, { x: -500, y: -500 }, 6)).toBeNull();
  });

  test("who stands beside a partner of a later generation too is told apart", () => {
    // Father and son marry daughter and mother.
    const crowd = layoutGroups(
      groupsOfTree(
        syntheticSnapshot(
          ["father", "first", "son", "mother", "late", "daughter"],
          [
            { children: ["son"], id: "f1", partners: ["father", "first"] },
            { children: ["daughter"], id: "f2", partners: ["late", "mother"] },
            { children: [], id: "f3", partners: ["father", "daughter"] },
            { children: [], id: "f4", partners: ["son", "mother"] },
          ]
        )
      )
    );
    const { beside, dots } = crowd;
    const keys = [...dots, ...beside].map(dotKey);
    expect(new Set(keys).size).toBe(keys.length);
    expect(dots.map(({ personId }) => personId).toSorted()).toEqual([
      "daughter",
      "father",
      "first",
      "late",
      "mother",
      "son",
    ]);
    expect(beside.length).toBeGreaterThan(0);
    // The view goes to their own place, and so does whoever flies there.
    const stands = standsInCrowd(crowd, CHOSEN_ZOOM);
    for (const { personId, x, y } of dots) {
      expect(stands.get(personKey(personId))).toMatchObject({ x, y });
    }
  });
});
