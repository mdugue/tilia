import { decodeGedcomBytesDetailed, TEXT_ENCODING } from "./decode.ts";
import { isPointer, unescapeValue } from "./escape.ts";
import type {
  GedcomDocument,
  GedcomEncoding,
  GedcomNode,
  GedcomVersion,
  GedcomWarning,
} from "./types.ts";

type ContinuationKind = "CONT" | "CONC";

interface Continuation {
  kind: ContinuationKind;
  text: string;
  line: number;
}

/** A structure as written in the file, before CONT/CONC are merged. */
interface Draft {
  tag: string;
  xref?: string;
  level: number;
  payload: string;
  continuations: Continuation[];
  children: Draft[];
}

interface ParseState {
  records: Draft[];
  /** Open ancestors, innermost last. */
  stack: Draft[];
  /** The structure the previous line belongs to. */
  last?: Draft;
  warnings: GedcomWarning[];
}

interface ParsedLine {
  level: number;
  xref?: string;
  tag: string;
  payload: string;
}

export const BYTE_ORDER_MARK = "﻿";
export const LINE_BREAK = /\r\n|\r|\n/u;
/** `level [xref] tag [value]`; GEDCOM levels never exceed two digits. */
const LINE =
  /^\s*(?<level>\d{1,2})[ \t]+(?:(?<xref>@[^@\s]+@)[ \t]+)?(?<tag>[A-Za-z0-9_]+)(?:[ \t](?<payload>.*))?$/su;
/**
 * Control characters no GEDCOM value may hold (tab and the line breaks
 * stay). Family Tree Maker pads some values with NUL bytes.
 */
// oxlint-disable-next-line no-control-regex -- these characters are the point
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]+/gu;
const MODERN_VERSION = /^7(?:\.|$)/u;
const FIRST_LINE = 1;

const isContinuationTag = (tag: string): tag is ContinuationKind =>
  tag === "CONT" || tag === "CONC";

export const parseLine = (raw: string): ParsedLine | undefined => {
  const groups = LINE.exec(raw)?.groups;
  if (!groups) {
    return undefined;
  }
  const { level = "0", payload = "", tag = "", xref } = groups;
  return { level: Number(level), payload, tag: tag.toUpperCase(), xref };
};

const openParent = (state: ParseState, level: number): Draft | undefined => {
  while ((state.stack.at(-1)?.level ?? -1) >= level) {
    state.stack.pop();
  }
  return state.stack.at(-1);
};

const addStructure = (
  state: ParseState,
  parsed: ParsedLine,
  line: number
): void => {
  const draft: Draft = {
    children: [],
    continuations: [],
    level: parsed.level,
    payload: parsed.payload,
    tag: parsed.tag,
  };
  if (parsed.xref !== undefined) {
    draft.xref = parsed.xref;
  }
  const parent = openParent(state, parsed.level);
  if (parent) {
    if (parsed.level > parent.level + 1) {
      state.warnings.push({
        line,
        message: `Level jumps from ${parent.level} to ${parsed.level}; attached to the nearest parent`,
      });
    }
    parent.children.push(draft);
  } else {
    if (parsed.level > 0) {
      state.warnings.push({
        line,
        message: `Level ${parsed.level} line without a parent; treated as a record`,
      });
    }
    state.records.push(draft);
  }
  state.stack.push(draft);
  state.last = draft;
};

const continuationOwner = (
  state: ParseState,
  level: number
): Draft | undefined =>
  state.stack.findLast((draft) => draft.level < level) ?? state.last;

const addContinuation = (
  state: ParseState,
  kind: ContinuationKind,
  parsed: ParsedLine,
  line: number
): void => {
  const owner = continuationOwner(state, parsed.level);
  if (!owner) {
    state.warnings.push({
      line,
      message: `${kind} line without a preceding structure; ignored`,
    });
    return;
  }
  owner.continuations.push({ kind, line, text: parsed.payload });
  state.last = owner;
};

/** Raw line breaks inside a value, as written by broken exporters. */
const addBrokenLine = (state: ParseState, raw: string, line: number): void => {
  if (!state.last) {
    state.warnings.push({
      line,
      message: "Line does not start with a level number; ignored",
    });
    return;
  }
  state.last.continuations.push({ kind: "CONT", line, text: raw });
  state.warnings.push({
    line,
    message:
      "Line does not start with a level number; appended to the previous value",
  });
};

const consumeLine = (state: ParseState, raw: string, line: number): void => {
  if (raw.trim() === "") {
    return;
  }
  const parsed = parseLine(raw);
  if (!parsed) {
    addBrokenLine(state, raw, line);
    return;
  }
  if (isContinuationTag(parsed.tag)) {
    addContinuation(state, parsed.tag, parsed, line);
    return;
  }
  addStructure(state, parsed, line);
};

const findDraft = (
  drafts: readonly Draft[] | undefined,
  tag: string
): Draft | undefined => drafts?.find((draft) => draft.tag === tag);

const readRawVersion = (records: readonly Draft[]): string | null => {
  const head = findDraft(records, "HEAD");
  const gedc = findDraft(head?.children, "GEDC");
  const version = findDraft(gedc?.children, "VERS")?.payload.trim();
  return version === undefined || version === "" ? null : version;
};

const toVersion = (rawVersion: string | null): GedcomVersion =>
  rawVersion !== null && MODERN_VERSION.test(rawVersion) ? "7.0" : "5.5.1";

const mergePayload = (
  draft: Draft,
  version: GedcomVersion,
  warnings: GedcomWarning[]
): string => {
  let merged = draft.payload;
  for (const { kind, line, text } of draft.continuations) {
    if (kind === "CONT") {
      merged += `\n${text}`;
    } else {
      merged += text;
      if (version === "7.0") {
        warnings.push({
          line,
          message: "CONC is not allowed in GEDCOM 7; merged anyway",
        });
      }
    }
  }
  return merged;
};

/** Stray spaces around a pointer are harmless in 5.5.1, where "@" is doubled. */
const pointerCandidate = (payload: string, version: GedcomVersion): string =>
  version === "7.0" ? payload.trimEnd() : payload.trim();

const finishDraft = (
  draft: Draft,
  version: GedcomVersion,
  warnings: GedcomWarning[]
): GedcomNode => {
  const finished: GedcomNode = { children: [], tag: draft.tag };
  if (draft.xref !== undefined) {
    finished.xref = draft.xref;
  }
  const candidate = pointerCandidate(draft.payload, version);
  if (draft.continuations.length === 0 && isPointer(candidate)) {
    finished.pointer = candidate;
  } else {
    const merged = mergePayload(draft, version, warnings);
    if (merged !== "") {
      finished.value = unescapeValue(merged, version);
    }
  }
  for (const child of draft.children) {
    finished.children.push(finishDraft(child, version, warnings));
  }
  return finished;
};

const parseDecoded = (
  text: string,
  encoding: GedcomEncoding
): GedcomDocument => {
  const state: ParseState = { records: [], stack: [], warnings: [] };
  const marked = text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text;
  const body = marked.replaceAll(CONTROL_CHARACTERS, "");
  if (body.length !== marked.length) {
    state.warnings.push({
      line: FIRST_LINE,
      message: `${marked.length - body.length} control character(s) were removed`,
    });
  }
  for (const [index, raw] of body.split(LINE_BREAK).entries()) {
    consumeLine(state, raw, index + FIRST_LINE);
  }
  const rawVersion = readRawVersion(state.records);
  const version = toVersion(rawVersion);
  const records = state.records.map((draft) =>
    finishDraft(draft, version, state.warnings)
  );
  state.warnings.sort((left, right) => left.line - right.line);
  return { encoding, rawVersion, records, version, warnings: state.warnings };
};

/** Parses already decoded GEDCOM text. Never throws on malformed content. */
export const parseGedcomText = (text: string): GedcomDocument =>
  parseDecoded(text, TEXT_ENCODING);

/** Detects the encoding, decodes and parses a GEDCOM file. */
export const parseGedcom = (bytes: Uint8Array): GedcomDocument => {
  const { encoding, notes, text } = decodeGedcomBytesDetailed(bytes);
  const document = parseDecoded(text, encoding);
  const encodingWarnings = notes.map((message) => ({
    line: FIRST_LINE,
    message,
  }));
  return {
    ...document,
    warnings: [...encodingWarnings, ...document.warnings],
  };
};
