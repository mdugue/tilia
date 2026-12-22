import { displayName, formatDate, fromCanonical } from "@urahn/core";
import type {
  Citation,
  CitationSourceKind,
  Locale,
  TreeSnapshot,
} from "@urahn/core";

import { searchKey, searchWords } from "../../lib/search";
import { personsOfCitation } from "./grouping";

/** What the citations of a source can be sorted by. */
export const CITATION_ORDERS = ["page", "date", "person"] as const;
export type CitationOrder = (typeof CITATION_ORDERS)[number];

/** What was read, where every citation of a source says the same. */
export const sharedKindOf = (
  citations: readonly Citation[]
): CitationSourceKind | null => {
  const [first, ...rest] = citations;
  const kind = first?.sourceKind ?? null;
  return rest.length > 0 && rest.every((other) => other.sourceKind === kind)
    ? kind
    : null;
};

interface FindOptions {
  query: string;
  order: CitationOrder;
  locale: Locale;
}

const byDate = (a: Citation, b: Citation): number =>
  (a.dateSortMin ?? Number.MAX_SAFE_INTEGER) -
  (b.dateSortMin ?? Number.MAX_SAFE_INTEGER);

/**
 * The citations of a source (given in page order) whose page, date,
 * wording, note or persons hold every word of the search, in the order
 * asked for. What has no date or speaks of nobody goes last.
 */
export const findCitations = (
  snapshot: TreeSnapshot,
  citations: readonly Citation[],
  { query, order, locale }: FindOptions
): Citation[] => {
  const words = searchWords(query);
  const matches = (citation: Citation): boolean => {
    const key = searchKey(
      [
        citation.page,
        citation.dateValue
          ? formatDate(fromCanonical(citation.dateValue), locale)
          : null,
        citation.transcription,
        citation.note,
        citation.url,
        ...personsOfCitation(snapshot, citation).map((personId) =>
          displayName(snapshot, personId)
        ),
      ]
        .filter(Boolean)
        .join(" ")
    );
    return words.every((word) => key.includes(word));
  };
  const found = words.length > 0 ? citations.filter(matches) : [...citations];
  if (order === "date") {
    return found.toSorted(byDate);
  }
  if (order === "person") {
    const collator = new Intl.Collator(locale, { sensitivity: "base" });
    const names = new Map(
      found.map((citation) => {
        const [first] = personsOfCitation(snapshot, citation);
        return [
          citation.id,
          first ? displayName(snapshot, first, "surname-first") : "",
        ];
      })
    );
    const nameOf = (citation: Citation) => names.get(citation.id) ?? "";
    return found.toSorted((a, b) => {
      const left = nameOf(a);
      const right = nameOf(b);
      return left && right
        ? collator.compare(left, right)
        : Number(left === "") - Number(right === "");
    });
  }
  return found;
};
