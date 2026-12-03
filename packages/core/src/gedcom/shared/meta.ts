import type { GedcomNode } from "../syntax/index.ts";

/** tree_meta key: level-0 records no table maps, as a JSON GedcomNode[]. */
export const EXTRA_RECORDS_META_KEY = "gedcom_extra_records";

/** Header tags that point at the home person (Urahn, FH, FTM). */
export const HOME_PERSON_TAGS: ReadonlySet<string> = new Set([
  "_HOME",
  "_ROOT",
]);

/**
 * `TYPE` of the `FACT` that names the line a person founds; the first one
 * is written, all are read.
 */
export const LINEAGE_LABELS = ["Lineage", "Linie"] as const;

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
