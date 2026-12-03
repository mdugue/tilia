import type { TreeSnapshot } from "@urahn/core";

import { searchKey } from "../../lib/search";
import type { SearchEntry } from "../../lib/search";
import { fact, ORIGIN, remark, remarkReader } from "../../lib/search-texts";

/**
 * What the sources register is searched by: title and short title, what
 * the row and the head of its archive show, the source's other fields, and
 * the findings recorded from it with their wording.
 */
export const buildSourceSearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  const remarksOf = remarkReader(snapshot);
  return [...snapshot.sources.values()].map((source): SearchEntry => {
    const names = [
      ...fact(ORIGIN.name, source.title),
      ...fact(ORIGIN.abbreviation, source.abbreviation),
    ];
    const repository = source.repositoryId
      ? snapshot.repositories.get(source.repositoryId)
      : undefined;
    const citations = snapshot.citationsBySource.get(source.id) ?? [];
    return {
      id: source.id,
      nameKey: searchKey(names.map((name) => name.text).join(" ")),
      names,
      shownKey: searchKey(
        `${source.callNumber ?? ""} ${repository?.name ?? ""}`
      ),
      shownNameKey: searchKey(source.title),
      texts: [
        ...fact(ORIGIN.author, source.author),
        ...fact(ORIGIN.publication, source.publication),
        ...fact(ORIGIN.text, source.text),
        ...remark(ORIGIN.note, source.note),
        ...remarksOf("source", source.id),
        ...citations.flatMap((citation) => [
          ...remark(ORIGIN.citation, citation.page),
          ...remark(ORIGIN.citation, citation.transcription),
          ...remark(ORIGIN.citation, citation.note),
        ]),
      ],
    };
  });
};
