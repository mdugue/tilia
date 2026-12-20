import { describe, expect, it } from "bun:test";

import { artWordsFrom } from "../art-words";
import type { ArtWordsData } from "../art-words";

const data = (nameStyle: ArtWordsData["nameStyle"]): ArtWordsData => ({
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- no era is asked for here
  eras: {} as ArtWordsData["eras"],
  nameStyle,
  names: new Map([["box", "Anna L."]]),
  roles: new Map(),
  shortNames: new Map([["partner", "Karl W."]]),
  undated: "",
  years: new Map(),
});

describe("artWordsFrom", () => {
  it("finds a partner's name when every name is short", () => {
    const words = artWordsFrom(data("short"));
    expect(words.name("partner", "short")).toBe("Karl W.");
    expect(words.name("box", "short")).toBe("Anna L.");
  });

  it("finds a partner's short name beside full names", () => {
    const words = artWordsFrom(data("full"));
    expect(words.name("partner", "short")).toBe("Karl W.");
    expect(words.name("box", "full")).toBe("Anna L.");
  });
});
