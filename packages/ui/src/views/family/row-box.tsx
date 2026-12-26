import type { Sex } from "@urahn/core";
import type { ReactNode } from "react";

import { FoundText } from "../../components/found-text";
import type { MorphAt } from "../../components/morph";
import { DatesLine } from "../../components/person-text";
import { useLabels } from "../../lib/labels";
import { CARRIES } from "../tree/carry";
import { useTreeRootId } from "../tree/root";
import { PersonBox, tintStyle } from "./person-box";
import { useTints } from "./tints";

/**
 * A person in a row of the list: the box of every tree, as wide as its
 * column, in the same colour and with the same mark for whoever is chosen.
 * From one view to the next it is the box itself that moves.
 */
export const RowBox = ({
  at,
  name,
  personId,
  sex,
}: {
  /** Where the profile opens from. */
  at?: MorphAt;
  /** The surname first, as the list is sorted. */
  name: ReactNode;
  personId: string;
  sex: Sex | undefined;
}) => {
  const labels = useLabels();
  const tint = useTints()(personId);
  const isRoot = useTreeRootId() === personId;
  const mark = { [CARRIES]: personId };
  return (
    <span
      {...mark}
      className="urahn-card"
      data-chosen={isRoot ? "" : undefined}
      data-row=""
      style={tintStyle(tint)}
    >
      <PersonBox
        at={at}
        facts=""
        found={
          <FoundText id={personId}>
            <DatesLine sex={sex} text={labels.lifespan(personId)} />
          </FoundText>
        }
        name={name}
        personId={personId}
        sex={sex}
      />
    </span>
  );
};
