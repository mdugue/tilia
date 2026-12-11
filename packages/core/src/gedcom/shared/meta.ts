import type { GedcomNode } from "../syntax/index.ts";

/** tree_meta key: level-0 records no table maps, as a JSON GedcomNode[]. */
export const EXTRA_RECORDS_META_KEY = "gedcom_extra_records";

/**
 * tree_meta key: when GEDCOM files were imported, as a JSON number[] (ms).
 * A record of such a file that named no change date carries this time and
 * nothing else, which is how an export knows not to make one up.
 */
export const IMPORT_TIMES_META_KEY = "gedcom_import_times";

/**
 * The submitter Urahn writes where GEDCOM 5.5.1 asks for one: a SUBM
 * record with this NAME and nothing else.
 */
export const URAHN_SUBMITTER_NAME = "Urahn";

/** The submitter Urahn writes into a 5.5.1 file itself: nothing to report. */
export const isOwnSubmitter = (record: GedcomNode): boolean =>
  record.tag === "SUBM" &&
  record.children.length === 1 &&
  record.children[0]?.tag === "NAME" &&
  record.children[0].value === URAHN_SUBMITTER_NAME &&
  record.children[0].children.length === 0;

/** Header tags that point at the home person (Urahn, FH, FTM). */
export const HOME_PERSON_TAGS: ReadonlySet<string> = new Set([
  "_HOME",
  "_ROOT",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOptionalString = (value: unknown): value is string | undefined =>
  value === undefined || typeof value === "string";

const isGedcomNode = (value: unknown): value is GedcomNode =>
  isRecord(value) &&
  typeof value.tag === "string" &&
  isOptionalString(value.xref) &&
  isOptionalString(value.value) &&
  isOptionalString(value.pointer) &&
  Array.isArray(value.children) &&
  value.children.every(isGedcomNode);

const parseJson = (text: string): unknown => {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    return undefined;
  }
};

/** Reads a GedcomNode stored as JSON in tree_meta; null when unusable. */
export const parseStoredNode = (
  text: string | undefined
): GedcomNode | null => {
  const parsed = parseJson(text ?? "");
  return isGedcomNode(parsed) ? parsed : null;
};

export const parseStoredNodes = (text: string | undefined): GedcomNode[] => {
  const parsed = parseJson(text ?? "");
  return Array.isArray(parsed) ? parsed.filter(isGedcomNode) : [];
};

export const parseImportTimes = (text: string | undefined): number[] => {
  const parsed = parseJson(text ?? "");
  return Array.isArray(parsed)
    ? parsed.filter((value) => typeof value === "number")
    : [];
};
