import { describe, expect, test } from "bun:test";

import { RANK, searchEntries, searchKey } from "../search";
import type { Origin, SearchEntry, SearchText } from "../search";

const text = (origin: Origin, body: string, fact: boolean): SearchText => ({
  fact,
  key: searchKey(body),
  origin,
  text: body,
});

const smith: SearchEntry = {
  id: "smith",
  nameKey: searchKey("Johann Lindner Hans Schmidt"),
  names: [
    text("name", "Johann Lindner", true),
    text("name", "Hans Schmidt", true),
  ],
  shownNameKey: searchKey("Lindner, Johann"),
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
    // "schmied" is inside a word of the event and a whole word of the note.
    const hufschmied: SearchEntry = {
      id: "smith",
      nameKey: searchKey("Anna"),
      names: [text("name", "Anna", true)],
      shownKey: searchKey(""),
      shownNameKey: searchKey("Anna"),
      texts: [
        text("event", "Hufschmied", true),
        text("note", "Er war Schmied.", false),
      ],
    };
    const inFact = searchEntries([hufschmied], "schmied")?.finds.get("smith");
    expect(inFact?.rank).toBe(RANK.factInside);
    expect(inFact?.text?.origin).toBe("event");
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

  test("shows the name a record was found by when the row has another", () => {
    expect(find("lindner")?.text).toBeNull();
    const other = find("schmidt joh");
    expect(other?.rank).toBe(RANK.nameStart);
    expect(other?.text?.text).toBe("Hans Schmidt");
    expect(other?.words).toEqual(["schmidt"]);
  });
});
