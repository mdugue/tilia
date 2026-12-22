import { displayName } from "@urahn/core";
import type { Citation, Locale, TreeSnapshot } from "@urahn/core";

import { sortRows } from "../../components/data-table/sort";
import type { SortableColumn } from "../../components/data-table/sort";
import { formatDateValue } from "../../lib/labels";
import {
  fact,
  foundRows,
  remark,
  searchEntries,
  searchEntry,
} from "../../lib/search";
import type { SearchEntry } from "../../lib/search";
import { citationRemarks, personNames } from "../../lib/search-texts";
import { personsOfCitation } from "./grouping";

/** What the citations of a source can be sorted by. */
export const CITATION_ORDERS = ["page", "date", "person"] as const;
export type CitationOrder = (typeof CITATION_ORDERS)[number];

/**
 * What the citations of a source are searched by: page, date, wording, note
 * and address, and every name of the persons they speak of.
 */
export const citationIndex = (
  snapshot: TreeSnapshot,
  citations: readonly Citation[],
  locale: Locale
): SearchEntry[] =>
  citations.map((citation) =>
    searchEntry({
      id: citation.id,
      names: fact("name", citation.page),
      shownName: citation.page ?? "",
      texts: [
        ...fact("text", formatDateValue(citation.dateValue, locale)),
        ...personsOfCitation(snapshot, citation).flatMap((personId) =>
          personNames(snapshot, personId)
        ),
        ...citationRemarks(citation),
        ...remark("citation", citation.url),
      ],
    })
  );

/** The citations that hold every word of the search, in the order given. */
export const findCitations = (
  citations: readonly Citation[],
  index: readonly SearchEntry[],
  query: string
): readonly Citation[] => foundRows(citations, searchEntries(index, query));

/**
 * Citations given in page order, in the order asked for. What has no date
 * or speaks of nobody goes last.
 */
export const sortCitations = (
  snapshot: TreeSnapshot,
  citations: readonly Citation[],
  order: CitationOrder,
  locale: Locale
): readonly Citation[] => {
  const columns: SortableColumn<Citation>[] = [
    { id: "date", sortValue: (citation) => citation.dateSortMin },
    {
      id: "person",
      sortValue: (citation) => {
        const [first] = personsOfCitation(snapshot, citation);
        return first ? displayName(snapshot, first, "surname-first") : null;
      },
    },
  ];
  return sortRows(
    citations,
    columns,
    { columnId: order, direction: "asc" },
    locale
  );
};
