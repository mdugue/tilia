import { fromCanonical } from "../dates";
import { citationsFor } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { addCitation, addSource } from "../store/commands";
import type { Tx } from "../store/tx";
import type { NewspaperPassage } from "./types";

/** The citation by which the person has this page already, if there is one. */
export const noticeCitationOf = (
  snapshot: TreeSnapshot,
  personId: string,
  { url }: NewspaperPassage
): string | null =>
  citationsFor(snapshot, "person", personId).find(
    (citation) => citation.url === url
  )?.id ?? null;

/** The paper as a source: the one the tree has, else a new one. */
const sourceFor = (tx: Tx, snapshot: TreeSnapshot, paper: string): string => {
  for (const source of snapshot.sources.values()) {
    if (source.type === "newspaper" && source.title === paper) {
      return source.id;
    }
  }
  return addSource(tx, { title: paper, type: "newspaper" });
};

/**
 * Cites a notice on the person, with its text as the portal's machine read
 * it: a derivative of the page (ADR 016), so never taken for the page
 * itself. What it says of births, deaths and relatives is entered by hand.
 * `page` is the page in the words of the user's language.
 */
export const adoptNotice = (
  tx: Tx,
  snapshot: TreeSnapshot,
  personId: string,
  passage: NewspaperPassage,
  page: string | null
): string =>
  addCitation(tx, {
    date: passage.date ? fromCanonical(passage.date) : null,
    page,
    sourceId: sourceFor(tx, snapshot, passage.paper),
    sourceKind: "derivative",
    targets: [{ id: personId, kind: "person" }],
    transcription: passage.text,
    transcriptionStatus: "ai_draft",
    url: passage.url,
  });
