import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import type { CropRect } from "../ports";
import {
  baseColumns,
  dateColumns,
  extensionsColumn,
  TARGET_KINDS,
  TRANSCRIPTION_STATUSES,
} from "./columns";

export const repositories = sqliteTable("repositories", {
  ...baseColumns(),
  name: text("name").notNull(),
  address: text("address"),
  url: text("url"),
  email: text("email"),
  phone: text("phone"),
  note: text("note"),
  uid: text("uid"),
  gedcomXref: text("gedcom_xref"),
  extensions: extensionsColumn(),
});

export const SOURCE_TYPES = [
  "church_book",
  "civil_register",
  "census",
  "book",
  "family_book",
  "online_tree",
  "newspaper",
  "letter",
  "photo",
  "gravestone",
  "oral",
  "website",
  "other",
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const sources = sqliteTable(
  "sources",
  {
    ...baseColumns(),
    repositoryId: text("repository_id").references(() => repositories.id),
    title: text("title").notNull(),
    abbreviation: text("abbreviation"),
    author: text("author"),
    publication: text("publication"),
    /** Shelf mark at the repository. */
    callNumber: text("call_number"),
    type: text("type", { enum: SOURCE_TYPES }).notNull().default("other"),
    text: text("text"),
    note: text("note"),
    uid: text("uid"),
    gedcomXref: text("gedcom_xref"),
    extensions: extensionsColumn(),
  },
  (table) => [index("sources_repository_idx").on(table.repositoryId)]
);

/**
 * What a researcher holds of a source (Evidence Explained): the original
 * record, a derivative of it (transcript, index, abstract), or an authored
 * work that draws conclusions from others.
 */
export const CITATION_SOURCE_KINDS = [
  "original",
  "derivative",
  "authored",
] as const;
export type CitationSourceKind = (typeof CITATION_SOURCE_KINDS)[number];

/**
 * Who knew what a citation says about one statement: someone who was there
 * (primary), someone who heard of it (secondary), or nobody can tell.
 */
export const INFORMANT_KINDS = ["primary", "secondary", "unknown"] as const;
export type InformantKind = (typeof INFORMANT_KINDS)[number];

/** One concrete finding inside a source ("S. 42, Nr. 17"). */
export const citations = sqliteTable(
  "citations",
  {
    ...baseColumns(),
    sourceId: text("source_id")
      .notNull()
      .references(() => sources.id),
    page: text("page"),
    /** Date the entry was recorded in the source. */
    ...dateColumns(),
    transcription: text("transcription"),
    transcriptionStatus: text("transcription_status", {
      enum: TRANSCRIPTION_STATUSES,
    })
      .notNull()
      .default("manual"),
    /**
     * GEDCOM QUAY as a file brought it: 0 unreliable .. 3 direct primary
     * evidence. Once `sourceKind` or an informant is set, QUAY is worked
     * out from them instead (`quayOf`).
     */
    quality: integer("quality"),
    sourceKind: text("source_kind", { enum: CITATION_SOURCE_KINDS }),
    url: text("url"),
    note: text("note"),
    extensions: extensionsColumn(),
  },
  (table) => [index("citations_source_idx").on(table.sourceId)]
);

export const citationLinks = sqliteTable(
  "citation_links",
  {
    ...baseColumns(),
    citationId: text("citation_id")
      .notNull()
      .references(() => citations.id),
    targetKind: text("target_kind", { enum: TARGET_KINDS }).notNull(),
    targetId: text("target_id").notNull(),
    /** Who knew what the citation says about this one record. */
    informant: text("informant", { enum: INFORMANT_KINDS }),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("citation_links_citation_idx").on(table.citationId),
    index("citation_links_target_idx").on(table.targetKind, table.targetId),
  ]
);

export const researchNotes = sqliteTable(
  "research_notes",
  {
    ...baseColumns(),
    targetKind: text("target_kind", { enum: TARGET_KINDS }).notNull(),
    targetId: text("target_id").notNull(),
    body: text("body").notNull(),
    gedcomXref: text("gedcom_xref"),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("research_notes_target_idx").on(table.targetKind, table.targetId),
  ]
);

export const mediaItems = sqliteTable(
  "media_items",
  {
    ...baseColumns(),
    /** Content address; the file lives at media/<2 hex>/<sha256>.<ext>. */
    sha256: text("sha256").notNull(),
    fileExtension: text("file_extension").notNull(),
    mimeType: text("mime_type").notNull(),
    originalName: text("original_name"),
    byteSize: integer("byte_size").notNull(),
    width: integer("width"),
    height: integer("height"),
    title: text("title"),
    description: text("description"),
    ...dateColumns(),
    /** Small embedded preview (`data:image/webp;base64,...`). */
    thumbnailDataUrl: text("thumbnail_data_url"),
    transcription: text("transcription"),
    transcriptionStatus: text("transcription_status", {
      enum: TRANSCRIPTION_STATUSES,
    })
      .notNull()
      .default("manual"),
    /** Derivative hook: an enhanced copy points at its original. */
    derivedFromId: text("derived_from_id"),
    derivativeKind: text("derivative_kind"),
    uid: text("uid"),
    gedcomXref: text("gedcom_xref"),
    extensions: extensionsColumn(),
  },
  (table) => [index("media_items_sha_idx").on(table.sha256)]
);

export const mediaLinks = sqliteTable(
  "media_links",
  {
    ...baseColumns(),
    mediaId: text("media_id")
      .notNull()
      .references(() => mediaItems.id),
    targetKind: text("target_kind", { enum: TARGET_KINDS }).notNull(),
    targetId: text("target_id").notNull(),
    /** Region of the image that shows the target (face tag, register entry). */
    cropRect: text("crop_rect", { mode: "json" }).$type<CropRect>(),
    caption: text("caption"),
    sortOrder: integer("sort_order").notNull().default(0),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("media_links_media_idx").on(table.mediaId),
    index("media_links_target_idx").on(table.targetKind, table.targetId),
  ]
);
