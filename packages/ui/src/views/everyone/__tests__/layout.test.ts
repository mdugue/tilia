import { beforeAll, describe, expect, test } from "bun:test";

import { createDemoTree, openTreeStore } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { dotNear, groupsOfTree, layoutGroups, PHONE_SHAPE } from "../layout";
import type { Everyone } from "../layout";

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
      expect(dotNear(others, dot, 6)).toBeNull();
      expect(dot.x).toBeWithin(0, picture.width + 1);
      expect(dot.y).toBeWithin(0, picture.height + 1);
    }
  });

  test("a small family has room for names, and a phone's picture is no wider", () => {
    const phone = layoutGroups(groupsOfTree(snapshot), PHONE_SHAPE);
    expect(picture.small).toBe(true);
    expect(phone.width).toBeLessThanOrEqual(picture.width);
    expect(phone.dots).toHaveLength(picture.dots.length);
  });

  test("the dot nearest to the pointer, none where it is empty", () => {
    const [first] = picture.dots;
    if (!first) {
      throw new Error("The demo family has persons");
    }
    expect(dotNear(picture.dots, { x: first.x + 1, y: first.y }, 6)).toBe(
      first
    );
    expect(dotNear(picture.dots, { x: -500, y: -500 }, 6)).toBeNull();
  });
});
