import { displayName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { fact, remark, searchEntry } from "../../lib/search";
import type { SearchEntry } from "../../lib/search";
import { citationRemarks, remarkReader } from "../../lib/search-texts";
import { archiveOf, reachOf } from "./grouping";

/**
 * What the sources register is searched by: title and short title, what
 * the row and the head of its archive show, the source's other fields, and
 * the findings recorded from it with their wording and whom they speak of.
 */
export const buildSourceSearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  const remarksOf = remarkReader(snapshot);
  return [...snapshot.sources.values()].map((source) => {
    const repository = archiveOf(snapshot, source);
    const citations = snapshot.citationsBySource.get(source.id) ?? [];
    return searchEntry({
      id: source.id,
      names: [
        ...fact("name", source.title),
        ...fact("abbreviation", source.abbreviation),
      ],
      shown: `${source.callNumber ?? ""} ${repository?.name ?? ""}`,
      shownName: source.title,
      texts: [
        ...fact("author", source.author),
        ...fact("publication", source.publication),
        ...fact("text", source.text),
        ...remark("note", source.note),
        ...remarksOf("source", source.id),
        ...citations.flatMap((citation) => [
          ...remark("citation", citation.page),
          ...citationRemarks(citation),
        ]),
        ...reachOf(snapshot, citations).personIds.flatMap((personId) =>
          remark("linked", displayName(snapshot, personId))
        ),
      ],
    });
  });
};
