import {
  addCitation,
  addRepository,
  addSource,
  citationsFor,
  fromCanonical,
} from "@urahn/core";
import type { TreeSnapshot, Tx } from "@urahn/core";

import type { Passage } from "./types";

/** The citation by which the person has this page already, if there is one. */
export const noticeCitationOf = (
  snapshot: TreeSnapshot,
  personId: string,
  { url }: Passage
): string | null =>
  citationsFor(snapshot, "person", personId).find(
    (citation) => citation.url === url
  )?.id ?? null;

/** The archive as a repository: the one the tree has, else a new one. */
const repositoryFor = (
  tx: Tx,
  snapshot: TreeSnapshot,
  name: string
): string => {
  for (const repository of snapshot.repositories.values()) {
    if (repository.name === name) {
      return repository.id;
    }
  }
  return addRepository(tx, { name });
};

/** The paper or fonds as a source: the one the tree has, else a new one. */
const sourceFor = (
  tx: Tx,
  snapshot: TreeSnapshot,
  { archive, kind, title }: Passage
): string => {
  const repositoryId = archive ? repositoryFor(tx, snapshot, archive) : null;
  const type = kind === "newspaper" ? "newspaper" : "other";
  for (const source of snapshot.sources.values()) {
    const isSame =
      source.type === type &&
      source.title === title &&
      (repositoryId === null || source.repositoryId === repositoryId);
    if (isSame) {
      return source.id;
    }
  }
  return addSource(tx, { repositoryId, title, type });
};

/**
 * Cites a notice on the person, with its text as a machine read it or as the
 * archive describes the file: a derivative (ADR 016), so never taken for the
 * page or the file itself. What it says of births, deaths and relatives is entered by hand.
 * `page` is the page in the words of the user's language, or the reference;
 * `note` says that a find is not certain yet, so the tree does not hide it.
 */
export const adoptNotice = (
  tx: Tx,
  snapshot: TreeSnapshot,
  personId: string,
  passage: Passage,
  { note, page }: { note: string | null; page: string | null }
): string =>
  addCitation(tx, {
    date: passage.date ? fromCanonical(passage.date) : null,
    note,
    page,
    sourceId: sourceFor(tx, snapshot, passage),
    sourceKind: "derivative",
    targets: [{ id: personId, kind: "person" }],
    transcription: passage.text,
    // An archivist wrote the description, a machine read the newspaper.
    transcriptionStatus: passage.kind === "newspaper" ? "ai_draft" : "manual",
    url: passage.url,
  });
