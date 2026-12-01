import { createContext, use, useMemo } from "react";
import type { ReactNode } from "react";

import { excerptOf, highlightParts, searchWords } from "../lib/highlight";

const NO_WORDS: readonly string[] = [];

const SearchWords = createContext<readonly string[]>(NO_WORDS);

interface SearchHighlightProps {
  /** The search text as typed; empty marks nothing. */
  query: string;
  children: ReactNode;
}

/**
 * Says what was searched for in the results below it. Every `Highlight`
 * inside marks the words it contains; outside of a search it is plain text.
 */
export const SearchHighlight = ({ query, children }: SearchHighlightProps) => {
  const words = useMemo(() => searchWords(query), [query]);
  return <SearchWords value={words}>{children}</SearchWords>;
};

/** `text` with the searched words marked; looks come from `mark` in styles.css. */
export const Highlight = ({ text }: { text: string }) => {
  const words = use(SearchWords);
  if (words.length === 0) {
    return text;
  }
  return highlightParts(text, words).map((part, position) =>
    part.hit ? (
      // oxlint-disable-next-line react/no-array-index-key -- parts have no identity beyond their position
      <mark key={position}>{part.text}</mark>
    ) : (
      part.text
    )
  );
};

/** A long text cut to the stretch around what was found, with it marked. */
export const Excerpt = ({ text }: { text: string }) => {
  const words = use(SearchWords);
  return <Highlight text={excerptOf(text, words)} />;
};
