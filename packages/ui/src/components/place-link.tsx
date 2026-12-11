import { Fragment } from "react";

import { useLabels } from "../lib/labels";
import { MorphLink } from "./morph";

/** A part of a "when, where" line: plain words, or a place to link. */
export type LinePart =
  | string
  | null
  | undefined
  | { placeId: string | null | undefined; levels?: number };

interface PlaceLinkProps {
  placeId: string;
  /** How many levels of the place's chain the words name. */
  levels?: number;
  /** The words, where the caller already has them. */
  text?: string;
  /** Where on the page the link stands, for the morph (ADR 009). */
  slot: string;
}

/**
 * A place named on another record's page, as a link to the place's own
 * page. Quiet like the words around it; underlined under the pointer.
 */
export const PlaceLink = ({ placeId, levels, text, slot }: PlaceLinkProps) => {
  const labels = useLabels();
  const words = text ?? labels.place(placeId, levels);
  if (words === "") {
    return null;
  }
  return (
    <MorphLink
      className="inline-block text-inherit underline-offset-2 hover:underline"
      id={placeId}
      section="places"
      slot={slot}
    >
      {words}
    </MorphLink>
  );
};

type Shown = string | { placeId: string; text: string };

interface PlaceLineProps {
  parts: readonly LinePart[];
  slot: string;
  /** Shown when none of the parts has words; nothing by default. */
  fallback?: string;
  /** Wraps the line in a span with this class, when it shows. */
  className?: string;
}

/**
 * Words joined by commas, where a place is a link to its page: the line
 * under a life's dates, an event's "when, where".
 */
export const PlaceLine = ({
  parts,
  slot,
  fallback,
  className,
}: PlaceLineProps) => {
  const labels = useLabels();
  const shown: Shown[] = [];
  for (const part of parts) {
    if (typeof part === "string") {
      if (part !== "") {
        shown.push(part);
      }
    } else if (part?.placeId) {
      const text = labels.place(part.placeId, part.levels);
      if (text !== "") {
        shown.push({ placeId: part.placeId, text });
      }
    }
  }
  if (shown.length === 0) {
    return fallback ?? null;
  }
  const line = shown.map((part, index) => (
    <Fragment
      key={typeof part === "string" ? `${index}:${part}` : `place:${index}`}
    >
      {index > 0 ? ", " : null}
      {typeof part === "string" ? (
        part
      ) : (
        <PlaceLink placeId={part.placeId} slot={slot} text={part.text} />
      )}
    </Fragment>
  ));
  return className ? <span className={className}>{line}</span> : line;
};
