import { META_KEYS } from "../../store/store";
import { HOME_PERSON_TAGS, parseStoredNode } from "../shared/meta.ts";
import { findChild, findChildren, node, pointerNode } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import { isModern, xrefOf } from "./context.ts";
import type { ExportContext } from "./context.ts";

const DEFAULT_SOURCE_SYSTEM = "Urahn";
const SOURCE_VERSION = "0.1.0";
const EXTENSION_URI_BASE = "https://tilia.app/gedcom/ext/";
const SUBMITTER_NAME = "Urahn";
const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;
const TIME_PART_WIDTH = 2;

/** Header structures the exporter writes itself. */
const GENERATED_TAGS: ReadonlySet<string> = new Set([
  "GEDC",
  "CHAR",
  "SOUR",
  "DATE",
  "SUBM",
  "SCHMA",
  "FILE",
]);
const SCHEMA_TAG = /^(?<tag>_\S+)\s+(?<uri>\S+)$/u;

const present = (nodes: readonly (GedcomNode | undefined)[]): GedcomNode[] =>
  nodes.filter((child) => child !== undefined);

const pad = (value: number): string =>
  String(value).padStart(TIME_PART_WIDTH, "0");

const dateNode = (now: Date): GedcomNode => {
  const month = MONTHS[now.getUTCMonth()] ?? "JAN";
  const time = [now.getUTCHours(), now.getUTCMinutes(), now.getUTCSeconds()]
    .map(pad)
    .join(":");
  return node("DATE", `${now.getUTCDate()} ${month} ${now.getUTCFullYear()}`, [
    node("TIME", time),
  ]);
};

export const storedHeader = (ctx: ExportContext): GedcomNode | null =>
  parseStoredNode(ctx.snapshot.meta.get(META_KEYS.gedcomHeader));

/** HEAD pointer to the home person; keeps a preserved `_ROOT` spelling. */
const homeNode = (
  ctx: ExportContext,
  preserved: readonly GedcomNode[]
): GedcomNode | undefined => {
  const homeId = ctx.snapshot.meta.get(META_KEYS.homePersonId);
  const xref = xrefOf(ctx, "person", homeId);
  const original = preserved.find((child) => HOME_PERSON_TAGS.has(child.tag));
  return xref ? pointerNode(original?.tag ?? "_HOME", xref) : undefined;
};

const collectExtensionTags = (records: readonly GedcomNode[]): string[] => {
  const tags = new Set<string>();
  const pending = [...records];
  for (let current = pending.pop(); current; current = pending.pop()) {
    if (current.tag.startsWith("_")) {
      tags.add(current.tag);
    }
    pending.push(...current.children);
  }
  return [...tags].toSorted((left, right) => left.localeCompare(right));
};

/**
 * GEDCOM 7 `SCHMA`: one TAG line per extension tag in the file. A 5.5.1
 * file only carries the URIs an imported header declared (as `_SCHMA`),
 * so they survive a detour through the older version.
 */
const schemaNode = (
  stored: GedcomNode | null,
  records: readonly GedcomNode[],
  isComplete: boolean
): GedcomNode | undefined => {
  const declared = new Map<string, string>();
  const schema = stored ? findChild(stored, "SCHMA") : undefined;
  for (const tag of schema ? findChildren(schema, "TAG") : []) {
    const groups = SCHEMA_TAG.exec(tag.value ?? "")?.groups;
    const isForeign = !groups?.uri?.startsWith(EXTENSION_URI_BASE);
    if (groups?.tag && groups.uri && isForeign) {
      declared.set(groups.tag, groups.uri);
    }
  }
  const tags = collectExtensionTags(records).filter(
    (tag) => isComplete || declared.has(tag)
  );
  if (tags.length === 0) {
    return undefined;
  }
  return node(
    "SCHMA",
    undefined,
    tags.map((tag) =>
      node(
        "TAG",
        `${tag} ${declared.get(tag) ?? `${EXTENSION_URI_BASE}${tag}`}`
      )
    )
  );
};

/** 5.5.1 requires a submitter; reuse the imported one or write a stub. */
export const submitterOf = (
  ctx: ExportContext,
  extraRecords: readonly GedcomNode[],
  nextXref: () => string
): { pointer?: string; stub?: GedcomNode } => {
  const stored = storedHeader(ctx);
  const pointer = stored ? findChild(stored, "SUBM")?.pointer : undefined;
  const existing =
    extraRecords.find(
      (record) => record.tag === "SUBM" && record.xref === pointer
    ) ?? extraRecords.find((record) => record.tag === "SUBM" && record.xref);
  if (existing?.xref) {
    return { pointer: existing.xref };
  }
  if (isModern(ctx)) {
    return {};
  }
  const xref = nextXref();
  return {
    pointer: xref,
    stub: { ...node("SUBM", undefined, [node("NAME", SUBMITTER_NAME)]), xref },
  };
};

/** HEAD for the target version, followed by preserved vendor header data. */
export const headerRecord = (
  ctx: ExportContext,
  records: readonly GedcomNode[],
  submitter: string | undefined
): GedcomNode => {
  const stored = storedHeader(ctx);
  const preserved = (stored?.children ?? []).filter(
    (child) => !GENERATED_TAGS.has(child.tag)
  );
  const home = homeNode(ctx, preserved);
  const kept = preserved.filter(
    (child) => !(HOME_PERSON_TAGS.has(child.tag) && child.pointer !== undefined)
  );
  const system = ctx.options.sourceSystem ?? DEFAULT_SOURCE_SYSTEM;
  const tail = [...kept, ...present([home])];
  const gedc = node("GEDC", undefined, [
    node("VERS", ctx.version),
    isModern(ctx) ? undefined : node("FORM", "LINEAGE-LINKED"),
  ]);
  const source = node("SOUR", system, [
    node("VERS", SOURCE_VERSION),
    node("NAME", system),
  ]);
  const date = dateNode((ctx.options.now ?? (() => new Date()))());
  const submitterNode = submitter ? pointerNode("SUBM", submitter) : undefined;
  const schema = schemaNode(stored, [...records, ...tail], isModern(ctx));
  const children = isModern(ctx)
    ? [gedc, schema, source, date, submitterNode]
    : // oxlint-disable-next-line unicorn/text-encoding-identifier-case -- GEDCOM 5.5.1 spells the character set "UTF-8"
      [source, date, submitterNode, gedc, node("CHAR", "UTF-8"), schema];
  return node("HEAD", undefined, [...present(children), ...tail]);
};
