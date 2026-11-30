import type { GedcomVersion } from "./types.ts";

/**
 * In 5.5.1 every "@" is doubled, except calendar escapes such as
 * "@#DJULIAN@" or "@#DFRENCH R@", which stay single so DATE values survive.
 * Both directions tokenise left to right with the same grammar, which is
 * what makes them exact inverses.
 */
const ESCAPED_TOKEN = /@#D[A-Z]+(?: [A-Z]+)*@|@@/gu;
const UNESCAPED_TOKEN = /@#D[A-Z]+(?: [A-Z]+)*@|@/gu;

/** A pointer payload: "@I1@", "@VOID@"; never "@@..." or "@#D...@". */
const POINTER = /^@[^@#\s][^@]*@$/u;

export const isPointer = (payload: string): boolean => POINTER.test(payload);

const unescapeLegacy = (text: string): string =>
  text.replaceAll(ESCAPED_TOKEN, (token) => (token === "@@" ? "@" : token));

const escapeLegacy = (text: string): string =>
  text.replaceAll(UNESCAPED_TOKEN, (token) => (token === "@" ? "@@" : token));

/** GEDCOM 7 escapes only a leading "@" of each line. */
const unescapeModernLine = (line: string): string =>
  line.startsWith("@@") ? line.slice(1) : line;

const escapeModernLine = (line: string): string =>
  line.startsWith("@") ? `@${line}` : line;

const mapLines = (text: string, convert: (line: string) => string): string =>
  text.includes("\n")
    ? text
        .split("\n")
        .map((line) => convert(line))
        .join("\n")
    : convert(text);

/** Turns a merged raw payload ("\n" between CONT lines) into its value. */
export const unescapeValue = (raw: string, version: GedcomVersion): string =>
  version === "7.0" ? mapLines(raw, unescapeModernLine) : unescapeLegacy(raw);

/** Inverse of `unescapeValue`. */
export const escapeValue = (value: string, version: GedcomVersion): string =>
  version === "7.0" ? mapLines(value, escapeModernLine) : escapeLegacy(value);
