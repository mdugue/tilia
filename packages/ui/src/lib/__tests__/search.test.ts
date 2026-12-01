import { describe, expect, test } from "bun:test";

import { RANK, searchEntries, searchKey } from "../search";
import type { SearchEntry, SearchText } from "../search";

const text = (origin: string, body: string, fact: boolean): SearchText => ({
  fact,
  key: searchKey(body),
  origin,
  text: body,
});

const smith: SearchEntry = {
  id: "smith",
  nameKey: searchKey("Johann Lindner"),
  shownKey: searchKey("Berlin Potsdam"),
  texts: [
    text("event", "Schmied und Kirchvater", true),
    text("note", "Johann Lindner ging laut Brief nach Pennsylvania.", false),
  ],
};

const find = (query: string) =>
  searchEntries([smith], query)?.finds.get("smith");

describe("searchEntries", () => {
  test("ranks a name before a fact and a fact before a remark", () => {
    expect(find("lind")?.rank).toBe(RANK.nameStart);
    expect(find("ndner")?.rank).toBe(RANK.name);
    expect(find("schmied")?.rank).toBe(RANK.factWhole);
    expect(find("kirch")?.rank).toBe(RANK.factStart);
    expect(find("vater")?.rank).toBe(RANK.factInside);
    expect(find("brief")?.rank).toBe(RANK.remarkWhole);
    expect(find("xyz")).toBeUndefined();
    expect(searchEntries([smith], " ")).toBeNull();
  });

  test("needs no excerpt for what the row shows", () => {
    expect(find("berlin")).toEqual({
      rank: RANK.factWhole,
      text: null,
      words: [],
    });
  });

  test("shows the text for the words the row does not explain", () => {
    // "Berlin" stands in the row, "Schmied" only in the event.
    const mixed = find("berlin schmied");
    expect(mixed?.text?.origin).toBe("event");
    expect(mixed?.words).toEqual(["schmied"]);
    // The name explains "lindner"; the excerpt is about the other word.
    const named = find("lindner pennsylvania");
    expect(named?.text?.origin).toBe("note");
    expect(named?.words).toEqual(["pennsylvania"]);
    // Every word must be found somewhere.
    expect(find("schmied xyz")).toBeUndefined();
  });
});
