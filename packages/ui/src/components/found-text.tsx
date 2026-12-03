import { useMemo } from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../i18n";
import { excerptOf } from "../lib/highlight";
import { useLabels } from "../lib/labels";
import type { SearchText } from "../lib/search";
import { useSnapshot } from "../state/app";
import { Highlight, useFind } from "./highlight";

interface FoundLineProps {
  text: SearchText;
  words: readonly string[];
  className: string;
}

/** Where the text stands (an event by its type) and the words around the find. */
const FoundLine = ({ text, words, className }: FoundLineProps) => {
  const { t } = useTranslation("registers");
  const labels = useLabels();
  const { events } = useSnapshot();
  const excerpt = useMemo(() => excerptOf(text.text, words), [text, words]);
  const event = text.originId ? events.get(text.originId) : undefined;
  return (
    <span className={`text-muted-foreground text-xs font-normal ${className}`}>
      <span className="text-foreground font-medium">
        {event ? labels.event(event) : t(`search.origin.${text.origin}`)}
      </span>
      {" · "}
      <Highlight text={excerpt} />
    </span>
  );
};

interface FoundTextProps {
  /** The record of the row. */
  id: string;
  /** Replaces the one line that is cut off, where a row has room for more. */
  className?: string;
  /** What stands in the line when the search has nothing to say there. */
  children?: ReactNode;
}

/**
 * Under the name of a register row: what the search found the record by,
 * when the row itself does not show it. Every row has one, so it reads
 * nothing but the find until there is a line to show.
 */
export const FoundText = ({
  id,
  className = "truncate",
  children = null,
}: FoundTextProps): ReactNode => {
  const find = useFind(id);
  return find?.text ? (
    <FoundLine className={className} text={find.text} words={find.words} />
  ) : (
    children
  );
};
