import { jdnOfDate } from "../../sanity/context";
import type { GedcomExtensionNode, TargetKind } from "../../schema";
import type {
  MediaItem,
  ResearchNote,
  TreeSnapshot,
} from "../../snapshot/types";
import type { FileStand } from "../../tree-merge/base.ts";
import { fromExtension } from "../shared/extensions.ts";
import { PRIVATE_RESTRICTIONS, restrictionsOf } from "../shared/vocabulary.ts";
import { node } from "../syntax/index.ts";
import type { GedcomNode, GedcomVersion } from "../syntax/index.ts";

export interface GedcomExportOptions {
  version: GedcomVersion;
  /** Default "Urahn". */
  sourceSystem?: string;
  /**
   * Omit private persons and whoever may be alive (`isTreatedAsLiving`),
   * and their events; also families, events, names and pictures marked as
   * not for others (`RESN`).
   */
  excludeLiving?: boolean;
  /** File name per media item, for FILE paths; default: `mediaPath()`. */
  mediaFileName?: (item: MediaItem) => string;
  now?: () => Date;
  /**
   * The stand this file is, and the stands it grew from (D-115). Only a
   * file with every person can be one: a file without the living would
   * read as if they had been deleted.
   */
  stand?: FileStand;
}

export type XrefKind =
  | "person"
  | "family"
  | "source"
  | "repository"
  | "media"
  | "place"
  | "submitter";

/** What every PLAC of one place says, whatever it stands under. */
export interface PlaceLine {
  value: string;
  translations: GedcomNode[];
}

interface SharedNote {
  xref: string;
  note: ResearchNote;
}

export interface ExportContext {
  snapshot: TreeSnapshot;
  version: GedcomVersion;
  options: GedcomExportOptions;
  warnings: string[];
  /** Record ids by row id, per record type. */
  xrefs: Record<XrefKind, Map<string, string>>;
  /** Xrefs of persons left out; pointers to them are dropped. */
  excludedXrefs: Set<string>;
  /** Shared notes by content key; written as NOTE / SNOTE records. */
  sharedNotes: Map<string, SharedNote>;
  /** Xrefs of notes that already have a record with other content. */
  sharedNoteXrefs: Set<string>;
  /** PLAC value and translations per place, built on first use. */
  placeLines: Map<string, PlaceLine>;
  /** When files were imported (`IMPORT_TIMES_META_KEY`). */
  importTimes: ReadonlySet<number>;
  /** Rows written so far, to report what GEDCOM had no place for. */
  written: Set<string>;
  /** Today for the living checks (`todayOf`); `undefined` = the clock. */
  todayJdn: number | undefined;
}

/**
 * Whether a file without the living leaves out what carries this mark: the
 * user or the file said it is not for others (`RESN`), alive or not.
 */
export const isHeldBack = (
  { excludeLiving = false }: GedcomExportOptions,
  { extensions }: { extensions: readonly GedcomExtensionNode[] | null }
): boolean =>
  excludeLiving &&
  (extensions ?? []).some(
    ({ tag, value }) =>
      tag === "RESN" &&
      restrictionsOf(value).some((flag) => PRIVATE_RESTRICTIONS.has(flag))
  );

/** Today as the options give it, for whether someone may be alive. */
export const todayOf = (options: GedcomExportOptions): number | undefined =>
  options.now ? jdnOfDate(options.now()) : undefined;

export const isModern = (ctx: ExportContext): boolean => ctx.version === "7.0";

export const present = (
  nodes: readonly (GedcomNode | undefined)[]
): GedcomNode[] => nodes.filter((child) => child !== undefined);

/** `node` for a text that may be missing or empty: then there is none. */
export const piece = (
  tag: string,
  value: string | null | undefined
): GedcomNode | undefined => (value ? node(tag, value) : undefined);

const byId = (left: { id: string }, right: { id: string }): number =>
  left.id < right.id ? -1 : Number(left.id > right.id);

/** Rows in creation order: UUIDv7 ids sort by time. */
export const inIdOrder = <T extends { id: string }>(
  rows: Iterable<T> | undefined
): T[] => [...(rows ?? [])].toSorted(byId);

export const inSortOrder = <T extends { id: string; sortOrder: number }>(
  rows: Iterable<T> | undefined
): T[] =>
  [...(rows ?? [])].toSorted(
    (left, right) => left.sortOrder - right.sortOrder || byId(left, right)
  );

export const targetKeyOf = (
  kind: TargetKind,
  id: string
): `${TargetKind}:${string}` => `${kind}:${id}`;

const pointsToExcluded = (
  ctx: ExportContext,
  extension: GedcomExtensionNode
): boolean =>
  extension.pointer !== undefined && ctx.excludedXrefs.has(extension.pointer);

const withoutExcluded = (
  ctx: ExportContext,
  extensions: readonly GedcomExtensionNode[]
): GedcomExtensionNode[] => {
  if (ctx.excludedXrefs.size === 0) {
    return [...extensions];
  }
  const kept: GedcomExtensionNode[] = [];
  for (const extension of extensions) {
    if (!pointsToExcluded(ctx, extension)) {
      const children = withoutExcluded(ctx, extension.children ?? []);
      kept.push(children.length > 0 ? { ...extension, children } : extension);
    }
  }
  return kept;
};

/** Pointer structures whose unmapped children are kept as a shell. */
const POINTER_SHELL_TAGS: ReadonlySet<string> = new Set(["FAMS", "REPO"]);

const mergeTarget = (
  nodes: readonly GedcomNode[],
  shell: GedcomExtensionNode
): GedcomNode | undefined => {
  const isPointerShell =
    shell.pointer === undefined || POINTER_SHELL_TAGS.has(shell.tag);
  if (!(shell.shell && isPointerShell)) {
    return undefined;
  }
  return nodes.find(
    (candidate) =>
      candidate.tag === shell.tag && candidate.pointer === shell.pointer
  );
};

const mergeInto = (
  nodes: GedcomNode[],
  extensions: readonly GedcomExtensionNode[]
): void => {
  for (const extension of extensions) {
    const target = mergeTarget(nodes, extension);
    if (target) {
      mergeInto(target.children, extension.children ?? []);
    } else {
      nodes.push(fromExtension(extension));
    }
  }
};

/**
 * Puts preserved extension structures back: a shell (same tag and pointer,
 * no value) gives its children to the generated structure, everything
 * else is appended as it was imported.
 */
export const withExtensions = (
  ctx: ExportContext,
  nodes: readonly GedcomNode[],
  extensions: readonly GedcomExtensionNode[] | null | undefined
): GedcomNode[] => {
  const merged = [...nodes];
  mergeInto(merged, withoutExcluded(ctx, extensions ?? []));
  return merged;
};

/** Splits extensions into those a mapper handles itself and the rest. */
export const takeExtensions = (
  extensions: readonly GedcomExtensionNode[] | null | undefined,
  matches: (extension: GedcomExtensionNode) => boolean
): { taken: GedcomExtensionNode[]; rest: GedcomExtensionNode[] } => {
  const taken: GedcomExtensionNode[] = [];
  const rest: GedcomExtensionNode[] = [];
  for (const extension of extensions ?? []) {
    (matches(extension) ? taken : rest).push(extension);
  }
  return { rest, taken };
};

/** True when a shell for `path` (e.g. PLAC > MAP) is among the extensions. */
export const hasExtension = (
  extensions: readonly GedcomExtensionNode[] | null | undefined,
  ...path: string[]
): boolean => {
  let level = extensions ?? [];
  for (const tag of path) {
    const found = level.find((extension) => extension.tag === tag);
    if (!found) {
      return false;
    }
    level = found.children ?? [];
  }
  return true;
};

export const xrefOf = (
  ctx: ExportContext,
  kind: XrefKind,
  id: string | null | undefined
): string | undefined => (id ? ctx.xrefs[kind].get(id) : undefined);

export const markWritten = (ctx: ExportContext, id: string): void => {
  ctx.written.add(id);
};
