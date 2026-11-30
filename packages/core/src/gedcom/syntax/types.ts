/* oxlint-disable unicorn/text-encoding-identifier-case -- GedcomEncoding uses the GEDCOM spellings "UTF-8" and "ASCII" */
/** One GEDCOM structure: a line plus everything subordinate to it. */
export interface GedcomNode {
  /** Upper-cased standard tag or extension tag such as "_UID". */
  tag: string;
  /** Record id including the at signs, e.g. "@I1@". */
  xref?: string;
  /** Payload with CONT/CONC merged and "@@" unescaped; absent when empty. */
  value?: string;
  /** Set instead of `value` when the payload is a pointer, e.g. "@F3@". */
  pointer?: string;
  children: GedcomNode[];
}

export type GedcomVersion = "5.5.1" | "7.0";

/** ANSI means Windows-1252. */
export type GedcomEncoding =
  | "UTF-8"
  | "UTF-16LE"
  | "UTF-16BE"
  | "ANSEL"
  | "ASCII"
  | "ANSI";

export interface GedcomWarning {
  /** 1-based line number in the decoded text. */
  line: number;
  message: string;
}

export interface GedcomDocument {
  /** All level-0 records in file order, including HEAD and TRLR. */
  records: GedcomNode[];
  version: GedcomVersion;
  /** The literal HEAD.GEDC.VERS, or null when the header has none. */
  rawVersion: string | null;
  /** What the bytes were decoded with. */
  encoding: GedcomEncoding;
  warnings: GedcomWarning[];
}

export interface SerializeGedcomOptions {
  version: GedcomVersion;
  lineBreak?: "\n" | "\r\n";
  /** 5.5.1 only: longer lines are split with CONC. Default 255. */
  maxLineLength?: number;
}

export interface EncodeGedcomOptions {
  bom?: boolean;
}
