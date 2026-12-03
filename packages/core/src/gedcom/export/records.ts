import { extensionOf, hasMediaFile, mediaPath } from "../../media/service";
import type { MediaItem, Repository, Source } from "../../snapshot/types";
import { mediumOfMimeType } from "../shared/media.ts";
import { decodeSourceType, encodeSourceType } from "../shared/vocabulary.ts";
import { node, pointerNode } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  hasExtension,
  isModern,
  present,
  withExtensions,
  xrefOf,
} from "./context.ts";
import type { ExportContext, GedcomExportOptions } from "./context.ts";
import { dateNode, mediaNodes, noteNodes } from "./details.ts";
import { stampNodes } from "./stamps.ts";

const VOID_POINTER = "@VOID@";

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
  const { callNumber } = source;
  if (!xref && callNumber) {
    // A shelf mark without an archive: GEDCOM 7 has the void pointer for it.
    return isModern(ctx)
      ? pointerNode("REPO", VOID_POINTER, [node("CALN", callNumber)])
      : node("_CALN", callNumber);
  }
  if (!xref) {
    return undefined;
  }
  return pointerNode("REPO", xref, [piece("CALN", callNumber)]);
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
    ...mediaNodes(ctx, "source", id),
    ...noteNodes(ctx, "source", id),
    ...stampNodes(ctx, source),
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
    ...stampNodes(ctx, repository),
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

/**
 * Path of a media file in the FILE payload and in a GEDZIP archive. A file
 * that never came along keeps the path the import read.
 */
export const mediaFilePath = (
  options: Pick<GedcomExportOptions, "mediaFileName">,
  item: MediaItem
): string => {
  if (!hasMediaFile(item)) {
    return item.originalName ?? "";
  }
  return (
    options.mediaFileName?.(item) ??
    mediaPath({ extension: item.fileExtension, sha256: item.sha256 })
  );
};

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
    hasMediaFile(item) &&
    item.originalName &&
    item.originalName !== baseName(path)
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
