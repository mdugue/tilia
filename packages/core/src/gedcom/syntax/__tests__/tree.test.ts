import { describe, expect, test } from "bun:test";

import {
  childValue,
  findChild,
  findChildren,
  node,
  pathValue,
  pointerNode,
} from "../index.ts";

describe("tree helpers", () => {
  test("node drops falsy children and empty values", () => {
    const includeDeath = false;
    const built = node("INDI", "", [
      node("NAME", "Ada /Lovelace/"),
      undefined,
      null,
      includeDeath && node("DEAT", "Y"),
      pointerNode("FAMS", "@F1@", [node("NOTE", "x"), null]),
    ]);
    expect(built).toEqual({
      children: [
        { children: [], tag: "NAME", value: "Ada /Lovelace/" },
        {
          children: [{ children: [], tag: "NOTE", value: "x" }],
          pointer: "@F1@",
          tag: "FAMS",
        },
      ],
      tag: "INDI",
    });
    expect("value" in built).toBe(false);
  });

  test("lookups", () => {
    const head = node("HEAD", undefined, [
      node("GEDC", undefined, [node("VERS", "7.0")]),
      node("NOTE", "first"),
      node("NOTE", "second"),
      pointerNode("SUBM", "@U1@"),
    ]);
    expect(findChild(head, "NOTE")?.value).toBe("first");
    expect(findChild(head, "NOPE")).toBeUndefined();
    expect(findChildren(head, "NOTE").map((child) => child.value)).toEqual([
      "first",
      "second",
    ]);
    expect(findChildren(head, "NOPE")).toEqual([]);
    expect(childValue(head, "NOTE")).toBe("first");
    expect(childValue(head, "SUBM")).toBeUndefined();
    expect(pathValue(head, "GEDC", "VERS")).toBe("7.0");
    expect(pathValue(head, "GEDC", "FORM")).toBeUndefined();
    expect(pathValue(head, "NOPE", "VERS", "X")).toBeUndefined();
    expect(pathValue(node("NOTE", "self"))).toBe("self");
  });
});
