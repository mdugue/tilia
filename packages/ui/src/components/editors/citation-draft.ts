import {
  addCitation,
  addSource,
  citationLinks,
  fromCanonical,
  linkCitation,
  updateCitation,
  uuidv7,
} from "@tilia/core";
import type {
  CitationTarget,
  HistoricalDate,
  TranscriptionStatus,
  TreeSnapshot,
  Tx,
} from "@tilia/core";

/** GEDCOM QUAY as select values; "none" = not assessed. */
export const QUALITY_VALUES = ["none", "0", "1", "2", "3"] as const;
export type QualityValue = (typeof QUALITY_VALUES)[number];

export interface LinkDraft extends CitationTarget {
  key: string;
  /** The stored `citation_links` row; `null` until saved. */
  linkId: string | null;
}

export interface CitationDraft {
  sourceId: string | null;
  /** Title of a source to create with the citation; `null` = pick one. */
  newSourceTitle: string | null;
  page: string;
  date: HistoricalDate | null;
  quality: QualityValue;
  transcription: string;
  transcriptionStatus: TranscriptionStatus;
  note: string;
  url: string;
  links: LinkDraft[];
}

export interface CitationDefaults {
  sourceId?: string;
  targets?: CitationTarget[];
}

export const qualityValueOf = (quality: number | null): QualityValue =>
  QUALITY_VALUES.find((value) => value === String(quality)) ?? "none";

export const qualityOf = (value: QualityValue): number | null =>
  value === "none" ? null : Number(value);

export const draftFromCitationDefaults = (
  defaults: CitationDefaults
): CitationDraft => ({
  date: null,
  links: (defaults.targets ?? []).map((target) => ({
    id: target.id,
    key: uuidv7(),
    kind: target.kind,
    linkId: null,
  })),
  newSourceTitle: null,
  note: "",
  page: "",
  quality: "none",
  sourceId: defaults.sourceId ?? null,
  transcription: "",
  transcriptionStatus: "manual",
  url: "",
});

export const draftFromCitation = (
  snapshot: TreeSnapshot,
  citationId: string
): CitationDraft | null => {
  const citation = snapshot.citations.get(citationId);
  if (!citation) {
    return null;
  }
  return {
    date: citation.dateValue ? fromCanonical(citation.dateValue) : null,
    links: (snapshot.citationLinksByCitation.get(citationId) ?? []).map(
      (link) => ({
        id: link.targetId,
        key: link.id,
        kind: link.targetKind,
        linkId: link.id,
      })
    ),
    newSourceTitle: null,
    note: citation.note ?? "",
    page: citation.page ?? "",
    quality: qualityValueOf(citation.quality),
    sourceId: citation.sourceId,
    transcription: citation.transcription ?? "",
    transcriptionStatus: citation.transcriptionStatus,
    url: citation.url ?? "",
  };
};

export const canSaveCitation = (draft: CitationDraft): boolean =>
  draft.newSourceTitle === null
    ? draft.sourceId !== null
    : draft.newSourceTitle.trim() !== "";

const text = (value: string): string | null => value.trim() || null;

/**
 * Writes the citation, a quick-created source and the link changes into
 * one transaction. Returns the citation id.
 */
export const saveCitation = (
  tx: Tx,
  snapshot: TreeSnapshot,
  draft: CitationDraft,
  citationId?: string
): string => {
  const title = draft.newSourceTitle?.trim();
  const sourceId = title ? addSource(tx, { title }) : draft.sourceId;
  if (!sourceId) {
    throw new Error("A citation needs a source");
  }
  const fields = {
    date: draft.date,
    note: text(draft.note),
    page: text(draft.page),
    quality: qualityOf(draft.quality),
    sourceId,
    transcription: text(draft.transcription),
    transcriptionStatus: draft.transcriptionStatus,
    url: text(draft.url),
  };
  if (!citationId) {
    return addCitation(tx, {
      ...fields,
      targets: draft.links.map((link) => ({ id: link.id, kind: link.kind })),
    });
  }
  updateCitation(tx, citationId, fields);
  const kept = new Set(draft.links.map((link) => link.linkId));
  for (const link of snapshot.citationLinksByCitation.get(citationId) ?? []) {
    if (!kept.has(link.id)) {
      tx.remove(citationLinks, link.id);
    }
  }
  for (const link of draft.links) {
    if (!link.linkId) {
      linkCitation(tx, citationId, { id: link.id, kind: link.kind });
    }
  }
  return citationId;
};
