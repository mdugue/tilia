/* oxlint-disable unicorn/text-encoding-identifier-case -- GedcomEncoding uses the GEDCOM spelling "UTF-8" */
import { describe, expect, test } from "bun:test";

import {
  childValue,
  findChild,
  findChildren,
  parseGedcom,
  parseGedcomText,
  pathValue,
} from "../index.ts";
import type { GedcomNode } from "../index.ts";
import { GEDCOM_551, GEDCOM_70, latin1Bytes, utf16Bytes } from "./fixtures.ts";

const record = (records: GedcomNode[], xref: string): GedcomNode => {
  const found = records.find((candidate) => candidate.xref === xref);
  if (!found) {
    throw new Error(`Record ${xref} is missing`);
  }
  return found;
};

describe("parseGedcomText: GEDCOM 5.5.1 fixture", () => {
  const document = parseGedcomText(GEDCOM_551);

  test("document metadata", () => {
    expect(document.version).toBe("5.5.1");
    expect(document.rawVersion).toBe("5.5.1");
    expect(document.encoding).toBe("UTF-8");
    expect(document.warnings).toEqual([]);
    expect(document.records.map((entry) => entry.tag)).toEqual([
      "HEAD",
      "SUBM",
      "INDI",
      "INDI",
      "FAM",
      "SOUR",
      "NOTE",
      "TRLR",
    ]);
  });

  test("header", () => {
    const [head] = document.records;
    expect(head).toBeDefined();
    if (!head) {
      return;
    }
    expect(head.xref).toBeUndefined();
    expect(pathValue(head, "SOUR", "NAME")).toBe("Tilia");
    expect(pathValue(head, "GEDC", "FORM")).toBe("LINEAGE-LINKED");
    expect(findChild(head, "SUBM")).toEqual({
      children: [],
      pointer: "@SUB1@",
      tag: "SUBM",
    });
    expect(findChild(head, "GEDC")?.value).toBeUndefined();
  });

  test("individual with events, escapes and custom tags", () => {
    const person = record(document.records, "@I1@");
    expect(person.tag).toBe("INDI");
    expect(childValue(person, "NAME")).toBe("Johann /Müller/");
    expect(pathValue(person, "NAME", "SURN")).toBe("Müller");
    expect(pathValue(person, "BIRT", "DATE")).toBe("@#DJULIAN@ 12 MAR 1701");
    expect(pathValue(person, "BIRT", "PLAC")).toBe(
      "Köln, Rheinland, Deutschland"
    );
    const birth = findChild(person, "BIRT");
    expect(birth?.value).toBeUndefined();
    const citation = birth && findChild(birth, "SOUR");
    expect(citation?.pointer).toBe("@S1@");
    expect(citation?.value).toBeUndefined();
    expect(citation && childValue(citation, "PAGE")).toBe("Band 3, S. 17");
    expect(childValue(person, "DEAT")).toBe("Y");
    expect(childValue(person, "EMAIL")).toBe("johann@example.org");
    expect(childValue(person, "_UID")).toBe("6F2A4C1E9B7D4E0AA1B2C3D4E5F60718");
    expect(findChild(person, "FAMS")?.pointer).toBe("@F1@");
  });

  test("CONC and CONT are merged into the value", () => {
    const person = record(document.records, "@I1@");
    const note = findChild(person, "NOTE");
    expect(note?.value).toBe(
      "Johann war Schmied in der Altstadt und zog 1730 nach Bonn.\n\nZweiter Absatz mit @ Zeichen."
    );
    expect(note?.children).toEqual([]);
    const shared = record(document.records, "@N1@");
    expect(shared.value).toBe("Gemeinsame Notiz\nmit zweiter Zeile");
  });

  test("family and source", () => {
    const family = record(document.records, "@F1@");
    expect(findChild(family, "HUSB")?.pointer).toBe("@I1@");
    expect(findChild(family, "WIFE")?.pointer).toBe("@I2@");
    expect(pathValue(family, "MARR", "DATE")).toBe("ABT 1725");
    expect(pathValue(family, "_CUSTOM", "_SUB")).toBe("tiefer");
    expect(childValue(record(document.records, "@S1@"), "TITL")).toBe(
      "Kirchenbuch St. Maria"
    );
    expect(document.records.at(-1)).toEqual({ children: [], tag: "TRLR" });
  });
});

describe("parseGedcomText: GEDCOM 7.0 fixture", () => {
  const document = parseGedcomText(GEDCOM_70);

  test("document metadata", () => {
    expect(document.version).toBe("7.0");
    expect(document.rawVersion).toBe("7.0");
    expect(document.warnings).toEqual([]);
  });

  test("schema, void pointer and shared note", () => {
    const [head] = document.records;
    expect(head && pathValue(head, "SCHMA", "TAG")).toBe(
      "_SKYPEID http://xmlns.com/foaf/0.1/skypeID"
    );
    const person = record(document.records, "@I1@");
    expect(findChild(person, "FAMC")).toEqual({
      children: [],
      pointer: "@VOID@",
      tag: "FAMC",
    });
    expect(findChild(person, "SNOTE")?.pointer).toBe("@N1@");
    expect(childValue(person, "_SKYPEID")).toBe("marie.curie");
    expect(record(document.records, "@N1@").value).toBe(
      "A shared note 🌳\nover two lines"
    );
  });

  test("only a leading @@ is unescaped, on every line", () => {
    const person = record(document.records, "@I1@");
    expect(childValue(person, "NOTE")).toBe(
      "@home is where the heart is\nsecond line with a@b.example\n@third line"
    );
    const inner = parseGedcomText("0 HEAD\n1 GEDC\n2 VERS 7.0\n1 NOTE a@@b\n");
    expect(inner.records[0] && childValue(inner.records[0], "NOTE")).toBe(
      "a@@b"
    );
  });

  test("CONC in a 7.0 file is merged with a warning", () => {
    const parsed = parseGedcomText(
      "0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @N1@ SNOTE Alt\n1 CONC stadt\n"
    );
    expect(parsed.records[1]?.value).toBe("Altstadt");
    expect(parsed.warnings).toEqual([
      { line: 5, message: "CONC is not allowed in GEDCOM 7; merged anyway" },
    ]);
  });
});

const versionOf = (vers: string | null) => {
  const lines = ["0 HEAD", "1 GEDC", ...(vers === null ? [] : [vers])];
  const { rawVersion, version } = parseGedcomText(lines.join("\n"));
  return { rawVersion, version };
};

describe("parseGedcomText: version detection", () => {
  test("7.x maps to 7.0, everything else to 5.5.1", () => {
    expect(versionOf("2 VERS 7.0.3")).toEqual({
      rawVersion: "7.0.3",
      version: "7.0",
    });
    expect(versionOf("2 VERS 7.1")).toEqual({
      rawVersion: "7.1",
      version: "7.0",
    });
    expect(versionOf("2 VERS 5.5")).toEqual({
      rawVersion: "5.5",
      version: "5.5.1",
    });
    expect(versionOf("2 VERS 5.5.5 ")).toEqual({
      rawVersion: "5.5.5",
      version: "5.5.1",
    });
    expect(versionOf("2 VERS 70")).toEqual({
      rawVersion: "70",
      version: "5.5.1",
    });
    expect(versionOf("2 VERS")).toEqual({ rawVersion: null, version: "5.5.1" });
    expect(versionOf(null)).toEqual({ rawVersion: null, version: "5.5.1" });
  });

  test("the SOUR version is not mistaken for the GEDCOM version", () => {
    const parsed = parseGedcomText("0 HEAD\n1 SOUR X\n2 VERS 7.0\n");
    expect(parsed.version).toBe("5.5.1");
    expect(parsed.rawVersion).toBeNull();
  });
});

describe("parseGedcomText: tolerance", () => {
  test("empty input yields no records", () => {
    for (const text of ["", "\n\n", "  \r\n\t\r\n", "﻿"]) {
      const document = parseGedcomText(text);
      expect(document.records).toEqual([]);
      expect(document.warnings).toEqual([]);
      expect(document.version).toBe("5.5.1");
      expect(document.rawVersion).toBeNull();
    }
  });

  test("CRLF, CR, BOM, indentation, tabs and blank lines", () => {
    const expected = parseGedcomText(GEDCOM_551).records;
    const crlf = `﻿${GEDCOM_551.replaceAll("\n", "\r\n")}`;
    expect(parseGedcomText(crlf).records).toEqual(expected);
    expect(parseGedcomText(GEDCOM_551.replaceAll("\n", "\r")).records).toEqual(
      expected
    );
    const indented = GEDCOM_551.split("\n")
      .map((line) => {
        const level = Number(line.slice(0, 1));
        return line === ""
          ? line
          : `${"  ".repeat(level)}${line.replace(" ", "\t")}\n`;
      })
      .join("\n");
    const document = parseGedcomText(indented);
    expect(document.records).toEqual(expected);
    expect(document.warnings).toEqual([]);
  });

  test("tags are upper-cased, xrefs and values kept verbatim", () => {
    const document = parseGedcomText(
      "0 @i1_x@ indi\n1 Name  two leading and one trailing space \n1 _uid aBc\n"
    );
    expect(document.records).toEqual([
      {
        children: [
          {
            children: [],
            tag: "NAME",
            value: " two leading and one trailing space ",
          },
          { children: [], tag: "_UID", value: "aBc" },
        ],
        tag: "INDI",
        xref: "@i1_x@",
      },
    ]);
  });

  test("trailing spaces survive CONC merging", () => {
    const document = parseGedcomText(
      "0 @N1@ NOTE one \n1 CONC two\n1 CONC  three\n1 CONT\n1 CONT  \n1 CONC x\n"
    );
    expect(document.records[0]?.value).toBe("one two three\n\n x");
  });

  test("pointers versus escaped text in 5.5.1", () => {
    const document = parseGedcomText(
      [
        "0 @I1@ INDI",
        "1 FAMS @F1@ ",
        "1 FAMC  @F 2@",
        "1 NOTE @@F1@@",
        "1 NOTE @F1@ and more",
        "1 NOTE @F1@",
        "2 CONT more",
        "1 DATE @#DFRENCH R@ 1 VEND 1",
        "1 DATE BET @#DJULIAN@ 1700 AND @#DGREGORIAN@ 1701",
        "1 NOTE a@@b@@@@c @",
        "",
      ].join("\n")
    );
    expect(document.records[0]?.children).toEqual([
      { children: [], pointer: "@F1@", tag: "FAMS" },
      { children: [], pointer: "@F 2@", tag: "FAMC" },
      { children: [], tag: "NOTE", value: "@F1@" },
      { children: [], tag: "NOTE", value: "@F1@ and more" },
      { children: [], tag: "NOTE", value: "@F1@\nmore" },
      { children: [], tag: "DATE", value: "@#DFRENCH R@ 1 VEND 1" },
      {
        children: [],
        tag: "DATE",
        value: "BET @#DJULIAN@ 1700 AND @#DGREGORIAN@ 1701",
      },
      { children: [], tag: "NOTE", value: "a@b@@c @" },
    ]);
  });

  test("an escape split over CONC lines is still unescaped", () => {
    const document = parseGedcomText("0 @N1@ NOTE a@\n1 CONC @b\n");
    expect(document.records[0]?.value).toBe("a@b");
  });

  test("lines without a level continue the previous value", () => {
    const document = parseGedcomText(
      [
        "0 @I1@ INDI",
        "1 NOTE First line",
        "second line of a broken export",
        "  and a third: with punctuation",
        "2 CONT regular continuation",
        "after the continuation",
        "1 SEX F",
        "",
      ].join("\n")
    );
    expect(document.records[0]?.children).toEqual([
      {
        children: [],
        tag: "NOTE",
        value: [
          "First line",
          "second line of a broken export",
          "  and a third: with punctuation",
          "regular continuation",
          "after the continuation",
        ].join("\n"),
      },
      { children: [], tag: "SEX", value: "F" },
    ]);
    expect(document.warnings.map((warning) => warning.line)).toEqual([3, 4, 6]);
    expect(document.warnings[0]?.message).toContain("appended");
  });

  test("garbage before the first record is ignored with a warning", () => {
    const document = parseGedcomText("garbage\n2 CONT lost\n0 HEAD\n");
    expect(document.records).toEqual([{ children: [], tag: "HEAD" }]);
    expect(document.warnings.map((warning) => warning.line)).toEqual([1, 2]);
  });

  test("level jumps attach to the nearest parent", () => {
    const document = parseGedcomText(
      "0 @I1@ INDI\n1 BIRT\n3 DATE 1900\n3 PLAC Ulm\n2 NOTE n\n1 SEX M\n"
    );
    expect(document.records).toEqual([
      {
        children: [
          {
            children: [
              { children: [], tag: "DATE", value: "1900" },
              { children: [], tag: "PLAC", value: "Ulm" },
              { children: [], tag: "NOTE", value: "n" },
            ],
            tag: "BIRT",
          },
          { children: [], tag: "SEX", value: "M" },
        ],
        tag: "INDI",
        xref: "@I1@",
      },
    ]);
    expect(document.warnings.map((warning) => warning.line)).toEqual([3, 4]);
  });

  test("a file that starts below level 0 still yields records", () => {
    const document = parseGedcomText("1 NAME Lost\n2 GIVN Lost\n0 TRLR\n");
    expect(document.records.map((entry) => entry.tag)).toEqual([
      "NAME",
      "TRLR",
    ]);
    expect(document.records[0]?.children[0]?.value).toBe("Lost");
    expect(document.warnings).toHaveLength(1);
  });

  test("CONT nested below a child still continues its owner", () => {
    const document = parseGedcomText(
      "0 @N1@ NOTE a\n1 SOUR @S1@\n1 CONT b\n0 TRLR\n"
    );
    expect(document.records[0]?.value).toBe("a\nb");
    expect(document.records[0]?.children).toHaveLength(1);
  });

  test("never throws on malformed content", () => {
    const samples = [
      "0",
      "0 ",
      "@@@",
      "0 @@ INDI",
      "999 FOO bar",
      "1 CONC orphan",
      "0 @I1@",
      "-1 HEAD",
      "0 HEAD\n1 GEDC\n2 VERS\n3 CONC 7.0",
      "\u0000\u0001\u0002",
      "0 NOTE \uD83C",
    ];
    for (const sample of samples) {
      expect(() => parseGedcomText(sample)).not.toThrow();
    }
  });
});

describe("parseGedcom", () => {
  test("ANSEL bytes", () => {
    const document = parseGedcom(
      latin1Bytes(
        [
          "0 HEAD",
          "1 GEDC",
          "2 VERS 5.5",
          "1 CHAR ANSEL",
          "0 @I1@ INDI",
          "1 NAME Franðcois /Mèuller/",
          "2 SURN Mèuller",
          "1 RESI",
          "2 ADDR HauptstraÏe 1",
          "0 TRLR",
          "",
        ].join("\r\n")
      )
    );
    expect(document.encoding).toBe("ANSEL");
    expect(document.rawVersion).toBe("5.5");
    expect(document.version).toBe("5.5.1");
    expect(document.warnings).toEqual([]);
    const [, person] = document.records;
    expect(person && childValue(person, "NAME")).toBe("François /Müller/");
    expect(person && pathValue(person, "RESI", "ADDR")).toBe("Hauptstraße 1");
  });

  test("UTF-16 bytes", () => {
    for (const order of ["LE", "BE"] as const) {
      for (const bom of [true, false]) {
        const text = GEDCOM_551.replace("1 CHAR UTF-8", "1 CHAR UNICODE");
        const document = parseGedcom(utf16Bytes(text, order, bom));
        expect(document.encoding).toBe(`UTF-16${order}`);
        expect(document.warnings).toEqual([]);
        expect(document.records).toEqual(parseGedcomText(text).records);
        const people = document.records.filter((entry) => entry.tag === "INDI");
        expect(people).toHaveLength(2);
        expect(people[0] && findChildren(people[0], "NAME")).toHaveLength(1);
      }
    }
  });
});
