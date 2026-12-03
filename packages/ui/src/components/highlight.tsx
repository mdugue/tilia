import { createContext, use, useMemo } from "react";
import type { ReactNode } from "react";

import { excerptOf, highlightParts } from "../lib/highlight";
import { searchWords } from "../lib/search";
import type { Find, SearchResult } from "../lib/search";

interface Searched {
  words: readonly string[];
  finds: SearchResult["finds"] | null;
}

const NOTHING: Searched = { finds: null, words: [] };

const SearchContext = createContext<Searched>(NOTHING);

interface SearchHighlightProps {
  /** The search text as typed; empty marks nothing. */
  query: string;
  /** What `searchEntries` found, where the register searches beyond its rows. */
  finds?: SearchResult["finds"] | null;
  children: ReactNode;
}

/**
 * Says what was searched for in the results below it. Every `Highlight`
 * inside marks the words it contains; outside of a search it is plain text.
 */
export const SearchHighlight = ({
  query,
  finds = null,
  children,
}: SearchHighlightProps) => {
  const searched = useMemo(
    () => ({ finds, words: searchWords(query) }),
    [query, finds]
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

interface FoundLineProps {
  /** Where the text stands: "Notiz", "Beruf". */
  label: string;
  /** The whole text; the line shows the stretch around the find. */
  text: string;
  /** The words the text was found by, when not every searched word. */
  words?: readonly string[];
  /** Replaces the one line that is cut off, where a row has room for more. */
  className?: string;
}

/**
 * The second line of a result that was found by something its row does not
 * show: where, and the words around the find.
 */
export const FoundLine = ({
  label,
  text,
  words,
  className = "truncate",
}: FoundLineProps) => {
  const searched = use(SearchContext).words;
  const around = words ?? searched;
  const excerpt = useMemo(() => excerptOf(text, around), [text, around]);
  return (
    <span className={`text-muted-foreground text-xs font-normal ${className}`}>
      <span className="text-foreground font-medium">{label}</span>
      {" · "}
      <Highlight text={excerpt} />
    </span>
  );
};
