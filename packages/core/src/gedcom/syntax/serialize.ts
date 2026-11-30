import { escapeValue } from "./escape.ts";
import type {
  GedcomNode,
  GedcomVersion,
  SerializeGedcomOptions,
} from "./types.ts";

interface Writer {
  lines: string[];
  version: GedcomVersion;
  /** Maximum line length in UTF-16 code units; Infinity when unlimited. */
  maxLineLength: number;
}

const DEFAULT_MAX_LINE_LENGTH = 255;
const FOREIGN_LINE_BREAK = /\r\n?/gu;
const LOW_SURROGATE_MIN = 0xdc_00;
const LOW_SURROGATE_MAX = 0xdf_ff;

const isBlank = (char: string | undefined): boolean =>
  char === " " || char === "\t";

const isLowSurrogate = (text: string, index: number): boolean => {
  const unit = text.codePointAt(index) ?? 0;
  return unit >= LOW_SURROGATE_MIN && unit <= LOW_SURROGATE_MAX;
};

/**
 * A CONC split is safe when readers that trim line ends lose nothing: no
 * space on either side, not inside a surrogate pair and not inside "@@".
 */
const canSplitAt = (text: string, index: number): boolean => {
  const before = text[index - 1];
  const after = text[index];
  if (isBlank(before) || isBlank(after)) {
    return false;
  }
  if (before === "@" && after === "@") {
    return false;
  }
  return !isLowSurrogate(text, index);
};

/** End of the piece starting at `start`; may exceed the budget if it must. */
const findPieceEnd = (text: string, start: number, budget: number): number => {
  const limit = start + budget;
  if (text.length <= limit) {
    return text.length;
  }
  for (let index = limit; index > start; index -= 1) {
    if (canSplitAt(text, index)) {
      return index;
    }
  }
  for (let index = limit + 1; index < text.length; index += 1) {
    if (canSplitAt(text, index)) {
      return index;
    }
  }
  return text.length;
};

/** Writes one logical line, splitting it with CONC where it is too long. */
const writeLine = (
  writer: Writer,
  level: number,
  prefix: string,
  text: string
): void => {
  if (text === "") {
    writer.lines.push(prefix);
    return;
  }
  let currentPrefix = `${prefix} `;
  let start = 0;
  while (start < text.length) {
    const budget = Math.max(1, writer.maxLineLength - currentPrefix.length);
    const end = findPieceEnd(text, start, budget);
    writer.lines.push(currentPrefix + text.slice(start, end));
    start = end;
    currentPrefix = `${level + 1} CONC `;
  }
};

const writeValue = (
  writer: Writer,
  level: number,
  prefix: string,
  value: string
): void => {
  const normalised = value.replaceAll(FOREIGN_LINE_BREAK, "\n");
  const [first = "", ...rest] = escapeValue(normalised, writer.version).split(
    "\n"
  );
  writeLine(writer, level, prefix, first);
  for (const line of rest) {
    writeLine(writer, level, `${level + 1} CONT`, line);
  }
};

const writeNode = (
  writer: Writer,
  current: GedcomNode,
  level: number
): void => {
  const xref = current.xref === undefined ? "" : `${current.xref} `;
  const prefix = `${level} ${xref}${current.tag}`;
  if (current.pointer === undefined) {
    writeValue(writer, level, prefix, current.value ?? "");
  } else {
    writer.lines.push(`${prefix} ${current.pointer}`);
  }
  for (const child of current.children) {
    writeNode(writer, child, level + 1);
  }
};

/** Serialises records to GEDCOM text; every line ends with a line break. */
export const serializeGedcom = (
  records: readonly GedcomNode[],
  options: SerializeGedcomOptions
): string => {
  const { lineBreak = "\n", version } = options;
  const writer: Writer = {
    lines: [],
    maxLineLength:
      version === "7.0"
        ? Number.POSITIVE_INFINITY
        : (options.maxLineLength ?? DEFAULT_MAX_LINE_LENGTH),
    version,
  };
  for (const record of records) {
    writeNode(writer, record, 0);
  }
  return writer.lines.map((line) => line + lineBreak).join("");
};
