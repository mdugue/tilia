import { extensionOf, mediaPath } from "../../media/service";
import type {
  MediaItem,
  Repository,
  ResearchTask,
  Source,
} from "../../snapshot/types";
import { mediumOfMimeType } from "../shared/media.ts";
import { decodeSourceType, encodeSourceType } from "../shared/vocabulary.ts";
import { node, pointerNode } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  hasExtension,
  inIdOrder,
  isModern,
  markWritten,
  withExtensions,
  xrefOf,
} from "./context.ts";
import type { ExportContext, GedcomExportOptions } from "./context.ts";
import {
  dateNode,
  mediaNodes,
  noteNodes,
  taskChildren,
  taskNodes,
} from "./details.ts";

const EXPORTED_TASK_TARGETS: ReadonlySet<string> = new Set([
  "person",
  "family",
  "source",
]);

const present = (nodes: readonly (GedcomNode | undefined)[]): GedcomNode[] =>
  nodes.filter((child) => child !== undefined);

const piece = (tag: string, value: string | null): GedcomNode | undefined =>
  value ? node(tag, value) : undefined;

// --- Sources and repositories ----------------------------------------------

/** `_TYPE`: only when the source type does not follow from a kept hint. */
const sourceTypeNode = (source: Source): GedcomNode | undefined => {
  const extensions = source.extensions ?? [];
  const hint = extensions.find((extension) => extension.tag === "_TYPE");
  const medium = extensions
    .find((extension) => extension.tag === "REPO")
    ?.children?.find((child) => child.tag === "CALN")
    ?.children?.find((child) => child.tag === "MEDI");
  const implied =
    decodeSourceType(hint?.value) ?? decodeSourceType(medium?.value) ?? "other";
  return implied === source.type
    ? undefined
    : node("_TYPE", encodeSourceType(source.type));
};

const repositoryLink = (
  ctx: ExportContext,
  source: Source
): GedcomNode | undefined => {
  const xref = xrefOf(ctx, "repository", source.repositoryId);
  if (!xref) {
    return source.callNumber ? node("_CALN", source.callNumber) : undefined;
  }
  return pointerNode("REPO", xref, [piece("CALN", source.callNumber)]);
};

export const sourceRecord = (
  ctx: ExportContext,
  source: Source
): GedcomNode => {
  const { id } = source;
  const children = present([
    piece("TITL", source.title),
    piece("ABBR", source.abbreviation),
    piece("AUTH", source.author),
    piece("PUBL", source.publication),
    piece("TEXT", source.text),
    repositoryLink(ctx, source),
    sourceTypeNode(source),
    piece("UID", source.uid),
    piece("NOTE", source.note),
    ...taskNodes(ctx, "source", id),
    ...mediaNodes(ctx, "source", id),
    ...noteNodes(ctx, "source", id),
  ]);
  return {
    ...node(
      "SOUR",
      undefined,
      withExtensions(ctx, children, source.extensions)
    ),
    xref: xrefOf(ctx, "source", id),
  };
};

export const repositoryRecord = (
  ctx: ExportContext,
  repository: Repository
): GedcomNode => {
  const { id } = repository;
  const children = present([
    piece("NAME", repository.name),
    piece("ADDR", repository.address),
    piece("PHON", repository.phone),
    piece("EMAIL", repository.email),
    piece("WWW", repository.url),
    piece("UID", repository.uid),
    piece("NOTE", repository.note),
    ...noteNodes(ctx, "repository", id),
  ]);
  return {
    ...node(
      "REPO",
      undefined,
      withExtensions(ctx, children, repository.extensions)
    ),
    xref: xrefOf(ctx, "repository", id),
  };
};

// --- Media -----------------------------------------------------------------

/** Path of a media file in the FILE payload and in a GEDZIP archive. */
export const mediaFilePath = (
  options: Pick<GedcomExportOptions, "mediaFileName">,
  item: MediaItem
): string =>
  options.mediaFileName?.(item) ??
  mediaPath({ extension: item.fileExtension, sha256: item.sha256 });

const baseName = (path: string): string => path.split("/").at(-1) ?? path;

/** GEDCOM 7 FILE payloads are URL references: escape each path segment. */
const filePayload = (ctx: ExportContext, path: string): string =>
  isModern(ctx) ? path.split("/").map(encodeURIComponent).join("/") : path;

export const mediaRecord = (
  ctx: ExportContext,
  item: MediaItem
): GedcomNode => {
  const path = mediaFilePath(ctx.options, item);
  const medium = mediumOfMimeType(item.mimeType);
  const hasMedium = hasExtension(item.extensions, "FILE", "FORM", "MEDI");
  const form = isModern(ctx)
    ? node("FORM", item.mimeType, [
        medium && !hasMedium ? node("MEDI", medium) : undefined,
      ])
    : node("FORM", item.fileExtension || extensionOf(path));
  const originalName =
    item.originalName && item.originalName !== baseName(path)
      ? node("_ONAME", item.originalName)
      : undefined;
  const children = present([
    node("FILE", filePayload(ctx, path), [
      form,
      piece("TITL", item.title),
      originalName,
    ]),
    piece("UID", item.uid),
    dateNode(ctx, item.dateValue, "_DATE"),
    piece("NOTE", item.description),
    item.transcription
      ? node("NOTE", item.transcription, [
          node("_TRANSCRIPT", item.transcriptionStatus),
        ])
      : undefined,
    ...noteNodes(ctx, "media", item.id),
  ]);
  return {
    ...node("OBJE", undefined, withExtensions(ctx, children, item.extensions)),
    xref: xrefOf(ctx, "media", item.id),
  };
};

// --- Tasks without a record of their own ------------------------------------

const isWritten = (ctx: ExportContext, row: { id: string }): boolean =>
  ctx.written.has(row.id);

/** Tasks that are global or attached to something GEDCOM cannot carry. */
export const taskRecords = (
  ctx: ExportContext,
  nextXref: () => string
): GedcomNode[] => {
  const records: GedcomNode[] = [];
  for (const task of inIdOrder<ResearchTask>(ctx.snapshot.tasks.values())) {
    const isAttached =
      task.targetKind !== null && EXPORTED_TASK_TARGETS.has(task.targetKind);
    if (!(isAttached || isWritten(ctx, task))) {
      markWritten(ctx, task.id);
      records.push({
        ...node("_TODO", undefined, taskChildren(task)),
        xref: nextXref(),
      });
    }
  }
  return records;
};
