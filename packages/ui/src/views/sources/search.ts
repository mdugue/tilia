import { displayName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { fact, remark, searchEntry } from "../../lib/search";
import type { SearchEntry, SearchText } from "../../lib/search";
import { citationRemarks, remarkReader } from "../../lib/search-texts";
import { archiveOf, sourceEntries } from "./grouping";

/**
 * What the sources register is searched by: title and short title, what
 * the row and the head of its archive show, the source's other fields, and
 * the findings recorded from it with their wording and whom they speak of.
 */
export const buildSourceSearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  const remarksOf = remarkReader(snapshot);
  // A person stands in many sources; the key of a name is built once.
  const persons = new Map<string, SearchText[]>();
  const personOf = (personId: string): SearchText[] => {
    const texts =
      persons.get(personId) ??
      remark("linked", displayName(snapshot, personId));
    persons.set(personId, texts);
    return texts;
  };
  return sourceEntries(snapshot).map(({ source, personIds }) => {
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
        ...personIds.flatMap(personOf),
      ],
    });
  });
};
