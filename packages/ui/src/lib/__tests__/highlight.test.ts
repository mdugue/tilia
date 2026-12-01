import { describe, expect, test } from "bun:test";

import { excerptOf, highlightParts } from "../highlight";
import { searchWords } from "../search";

const marked = (text: string, query: string): string =>
  highlightParts(text, searchWords(query))
    .map((part) => (part.hit ? `[${part.text}]` : part.text))
    .join("");

describe("highlightParts", () => {
  test("marks every searched word wherever it occurs", () => {
    expect(marked("Johann Lindner", "lin jo")).toBe("[Jo]hann [Lin]dner");
    expect(marked("Johann Gottlieb Lindner", "ottl")).toBe(
      "Johann G[ottl]ieb Lindner"
    );
    expect(marked("Anna Hanna", "an")).toBe("[An]na H[an]na");
  });

  test("compares like the search: case and diacritics do not count", () => {
    expect(marked("Müller", "mul")).toBe("[Mül]ler");
    expect(marked("Müller", "MÜL")).toBe("[Mül]ler");
    expect(marked("Müller", "mul")).toBe("[Mül]ler");
    expect(marked("Großmann", "oss")).toBe("Gr[oß]mann");
    expect(marked("Strasse", "straße")).toBe("[Strasse]");
  });

  test("keeps punctuation and joins overlapping finds", () => {
    expect(marked("Lindner, Johann", "joh")).toBe("Lindner, [Joh]ann");
    expect(marked("Anna", "an anna")).toBe("[Anna]");
    expect(marked("Müller-Lüdenscheidt", "ler lud")).toBe(
      "Mül[ler]-[Lüd]enscheidt"
    );
  });

  test("stays in place after a letter of two code units", () => {
    expect(marked("𠮷田 Anna", "anna")).toBe("𠮷田 [Anna]");
    expect(marked("𠮷田 Anna", "𠮷")).toBe("[𠮷]田 Anna");
  });

  test("leaves the text alone without a search or a find", () => {
    expect(highlightParts("Anna", [])).toEqual([{ hit: false, text: "Anna" }]);
    expect(marked("Anna", "x")).toBe("Anna");
    expect(marked("", "x")).toBe("");
  });
});

describe("excerptOf", () => {
  const letter =
    "Nach dem Tod des Vaters verkaufte er den Hof und ist laut Brief von 1834 ausgewandert nach Pennsylvania, wo er als Schmied arbeitete.";

  test("starts a few words ahead of the find", () => {
    expect(excerptOf(letter, ["pennsyl"])).toBe(
      "… 1834 ausgewandert nach Pennsylvania, wo er als Schmied arbeitete."
    );
  });

  test("keeps a short text and the beginning of a text whole", () => {
    expect(excerptOf("Schmied in Lancaster", ["lanc"])).toBe(
      "Schmied in Lancaster"
    );
    expect(excerptOf(letter, ["nach"]).startsWith("Nach dem Tod")).toBe(true);
    expect(excerptOf(letter, ["sylvania"])).toContain("Pennsylvania");
    expect(excerptOf("Zeile eins\nZeile zwei", ["zwei"])).toBe(
      "Zeile eins Zeile zwei"
    );
  });

  test("never cuts a character of two code units in half", () => {
    const end = `Ziel ${"a".repeat(154)}😀 und mehr`;
    expect(excerptOf(end, ["ziel"])).toBe(`Ziel ${"a".repeat(154)}😀 …`);
    const start = `${"😀".repeat(40)}Ziel`;
    expect(excerptOf(start, ["ziel"])).toBe(`… ${"😀".repeat(12)}Ziel`);
  });

  test("keeps the find in view whatever separates the words", () => {
    const tabbed = `${"Wort\t".repeat(60)}Ziel am Ende`;
    expect(excerptOf(tabbed, ["ziel"])).toBe(
      "… Wort Wort Wort Wort Wort Ziel am Ende"
    );
    const run = `Anfang ${"a".repeat(300)} Ziel`;
    expect(excerptOf(run, ["ziel"]).endsWith("a Ziel")).toBe(true);
  });
});
