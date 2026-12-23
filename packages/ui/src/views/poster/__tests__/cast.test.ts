import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { displayName, partnersOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { castOf } from "../cast";
import { INCLUDE_ALL } from "../include";
import { treeOf } from "./family-tree";

const POSTER = path.join(import.meta.dir, "..");

// Whoever forgets the switch prints the years of the living all the same:
// so no layout, no drawing and no list goes by it itself (D-155).
test("whose dates a poster tells is decided in cast.ts alone", () => {
  const askers = readdirSync(POSTER, { recursive: true })
    .map(String)
    .filter(
      (file) =>
        /\.tsx?$/u.test(file) &&
        !file.includes("__tests__") &&
        /\b(?:isTreatedAsLiving|livingStatusOf|isPrivate)\b/u.test(
          readFileSync(path.join(POSTER, file), "utf-8")
        )
    );
  expect(askers).toEqual(["cast.ts"]);
});

const idOf = (tree: TreeSnapshot, name: string): string => {
  for (const id of tree.persons.keys()) {
    if (displayName(tree, id) === name) {
      return id;
    }
  }
  throw new Error(`No ${name}`);
};

test("who is left out, by a switch or by hand, is not named as a partner either", async () => {
  const tree = await treeOf([
    [["Anna", "Karl"], []],
    [["Anna", "Emil"], ["Ida"]],
  ]);
  const anna = idOf(tree, "Anna");
  const partners = (include = INCLUDE_ALL, gone = new Set<string>()) =>
    partnersOf(
      castOf(tree, { gone, include, part: "everyone", reach: 0, rootId: anna })
        .named,
      anna
    ).flatMap(({ partnerId }) =>
      partnerId ? [displayName(tree, partnerId)] : []
    );
  expect(partners()).toEqual(["Karl", "Emil"]);
  expect(partners({ ...INCLUDE_ALL, formerPartners: false })).toEqual(["Emil"]);
  expect(partners(INCLUDE_ALL, new Set([idOf(tree, "Emil")]))).toEqual([
    "Karl",
  ]);
});
