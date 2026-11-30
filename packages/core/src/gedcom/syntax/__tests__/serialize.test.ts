import { describe, expect, test } from "bun:test";

import {
  node,
  parseGedcomText,
  pointerNode,
  serializeGedcom,
} from "../index.ts";
import type { GedcomNode, GedcomVersion } from "../index.ts";
import { GEDCOM_551, GEDCOM_70 } from "./fixtures.ts";

const VERSIONS: readonly GedcomVersion[] = ["5.5.1", "7.0"];

const header = (version: GedcomVersion): GedcomNode =>
  node("HEAD", undefined, [node("GEDC", undefined, [node("VERS", version)])]);

const roundTrip = (
  records: readonly GedcomNode[],
  version: GedcomVersion,
  maxLineLength?: number
): GedcomNode[] =>
  parseGedcomText(serializeGedcom(records, { maxLineLength, version })).records;

describe("serializeGedcom", () => {
  test("lines, pointers, xrefs and empty values", () => {
    const records = [
      header("5.5.1"),
      node("INDI", undefined, [
        node("NAME", "Ada /Lovelace/"),
        node("BIRT", undefined, [node("DATE", "@#DJULIAN@ 10 DEC 1815")]),
        pointerNode("FAMS", "@F1@"),
        node("EMAIL", "ada@example.org"),
      ]),
      node("TRLR"),
    ];
    const [, person] = records;
    if (person) {
      person.xref = "@I1@";
    }
    expect(serializeGedcom(records, { version: "5.5.1" })).toBe(
      [
        "0 HEAD",
        "1 GEDC",
        "2 VERS 5.5.1",
        "0 @I1@ INDI",
        "1 NAME Ada /Lovelace/",
        "1 BIRT",
        "2 DATE @#DJULIAN@ 10 DEC 1815",
        "1 FAMS @F1@",
        "1 EMAIL ada@@example.org",
        "0 TRLR",
        "",
      ].join("\n")
    );
  });

  test("line break option", () => {
    const records = [node("NOTE", "a\nb")];
    expect(serializeGedcom(records, { version: "7.0" })).toBe(
      "0 NOTE a\n1 CONT b\n"
    );
    expect(
      serializeGedcom(records, { lineBreak: "\r\n", version: "7.0" })
    ).toBe("0 NOTE a\r\n1 CONT b\r\n");
    expect(serializeGedcom([], { version: "7.0" })).toBe("");
  });

  test("foreign line breaks inside values become CONT", () => {
    expect(
      serializeGedcom([node("NOTE", "a\r\nb\rc\n\nd\n")], { version: "5.5.1" })
    ).toBe("0 NOTE a\n1 CONT b\n1 CONT c\n1 CONT\n1 CONT d\n1 CONT\n");
  });

  test("escaping per version", () => {
    const records = [
      node("NOTE", "@start a@b @@\n@second\nthird@"),
      node("DATE", "@#DJULIAN@ 1 JAN 1700"),
      node("NOTE", "@I1@"),
      pointerNode("SNOTE", "@VOID@"),
    ];
    expect(serializeGedcom(records, { version: "5.5.1" })).toBe(
      [
        "0 NOTE @@start a@@b @@@@",
        "1 CONT @@second",
        "1 CONT third@@",
        "0 DATE @#DJULIAN@ 1 JAN 1700",
        "0 NOTE @@I1@@",
        "0 SNOTE @VOID@",
        "",
      ].join("\n")
    );
    expect(serializeGedcom(records, { version: "7.0" })).toBe(
      [
        "0 NOTE @@start a@b @@",
        "1 CONT @@second",
        "1 CONT third@",
        "0 DATE @@#DJULIAN@ 1 JAN 1700",
        "0 NOTE @@I1@",
        "0 SNOTE @VOID@",
        "",
      ].join("\n")
    );
    for (const version of VERSIONS) {
      expect(roundTrip([header(version), ...records], version)).toEqual([
        header(version),
        ...records,
      ]);
    }
  });

  test("5.5.1 splits long lines with CONC, 7.0 never does", () => {
    const text = "x".repeat(600);
    const legacy = serializeGedcom([node("NOTE", text)], { version: "5.5.1" });
    const lines = legacy.trimEnd().split("\n");
    expect(lines).toHaveLength(3);
    expect(lines.map((line) => line.length)).toEqual([255, 255, 111]);
    expect(lines[1]?.startsWith("1 CONC x")).toBe(true);
    const modern = serializeGedcom([node("NOTE", text)], { version: "7.0" });
    expect(modern).toBe(`0 NOTE ${text}\n`);
  });

  test("CONC never splits next to a space", () => {
    const records = [node("NOTE", "aaaa bbbb cccc dddd eeee\nffff  gggg hhhh")];
    const out = serializeGedcom(records, {
      maxLineLength: 16,
      version: "5.5.1",
    });
    expect(out).toBe(
      [
        "0 NOTE aaaa bbb",
        "1 CONC b cccc dd",
        "1 CONC dd eeee",
        "1 CONT ffff  ggg",
        "1 CONC g hhhh",
        "",
      ].join("\n")
    );
    expect(roundTrip(records, "5.5.1", 16)).toEqual(records);
  });

  test("text without a safe split point stays on one long line", () => {
    const spaces = `a${" ".repeat(40)}b`;
    const alternating = "a b c d e f g h i j k l m n o p";
    const records = [node("NOTE", `${spaces}\n${alternating}`)];
    const out = serializeGedcom(records, {
      maxLineLength: 16,
      version: "5.5.1",
    });
    expect(out).toBe(`0 NOTE ${spaces}\n1 CONT ${alternating}\n`);
  });

  test("CONC never splits a surrogate pair or an escaped @", () => {
    const records = [node("NOTE", `${"🌳".repeat(9)}${"@".repeat(9)}`)];
    const out = serializeGedcom(records, {
      maxLineLength: 14,
      version: "5.5.1",
    });
    const payloads = out
      .trimEnd()
      .split("\n")
      .map((line) => line.slice("0 NOTE ".length));
    expect(payloads.length).toBeGreaterThan(3);
    for (const payload of payloads) {
      expect(LONE_SURROGATE.test(payload)).toBe(false);
      expect((payload.match(AT_SIGN) ?? []).length % 2).toBe(0);
    }
    expect(roundTrip(records, "5.5.1", 14)).toEqual(records);
  });

  test("the realistic fixtures survive a round trip", () => {
    const legacy = parseGedcomText(GEDCOM_551).records;
    expect(roundTrip(legacy, "5.5.1")).toEqual(legacy);
    expect(roundTrip(legacy, "5.5.1", 20)).toEqual(legacy);
    const modern = parseGedcomText(GEDCOM_70).records;
    expect(roundTrip(modern, "7.0")).toEqual(modern);
    expect(serializeGedcom(modern, { version: "7.0" })).toBe(GEDCOM_70);
  });
});

/** Mulberry32: a small deterministic generator, so failures reproduce. */
const createRandom = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d_2b_79_f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
};

const TAGS = ["NOTE", "NAME", "DATE", "PLAC", "_UID", "_CUSTOM", "TEXT"];
const FRAGMENTS = [
  "a",
  "Wort",
  "longer-word-without-spaces",
  " ",
  "  ",
  "\t",
  "\n",
  "\n\n",
  "@",
  "@@",
  "@I1@",
  "@VOID@",
  "@#DJULIAN@",
  "@#DFRENCH R@ 1 VEND 1",
  "@#D",
  "#",
  "🌳",
  "👨‍👩‍👧",
  "äöü ß",
  "0 HEAD",
  "1 CONC x",
  "x".repeat(300),
  `${"lorem ipsum ".repeat(90)}dolor`,
];

interface Generator {
  random: () => number;
  nextId: number;
}

const pick = <T>(generator: Generator, items: readonly T[]): T => {
  const item = items[Math.floor(generator.random() * items.length)];
  if (item === undefined) {
    throw new Error("Cannot pick from an empty list");
  }
  return item;
};

const randomValue = (generator: Generator): string => {
  const count = 1 + Math.floor(generator.random() * 8);
  let value = "";
  for (let index = 0; index < count; index += 1) {
    value += pick(generator, FRAGMENTS);
  }
  return value;
};

const randomNode = (generator: Generator, depth: number): GedcomNode => {
  const children: GedcomNode[] = [];
  const childCount = depth < 3 ? Math.floor(generator.random() * 4) : 0;
  for (let index = 0; index < childCount; index += 1) {
    children.push(randomNode(generator, depth + 1));
  }
  const kind = generator.random();
  if (kind < 0.15) {
    return node(pick(generator, TAGS), undefined, children);
  }
  if (kind < 0.3) {
    generator.nextId += 1;
    return pointerNode(
      pick(generator, TAGS),
      `@X${generator.nextId}@`,
      children
    );
  }
  return node(pick(generator, TAGS), randomValue(generator), children);
};

const randomRecords = (seed: number, version: GedcomVersion): GedcomNode[] => {
  const generator: Generator = { nextId: 0, random: createRandom(seed) };
  const records = [header(version)];
  const count = 1 + Math.floor(generator.random() * 6);
  for (let index = 0; index < count; index += 1) {
    const record = randomNode(generator, 0);
    if (generator.random() < 0.7) {
      record.xref = `@R${index}@`;
    }
    records.push(record);
  }
  records.push(node("TRLR"));
  return records;
};

const AT_SIGN = /@/gu;
const LONE_SURROGATE = /\p{Surrogate}/u;
const CONC_LINE = /^\d+ CONC (?<payload>.*)$/su;
const BLANK_END = /[ \t]$/u;
const BLANK_START = /^[ \t]/u;
const SEEDS = 150;
const LINE_LENGTHS = [undefined, 255, 80, 24, 12, 1] as const;

describe("round-trip property", () => {
  test("parse(serialize(records)) equals records for random trees", () => {
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      for (const version of VERSIONS) {
        const records = randomRecords(seed, version);
        const maxLineLength = LINE_LENGTHS[seed % LINE_LENGTHS.length];
        const text = serializeGedcom(records, { maxLineLength, version });
        const document = parseGedcomText(text);
        expect(document.version).toBe(version);
        expect(document.warnings).toEqual([]);
        expect(document.records).toEqual(records);
        const crlf = serializeGedcom(records, {
          lineBreak: "\r\n",
          maxLineLength,
          version,
        });
        expect(parseGedcomText(crlf).records).toEqual(records);
      }
    }
  });

  test("CONC pieces never begin or end at a space, 7.0 has no CONC", () => {
    let concLines = 0;
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const records = randomRecords(seed, "5.5.1");
      const lines = serializeGedcom(records, {
        maxLineLength: 40,
        version: "5.5.1",
      }).split("\n");
      for (const [index, line] of lines.entries()) {
        const payload = CONC_LINE.exec(line)?.groups?.payload;
        if (payload !== undefined) {
          concLines += 1;
          expect(BLANK_START.test(payload)).toBe(false);
          expect(BLANK_END.test(lines[index - 1] ?? "")).toBe(false);
          expect(LONE_SURROGATE.test(line)).toBe(false);
        }
      }
      const modern = serializeGedcom(randomRecords(seed, "7.0"), {
        maxLineLength: 40,
        version: "7.0",
      });
      expect(modern.split("\n").some((line) => CONC_LINE.test(line))).toBe(
        false
      );
    }
    expect(concLines).toBeGreaterThan(SEEDS);
  });
});
