import type { GedcomExtensionNode } from "../../schema";
import type { GedcomNode } from "../syntax/index.ts";

/*
 * Tags are stored in their standard spelling, whichever version defines
 * them. A tag that only exists in the other version is written with a
 * leading underscore and read back from that spelling, so `_UID` (5.5.1)
 * and `UID` (7.0) are the same thing internally, as are `ROMN` and `_ROMN`.
 */
export const SEVEN_ONLY_TAGS = [
  "UID",
  "EXID",
  "SDATE",
  "TRAN",
  "PHRASE",
  "INIL",
  "NO",
  "CROP",
  "MIME",
  "SCHMA",
] as const;

/** Standard in 5.5.1, removed in 7.0. */
export const FIVE_ONLY_TAGS = [
  "ROMN",
  "FONE",
  "RELA",
  "AFN",
  "RFN",
  "RIN",
  "BLOB",
  "SUBN",
] as const;

const TO_CANONICAL: ReadonlyMap<string, string> = new Map(
  [...SEVEN_ONLY_TAGS, ...FIVE_ONLY_TAGS].map((tag) => [`_${tag}`, tag])
);
const TO_LEGACY: ReadonlyMap<string, string> = new Map(
  [...SEVEN_ONLY_TAGS, "CREA"].map((tag) => [tag, `_${tag}`])
);
const TO_MODERN: ReadonlyMap<string, string> = new Map(
  FIVE_ONLY_TAGS.map((tag) => [tag, `_${tag}`])
);

/** Gives each node, at any depth, the tag `tagOf` names for it, in place. */
const renameTags = (
  nodes: readonly GedcomNode[],
  tagOf: (candidate: GedcomNode) => string | undefined
): void => {
  const pending = [...nodes];
  for (let current = pending.pop(); current; current = pending.pop()) {
    current.tag = tagOf(current) ?? current.tag;
    pending.push(...current.children);
  }
};

/**
 * `CREA` is also 7.0-only, but Ancestry writes an unrelated `_CREA` with a
 * timestamp payload: only the GEDCOM 7 shape (no payload, a DATE) is ours.
 */
const isCreationDate = (candidate: GedcomNode): boolean =>
  candidate.tag === "_CREA" &&
  candidate.value === undefined &&
  candidate.children.some((child) => child.tag === "DATE");

/** Rewrites `_UID`, `_PHRASE`, ... to their GEDCOM 7 spelling, in place. */
export const canonicaliseTags = (nodes: readonly GedcomNode[]): void => {
  renameTags(nodes, (candidate) =>
    isCreationDate(candidate) ? "CREA" : TO_CANONICAL.get(candidate.tag)
  );
};

/** Rewrites GEDCOM 7-only tags to `_TAG` for a 5.5.1 file, in place. */
export const legacyTags = (nodes: readonly GedcomNode[]): void => {
  renameTags(nodes, (candidate) => TO_LEGACY.get(candidate.tag));
};

export const toExtension = (source: GedcomNode): GedcomExtensionNode => {
  const extension: GedcomExtensionNode = { tag: source.tag };
  if (source.value !== undefined) {
    extension.value = source.value;
  }
  if (source.pointer !== undefined) {
    extension.pointer = source.pointer;
  }
  if (source.children.length > 0) {
    extension.children = source.children.map(toExtension);
  }
  return extension;
};

export const fromExtension = (extension: GedcomExtensionNode): GedcomNode => {
  const built: GedcomNode = {
    children: (extension.children ?? []).map(fromExtension),
    tag: extension.tag,
  };
  if (extension.pointer !== undefined) {
    built.pointer = extension.pointer;
  } else if (extension.value !== undefined && extension.value !== "") {
    built.value = extension.value;
  }
  return built;
};

/** Rewrites 5.5.1-only tags to `_TAG` for a GEDCOM 7 file, in place. */
export const modernTags = (nodes: readonly GedcomNode[]): void => {
  renameTags(nodes, (candidate) => TO_MODERN.get(candidate.tag));
};

/** Case- and whitespace-insensitive key for free-text enumerations. */
export const foldLabel = (text: string): string =>
  text.trim().toLowerCase().replaceAll(/\s+/gu, " ");
