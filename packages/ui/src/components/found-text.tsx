import { useTranslation } from "../i18n";
import { useLabels } from "../lib/labels";
import { ORIGIN } from "../lib/search-texts";
import type { Origin } from "../lib/search-texts";
import { useSnapshot } from "../state/app";
import { FoundLine, useFind } from "./highlight";

const ORIGINS: readonly string[] = Object.values(ORIGIN);

const isOrigin = (origin: string): origin is Origin => ORIGINS.includes(origin);

interface FoundTextProps {
  /** The record of the row. */
  id: string;
  className?: string;
}

/**
 * Under the name of a register row: what the search found the record by,
 * when the row itself does not show it. Names where the text stands (an
 * event by its type) and shows the words around the find.
 */
export const FoundText = ({ id, className }: FoundTextProps) => {
  const { t } = useTranslation("registers");
  const labels = useLabels();
  const { events } = useSnapshot();
  const find = useFind(id);
  if (!find?.text) {
    return null;
  }
  const { origin, originId, text } = find.text;
  const event = originId ? events.get(originId) : undefined;
  const known = isOrigin(origin) && origin !== ORIGIN.event ? origin : "note";
  return (
    <FoundLine
      className={className}
      label={event ? labels.event(event) : t(`search.origin.${known}`)}
      text={text}
      words={find.words}
    />
  );
};
