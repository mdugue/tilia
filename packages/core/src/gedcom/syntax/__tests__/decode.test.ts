/* oxlint-disable unicorn/text-encoding-identifier-case -- GedcomEncoding uses the GEDCOM spellings "UTF-8" and "ASCII" */
import { describe, expect, test } from "bun:test";

import {
  decodeAnsel,
  decodeGedcomBytes,
  encodeGedcom,
  parseGedcom,
} from "../index.ts";
import { latin1Bytes, utf16Bytes } from "./fixtures.ts";

const header = (char: string | null, version = "5.5.1"): string =>
  [
    "0 HEAD",
    "1 GEDC",
    `2 VERS ${version}`,
    ...(char === null ? [] : [`1 CHAR ${char}`]),
    "0 @I1@ INDI",
    "",
  ].join("\r\n");

const utf8 = (text: string): Uint8Array => new TextEncoder().encode(text);

describe("decodeAnsel", () => {
  test("diacritics precede their base letter", () => {
    expect(decodeAnsel(latin1Bytes("Mèuller"))).toBe("Müller");
    expect(decodeAnsel(latin1Bytes("Franðcois"))).toBe("François");
    expect(decodeAnsel(latin1Bytes("Renâe"))).toBe("René");
    expect(decodeAnsel(latin1Bytes("êAngstrèom"))).toBe("Ångström");
    expect(decodeAnsel(latin1Bytes("éSimeécek"))).toBe("Šimeček");
  });

  test("special characters", () => {
    expect(decodeAnsel(latin1Bytes("StraÏe"))).toBe("Straße");
    expect(decodeAnsel(latin1Bytes("StraÇe"))).toBe("Straße");
    expect(decodeAnsel(latin1Bytes("¡¢£¤¥¦±²³´µ¶"))).toBe("ŁØĐÞÆŒłøđþæœ");
    expect(decodeAnsel(latin1Bytes("¾¿Ã¹º"))).toBe("□■©£ð");
  });

  test("several diacritics on one base are kept and normalised", () => {
    // Circumflex + acute on "e" => U+1EBF.
    expect(decodeAnsel(latin1Bytes("Viãâet"))).toBe("Viết");
    // Dot below + circumflex on "o" => U+1ED9.
    expect(decodeAnsel(latin1Bytes("òão"))).toBe("ộ");
    expect(decodeAnsel(latin1Bytes("èu")).length).toBe(1);
  });

  test("unknown bytes and dangling marks do not throw", () => {
    expect(decodeAnsel(latin1Bytes("aÿb"))).toBe("a�b");
    expect(decodeAnsel(latin1Bytes("abè\nc"))).toBe("ab̈\nc");
    expect(decodeAnsel(latin1Bytes("abè"))).toBe("ab̈");
    expect(decodeAnsel(new Uint8Array())).toBe("");
  });

  test("large inputs are decoded in chunks", () => {
    const repeats = 5000;
    const text = decodeAnsel(latin1Bytes("Mèuller\n".repeat(repeats)));
    expect(text).toBe("Müller\n".repeat(repeats));
  });
});

describe("decodeGedcomBytes", () => {
  test("UTF-8 with and without BOM", () => {
    const text = `${header("UTF-8")}1 NAME Jürgen /Größe/\n`;
    expect(decodeGedcomBytes(utf8(text))).toEqual({ encoding: "UTF-8", text });
    expect(decodeGedcomBytes(encodeGedcom(text))).toEqual({
      encoding: "UTF-8",
      text,
    });
  });

  test("UTF-16 with BOM", () => {
    const text = `${header("UNICODE")}1 NAME Jürgen /Größe/\n`;
    expect(decodeGedcomBytes(utf16Bytes(text, "LE", true))).toEqual({
      encoding: "UTF-16LE",
      text,
    });
    expect(decodeGedcomBytes(utf16Bytes(text, "BE", true))).toEqual({
      encoding: "UTF-16BE",
      text,
    });
  });

  test("UTF-16 without BOM is detected by its first code unit", () => {
    const text = `${header("UNICODE")}1 NAME Jürgen /Größe/\n`;
    expect(decodeGedcomBytes(utf16Bytes(text, "LE", false))).toEqual({
      encoding: "UTF-16LE",
      text,
    });
    expect(decodeGedcomBytes(utf16Bytes(text, "BE", false))).toEqual({
      encoding: "UTF-16BE",
      text,
    });
  });

  test("ANSEL declared in the header", () => {
    const bytes = latin1Bytes(`${header("ANSEL")}1 NAME Jèurgen /GrèoÏe/\n`);
    const decoded = decodeGedcomBytes(bytes);
    expect(decoded.encoding).toBe("ANSEL");
    expect(decoded.text).toBe(`${header("ANSEL")}1 NAME Jürgen /Größe/\n`);
  });

  test("ANSI spellings decode as Windows-1252", () => {
    for (const label of ["ANSI", "WINDOWS-1252", "CP1252", "IBM WINDOWS"]) {
      const bytes = latin1Bytes(`${header(label)}1 NAME Jürgen \u0080\n`);
      const decoded = decodeGedcomBytes(bytes);
      expect(decoded.encoding).toBe("ANSI");
      expect(decoded.text).toBe(`${header(label)}1 NAME Jürgen €\n`);
    }
  });

  test("DOS code pages fall back to ANSI with a warning", () => {
    const bytes = latin1Bytes(`${header("IBMPC")}1 NAME Jürgen\n`);
    expect(decodeGedcomBytes(bytes).encoding).toBe("ANSI");
    const document = parseGedcom(bytes);
    expect(document.encoding).toBe("ANSI");
    expect(document.warnings).toHaveLength(1);
    expect(document.warnings[0]?.message).toContain("DOS");
  });

  test("plain ASCII", () => {
    const text = `${header("ASCII")}1 NAME John /Doe/\n`;
    expect(decodeGedcomBytes(latin1Bytes(text))).toEqual({
      encoding: "ASCII",
      text,
    });
  });

  test("ASCII with 8-bit bytes is read as ANSI", () => {
    const bytes = latin1Bytes(`${header("ASCII")}1 NAME Jürgen\n`);
    expect(decodeGedcomBytes(bytes)).toEqual({
      encoding: "ANSI",
      text: `${header("ASCII")}1 NAME Jürgen\n`,
    });
  });

  test("valid multi-byte UTF-8 wins over a single-byte declaration", () => {
    for (const label of ["ANSEL", "ANSI", "ASCII"]) {
      const text = `${header(label)}1 NAME Jürgen /Größe/\n`;
      expect(decodeGedcomBytes(utf8(text))).toEqual({
        encoding: "UTF-8",
        text,
      });
      const { warnings } = parseGedcom(utf8(text));
      expect(warnings[0]?.message).toContain("UTF-8");
    }
  });

  test("missing CHAR: UTF-8 when valid, otherwise ANSI", () => {
    const text = `${header(null)}1 NAME Jürgen\n`;
    expect(decodeGedcomBytes(utf8(text)).encoding).toBe("UTF-8");
    expect(decodeGedcomBytes(utf8(text)).text).toBe(text);
    const ansi = latin1Bytes(`${header(null)}1 NAME Jürgen\n`);
    expect(decodeGedcomBytes(ansi)).toEqual({ encoding: "ANSI", text });
    expect(decodeGedcomBytes(new Uint8Array())).toEqual({
      encoding: "UTF-8",
      text: "",
    });
  });

  test("an unknown CHAR label is guessed and reported", () => {
    const bytes = latin1Bytes(`${header("KLINGON")}1 NAME Jürgen\n`);
    const document = parseGedcom(bytes);
    expect(document.encoding).toBe("ANSI");
    expect(document.warnings[0]?.message).toContain("KLINGON");
  });

  test("GEDCOM 7 is always UTF-8", () => {
    const text = `${header("ANSEL", "7.0")}1 NAME Jürgen\n`;
    expect(decodeGedcomBytes(utf8(text)).encoding).toBe("UTF-8");
    // Invalid UTF-8 still decodes (with replacement characters).
    const broken = latin1Bytes(`${header(null, "7.0")}1 NAME Jürgen\n`);
    expect(decodeGedcomBytes(broken)).toEqual({
      encoding: "UTF-8",
      text: `${header(null, "7.0")}1 NAME J�rgen\n`,
    });
  });

  test("a wrong UTF-8 label does not cost the umlauts", () => {
    const text = `${header("UTF-8")}1 NAME Jürgen /Größe/\n`;
    expect(decodeGedcomBytes(latin1Bytes(text))).toEqual({
      encoding: "ANSI",
      text,
    });
    // One broken byte in a file that is UTF-8 stays one broken character.
    const mixed = Uint8Array.from([...utf8(text), 0xe4]);
    expect(decodeGedcomBytes(mixed)).toEqual({
      encoding: "UTF-8",
      text: `${text}\uFFFD`,
    });
  });

  test("a UTF-8 file that already lost its umlauts is still UTF-8", () => {
    const text = `${header("UTF-8")}1 NAME J\uFFFDrgen\n`;
    expect(decodeGedcomBytes(utf8(text))).toEqual({ encoding: "UTF-8", text });
  });

  test("an 8-bit file labelled UNICODE is read by its bytes", () => {
    const text = `${header("UNICODE")}1 NAME Jürgen /Größe/\n`;
    expect(decodeGedcomBytes(utf8(text))).toEqual({ encoding: "UTF-8", text });
    expect(decodeGedcomBytes(latin1Bytes(text))).toEqual({
      encoding: "ANSI",
      text,
    });
  });

  test("a CHAR line outside the header is ignored", () => {
    const text = "0 HEAD\n0 @I1@ INDI\n1 CHAR ANSEL\n1 NAME Jürgen\n";
    expect(decodeGedcomBytes(latin1Bytes(text)).encoding).toBe("ANSI");
  });
});

describe("encodeGedcom", () => {
  test("writes UTF-8 with a BOM by default", () => {
    expect([...encodeGedcom("0 Ä")]).toEqual([
      0xef, 0xbb, 0xbf, 0x30, 0x20, 0xc3, 0x84,
    ]);
    expect([...encodeGedcom("0 Ä", { bom: true })]).toHaveLength(7);
    expect([...encodeGedcom("0 Ä", { bom: false })]).toEqual([
      0x30, 0x20, 0xc3, 0x84,
    ]);
  });

  test("parseGedcom decodes what encodeGedcom wrote", () => {
    const document = parseGedcom(
      encodeGedcom("0 HEAD\n1 GEDC\n2 VERS 7.0.14\n0 @I1@ INDI\n1 NAME Zoë\n")
    );
    expect(document.encoding).toBe("UTF-8");
    expect(document.version).toBe("7.0");
    expect(document.rawVersion).toBe("7.0.14");
    expect(document.records[1]?.children[0]?.value).toBe("Zoë");
    expect(document.warnings).toEqual([]);
  });
});
