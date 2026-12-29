import { describe, expect, test } from "bun:test";
import path from "node:path";

import {
  formatRoute,
  mainLensOf,
  nameTree,
  parseRoute,
  pictureOf,
  treeOf,
} from "../router";

const SOURCES = path.join(import.meta.dir, "..", "..");
/** Where addresses are made. */
const ROUTER = "state/router.ts";
/** An address written out by hand, in quotes; comments name them freely. */
const BY_HAND = /["'`]#\/[^"]/u;
/** An address worked out once, when the file is loaded. */
const KEPT = /^(?:export )?const \w+ = formatRoute\(/mu;

describe("the project in an address", () => {
  test("is read, and the page it means is the same", () => {
    const hash = "#/@a%2Fb/tree/fan/p1?year=1850";
    expect(treeOf(hash)).toBe("a/b");
    expect(parseRoute(hash)).toEqual(parseRoute("#/family/fan/p1?year=1850"));
    expect(treeOf("#/person/p1")).toBeNull();
    expect(parseRoute("#/@a")).toEqual({ view: "overview" });
    nameTree("a/b");
    expect(formatRoute(parseRoute("#/person/p1"))).toBe("#/@a%2Fb/person/p1");
    nameTree(null);
    expect(formatRoute(parseRoute(hash))).toBe("#/family/fan/p1?year=1850");
  });

  test("names everybody or those around a person, and the year", () => {
    const route = parseRoute("#/family/map/p1?year=1848");
    expect(route).toMatchObject({
      mode: "map",
      year: 1848,
    });
    expect(formatRoute(route)).toBe("#/family/map/p1?year=1848");
    // The map shows; a place is changed where its event is.
    expect(parseRoute("#/family/map/p1/edit")).toEqual(
      parseRoute("#/family/map/p1")
    );
  });

  test("the places to complete are a page, not a record", () => {
    const route = parseRoute("#/places/complete");
    expect(route).toEqual({ part: "complete", view: "places" });
    expect(formatRoute(route)).toBe("#/places/complete");
  });

  test("the tree of everybody and the list of families are places too", () => {
    expect(parseRoute("#/family/graph/p1?all=1")).toMatchObject({ all: true });
    expect(parseRoute("#/family/list?group=families")).toEqual({
      group: "families",
      mode: "list",
      view: "family",
    });
  });

  test("without a person the tree is that of everybody", () => {
    expect(pictureOf(parseRoute("#/family/graph"))).toBe("all");
    expect(pictureOf(parseRoute("#/family/graph/p1"))).toBe("graph");
    expect(pictureOf(parseRoute("#/family/graph/p1?all=1"))).toBe("all");
    expect(mainLensOf("fan")).toBe("graph");
    expect(mainLensOf("time")).toBe("time");
  });

  test("is in every address the app makes", async () => {
    const wrong: string[] = [];
    for await (const file of new Bun.Glob("**/*.{ts,tsx}").scan(SOURCES)) {
      if (file.includes("__tests__") || file === ROUTER) {
        continue;
      }
      const text = await Bun.file(path.join(SOURCES, file)).text();
      const code = text
        .split("\n")
        .filter((line) => !/^\s*(?:\/\/|\/?\*)/u.test(line))
        .join("\n");
      if (BY_HAND.test(code) || KEPT.test(code)) {
        wrong.push(file);
      }
    }
    expect(wrong).toEqual([]);
  });
});
