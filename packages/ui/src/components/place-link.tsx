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
  /** Where on the page the link stands, for the morph (ADR 009). */
  slot: string;
}

/**
 * A place named on another record's page, as a link to the place's own
 * page. Quiet like the words around it; underlined under the pointer.
 */
export const PlaceLink = ({ placeId, levels, slot }: PlaceLinkProps) => {
  const labels = useLabels();
  const text = labels.place(placeId, levels);
  if (text === "") {
    return null;
  }
  return (
    <MorphLink
      className="inline-block text-inherit underline-offset-2 hover:underline"
      id={placeId}
      section="places"
      slot={slot}
    >
      {text}
    </MorphLink>
  );
};

/**
 * Words joined by commas, where a place is a link to its page: the line
 * under a life's dates, an event's "when, where".
 */
export const PlaceLine = ({
  parts,
  slot,
}: {
  parts: readonly LinePart[];
  slot: string;
}) => {
  const labels = useLabels();
  const shown = parts.filter(
    (part): part is string | { placeId: string; levels?: number } => {
      if (typeof part === "string") {
        return part !== "";
      }
      return (
        Boolean(part?.placeId) &&
        labels.place(part?.placeId, part?.levels) !== ""
      );
    }
  );
  return (
    <>
      {shown.map((part, index) => (
        <Fragment
          key={typeof part === "string" ? `${index}:${part}` : `place:${index}`}
        >
          {index > 0 ? ", " : null}
          {typeof part === "string" ? (
            part
          ) : (
            <PlaceLink
              levels={part.levels}
              placeId={part.placeId}
              slot={slot}
            />
          )}
        </Fragment>
      ))}
    </>
  );
};
