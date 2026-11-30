/** Maps each char code (0-255) to one byte, for single-byte fixtures. */
export const latin1Bytes = (text: string): Uint8Array =>
  Uint8Array.from(text, (char) => char.codePointAt(0) ?? 0);

const BYTE = 256;

/** UTF-16 bytes for BMP-only text, optionally with a byte order mark. */
export const utf16Bytes = (
  text: string,
  order: "LE" | "BE",
  bom: boolean
): Uint8Array => {
  const out: number[] = [];
  for (const char of bom ? `﻿${text}` : text) {
    const unit = char.codePointAt(0) ?? 0;
    const high = Math.floor(unit / BYTE);
    const low = unit % BYTE;
    out.push(...(order === "LE" ? [low, high] : [high, low]));
  }
  return Uint8Array.from(out);
};

export const GEDCOM_551 = [
  "0 HEAD",
  "1 SOUR TILIA",
  "2 VERS 0.1.0",
  "2 NAME Tilia",
  "1 DEST ANY",
  "1 DATE 30 NOV 2026",
  "1 SUBM @SUB1@",
  "1 GEDC",
  "2 VERS 5.5.1",
  "2 FORM LINEAGE-LINKED",
  "1 CHAR UTF-8",
  "0 @SUB1@ SUBM",
  "1 NAME Erika Mustermann",
  "0 @I1@ INDI",
  "1 NAME Johann /Müller/",
  "2 GIVN Johann",
  "2 SURN Müller",
  "1 SEX M",
  "1 BIRT",
  "2 DATE @#DJULIAN@ 12 MAR 1701",
  "2 PLAC Köln, Rheinland, Deutschland",
  "2 SOUR @S1@",
  "3 PAGE Band 3, S. 17",
  "1 DEAT Y",
  "1 EMAIL johann@@example.org",
  "1 _UID 6F2A4C1E9B7D4E0AA1B2C3D4E5F60718",
  "1 FAMS @F1@",
  "1 NOTE Johann war Schmied in der Alt",
  "2 CONC stadt und zog 1730 nach Bonn.",
  "2 CONT",
  "2 CONT Zweiter Absatz mit @@ Zeichen.",
  "0 @I2@ INDI",
  "1 NAME Anna /Schmidt/",
  "1 SEX F",
  "1 FAMS @F1@",
  "0 @F1@ FAM",
  "1 HUSB @I1@",
  "1 WIFE @I2@",
  "1 MARR",
  "2 DATE ABT 1725",
  "2 PLAC Köln",
  "1 _CUSTOM eigener Wert",
  "2 _SUB tiefer",
  "0 @S1@ SOUR",
  "1 TITL Kirchenbuch St. Maria",
  "1 AUTH Pfarramt",
  "0 @N1@ NOTE Gemeinsame Notiz",
  "1 CONT mit zweiter Zeile",
  "0 TRLR",
  "",
].join("\n");

export const GEDCOM_70 = [
  "0 HEAD",
  "1 GEDC",
  "2 VERS 7.0",
  "1 SCHMA",
  "2 TAG _SKYPEID http://xmlns.com/foaf/0.1/skypeID",
  "1 SOUR https://tilia.example",
  "0 @I1@ INDI",
  "1 NAME Marie /Curie/",
  "1 FAMC @VOID@",
  "1 SNOTE @N1@",
  "1 _SKYPEID marie.curie",
  "1 NOTE @@home is where the heart is",
  "2 CONT second line with a@b.example",
  "2 CONT @@third line",
  "0 @N1@ SNOTE A shared note 🌳",
  "1 CONT over two lines",
  "0 TRLR",
  "",
].join("\n");
