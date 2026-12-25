import { describe, expect, test } from "bun:test";

import { fromCanonical, toCanonical } from "@urahn/core";

import { canonicalDate, createWikiTree } from "../wikitree.ts";
import { parametersOf, PEOPLE, SEARCH } from "./family.ts";

/** A WikiTree that gives one answer and keeps what it was asked. */
const answering = (answer: unknown) => {
  const asked: URLSearchParams[] = [];
  const wikiTree = createWikiTree(async (_url, init) => {
    asked.push(await parametersOf(init));
    return await Promise.resolve(Response.json(answer));
  });
  return { asked, wikiTree };
};

describe("canonicalDate", () => {
  test.each([
    ["1835-11-30", undefined, "30 NOV 1835"],
    ["1857-04-00", "guess", "ABT APR 1857"],
    ["1853-00-00", "before", "BEF 1853"],
    ["0000-00-00", "", null],
    ["", undefined, null],
  ])("%s (%s) is %s", (value, status, expected) => {
    const date = canonicalDate(value, status);
    expect(date).toBe(expected);
    if (date) {
      // What the tree stores is exactly this string.
      expect(toCanonical(fromCanonical(date))).toBe(date);
    }
  });
});

describe("read", () => {
  test("tells the family from who names whom", async () => {
    const { asked, wikiTree } = answering(PEOPLE);
    const record = await wikiTree.read("Meier-1");
    expect(asked[0]?.get("action")).toBe("getPeople");
    expect(asked[0]?.get("nuclear")).toBe("1");
    expect(record?.person).toMatchObject({
      birth: { date: "12 MAR 1801", place: "Lindenau, Sachsen" },
      death: { date: null, place: null },
      given: "Johann",
      sex: "M",
    });
    expect(
      record?.relatives.map(({ relation, person, coParentId }) => [
        relation,
        person.id,
        coParentId,
      ])
    ).toEqual([
      ["parent", "Meier-2", null],
      ["partner", "Schäfer-4", null],
      ["child", "Meier-5", "Schäfer-4"],
      ["sibling", "Meier-6", null],
    ]);
    expect(record?.relatives[1]?.person).toMatchObject({
      given: "Anna Katharina",
      surname: "Schäfer",
      url: "https://www.wikitree.com/wiki/Sch%C3%A4fer-4",
    });
  });

  test("an id nobody has is no entry", async () => {
    const { wikiTree } = answering([
      { people: [], resultByKey: [], status: "" },
    ]);
    expect(await wikiTree.read("Nobody-1")).toBeNull();
  });
});

describe("search", () => {
  test("asks for the birth year with a spread and skips private hits", async () => {
    const { asked, wikiTree } = answering(SEARCH);
    const hits = await wikiTree.search({ birthYear: 1801, surname: "Meier" });
    expect(hits.map((hit) => hit.id)).toEqual(["Meier-1"]);
    expect(asked[0]?.get("BirthDate")).toBe("1801-00-00");
    expect(asked[0]?.get("dateSpread")).toBe("5");
    expect(asked[0]?.has("FirstName")).toBe(false);
  });

  test("a refusal is an error, not an empty result", async () => {
    const wikiTree = createWikiTree(
      async () => await Promise.resolve(new Response(null, { status: 429 }))
    );
    await expect(wikiTree.search({ surname: "Meier" })).rejects.toThrow("429");
  });
});
