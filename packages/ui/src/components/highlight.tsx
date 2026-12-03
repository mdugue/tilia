import { createContext, use, useMemo } from "react";
import type { ReactNode } from "react";

import { highlightParts } from "../lib/highlight";
import { searchWords } from "../lib/search";
import type { Find, SearchResult } from "../lib/search";

interface Searched {
  words: readonly string[];
  finds: SearchResult["finds"] | null;
}

const NOTHING: Searched = { finds: null, words: [] };

const SearchContext = createContext<Searched>(NOTHING);

type SearchHighlightProps = { children: ReactNode } & (
  | {
      /** The search text as typed; empty marks nothing. */
      query: string;
    }
  | {
      /** What a register's search found; `null` when nothing is searched. */
      search: SearchResult | null;
    }
);

/**
 * Says what was searched for in the results below it. Every `Highlight`
 * inside marks the words it contains; outside of a search it is plain text.
 */
export const SearchHighlight = ({ children, ...by }: SearchHighlightProps) => {
  const query = "query" in by ? by.query : "";
  const search = "search" in by ? by.search : null;
  const searched = useMemo(
    () =>
      search
        ? { finds: search.finds, words: search.words }
        : { finds: null, words: searchWords(query) },
    [query, search]
  );
  return <SearchContext value={searched}>{children}</SearchContext>;
};

/** How the search found the record; `undefined` outside of a search. */
export const useFind = (id: string): Find | undefined =>
  use(SearchContext).finds?.get(id);

/** `text` with the searched words marked; looks come from `mark` in styles.css. */
export const Highlight = ({ text }: { text: string }) => {
  const { words } = use(SearchContext);
  const parts = useMemo(() => highlightParts(text, words), [text, words]);
  return parts.map((part, position) =>
    part.hit ? (
      // oxlint-disable-next-line react/no-array-index-key -- parts have no identity beyond their position
      <mark key={position}>{part.text}</mark>
    ) : (
      part.text
    )
  );
};
