import { describe, expect, test } from "bun:test";

import { ahnentafel, implexStats, MAX_AHNENTAFEL_GENERATIONS } from "..";
import { referenceFamily } from "./family";
import { createTree } from "./fixture";

/** Cousin marriage: the root's parents are first cousins. */
const cousinMarriage = () =>
  createTree()
    .person("root", "F")
    .person("father", "M")
    .person("mother", "F")
    .person("pgf", "M")
    .person("pgm", "F")
    .person("mgf", "M")
    .person("mgm", "F")
    .person("ancestor1", "M")
    .person("ancestor2", "F")
    .family("top", ["ancestor1", "ancestor2"])
    .child("top", "pgf")
    .child("top", "mgm")
    .family("p", ["pgf", "pgm"])
    .child("p", "father")
    .family("m", ["mgf", "mgm"])
    .child("m", "mother")
    .family("f", ["father", "mother"])
    .child("f", "root")
    .build();

const pairTable = (sex1: "M" | "F" | "X" | "U", sex2: "M" | "F" | "X" | "U") =>
  ahnentafel(
    createTree()
      .person("one", sex1)
      .person("two", sex2)
      .person("kid")
      .family("f", ["one", "two"])
      .child("f", "kid")
      .build(),
    "kid",
    1
  ).slice(2);

const loneTable = (sex: "M" | "F" | "U") =>
  ahnentafel(
    createTree()
      .person("parent", sex)
      .person("kid")
      .family("f", ["parent"])
      .child("f", "kid")
      .build(),
    "kid",
    1
  ).slice(2);

describe("ahnentafel", () => {
  test("Sosa numbering of the reference family", () => {
    const table = ahnentafel(referenceFamily().build(), "me", 3);
    expect(table).toHaveLength(16);
    expect(table.slice(0, 10)).toEqual([
      null,
      "me",
      "father",
      "mother",
      "gf",
      "gm",
      null,
      null,
      "ggf",
      "ggm",
    ]);
    expect(table.slice(10)).toEqual([null, null, null, null, null, null]);
  });

  test("cousin marriage: the shared couple appears twice", () => {
    const table = ahnentafel(cousinMarriage(), "root", 3);
    expect(table.slice(8)).toEqual([
      "ancestor1",
      "ancestor2",
      null,
      null,
      null,
      null,
      "ancestor1",
      "ancestor2",
    ]);
    expect(implexStats(cousinMarriage(), "root", 3)).toEqual([
      { distinct: 2, generation: 1, known: 2, possible: 2 },
      { distinct: 4, generation: 2, known: 4, possible: 4 },
      { distinct: 2, generation: 3, known: 4, possible: 8 },
    ]);
  });

  test("slot assignment by sex, then by family slot", () => {
    expect(pairTable("M", "F")).toEqual(["one", "two"]);
    expect(pairTable("F", "M")).toEqual(["two", "one"]);
    expect(pairTable("U", "M")).toEqual(["two", "one"]);
    expect(pairTable("M", "U")).toEqual(["one", "two"]);
    expect(pairTable("F", "U")).toEqual(["two", "one"]);
    expect(pairTable("U", "F")).toEqual(["one", "two"]);
    expect(pairTable("F", "F")).toEqual(["one", "two"]);
    expect(pairTable("M", "M")).toEqual(["one", "two"]);
    expect(pairTable("U", "X")).toEqual(["one", "two"]);
  });

  test("a lone parent takes the slot matching their sex", () => {
    expect(loneTable("M")).toEqual(["parent", null]);
    expect(loneTable("F")).toEqual([null, "parent"]);
    expect(loneTable("U")).toEqual(["parent", null]);
  });

  test("the preferred family is the first biological one", () => {
    const tree = createTree()
      .person("adoptiveFather", "M")
      .person("bioMother", "F")
      .person("fosterMother", "F")
      .person("kid")
      .person("fosterKid")
      .family("adoptive", ["adoptiveFather"])
      .child("adoptive", "kid", "adopted")
      .family("bio", ["bioMother"])
      .child("bio", "kid")
      .family("foster", ["fosterMother"])
      .child("foster", "fosterKid", "foster")
      .build();
    expect(ahnentafel(tree, "kid", 1)).toEqual([
      null,
      "kid",
      null,
      "bioMother",
    ]);
    expect(ahnentafel(tree, "fosterKid", 1)).toEqual([
      null,
      "fosterKid",
      null,
      "fosterMother",
    ]);
  });

  test("a family the child grew up in as step-child yields", () => {
    const tree = createTree()
      .person("father", "M")
      .person("stepMother", "F")
      .person("mother", "F")
      .person("kid")
      .family("second", ["father", "stepMother"])
      .child("second", "kid", "biological", "step")
      .family("first", ["father", "mother"])
      .child("first", "kid")
      .build();
    expect(ahnentafel(tree, "kid", 1)).toEqual([
      null,
      "kid",
      "father",
      "mother",
    ]);
  });

  test("a family the child was born into wins over an unknown one", () => {
    const tree = createTree()
      .person("father", "M")
      .person("mother", "F")
      .person("guess", "M")
      .person("kid")
      .family("unsure", ["guess", "mother"])
      .child("unsure", "kid", "unknown", "unknown")
      .family("birth", ["father", "mother"])
      .child("birth", "kid")
      .build();
    expect(ahnentafel(tree, "kid", 1)).toEqual([
      null,
      "kid",
      "father",
      "mother",
    ]);
  });

  test("edge cases: unknown root, zero generations, cycles, clamping", () => {
    const tree = createTree()
      .person("a", "M")
      .person("b", "M")
      .family("fa", ["a"])
      .child("fa", "b")
      .family("fb", ["b"])
      .child("fb", "a")
      .build();
    expect(ahnentafel(tree, "nobody", 2)).toEqual([
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(ahnentafel(tree, "a", 0)).toEqual([null, "a"]);
    expect(ahnentafel(tree, "a", 2).slice(1, 5)).toEqual(["a", "b", null, "a"]);
    expect(implexStats(tree, "a", 99)).toHaveLength(MAX_AHNENTAFEL_GENERATIONS);
  });
});
