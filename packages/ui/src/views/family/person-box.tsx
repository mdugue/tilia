import type { Sex } from "@urahn/core";
import { useMemo, useState } from "react";
import type { CSSProperties } from "react";

import type { CanvasView } from "../../components/canvas/canvas";
import { Morph } from "../../components/morph";
import type { MorphAt } from "../../components/morph";
import { PersonAvatar } from "../../components/person-avatar";
import { DatesLine } from "../../components/person-text";
import { useLabels } from "../../lib/labels";
import { boxDetailAt, PERSON_BOX } from "./person-size";
import type { BoxDetail } from "./person-size";
import type { Tint } from "./tints";

/*
 * A person as every tree draws them (D-178): one box, whoever it stands
 * among and however the picture is laid out. How much of them it shows is a
 * matter of its width on screen alone. Its look is
 * `.urahn-card`, its size and the steps are in `person-size.ts`.
 */

/** What the boxes of a canvas show at its zoom, and what tells of the zoom. */
export const useBoxDetail = () => {
  const [detail, setDetail] = useState<BoxDetail>("whole");
  return useMemo(
    () => ({
      detail,
      onView: ({ zoom }: CanvasView): void => {
        setDetail(boxDetailAt(zoom * PERSON_BOX.width));
      },
    }),
    [detail]
  );
};

export const tintStyle = (tint: Tint): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ "--tint": tint }) as CSSProperties;

/** What stands in the box; the box itself is the link around it. */
export const PersonBox = ({
  personId,
  name,
  sex,
  facts,
  detail = "whole",
  at,
}: {
  personId: string;
  name: string;
  sex: Sex | undefined;
  /** Their dates, or what they are to somebody. */
  facts: string;
  detail?: BoxDetail;
  /** Where the profile opens from. */
  at?: MorphAt;
}) => {
  const labels = useLabels();
  if (detail === "field") {
    return null;
  }
  return (
    <>
      <PersonAvatar
        morph={at ? { slot: at.slot } : undefined}
        personId={personId}
        size="md"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <Morph at={at} part="title">
          <span className="urahn-card-name">
            {detail === "called" ? labels.called(personId) : name}
          </span>
        </Morph>
        {detail === "called" ? null : <DatesLine sex={sex} text={facts} />}
      </span>
    </>
  );
};
