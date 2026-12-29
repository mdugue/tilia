import type { CSSProperties, ReactNode } from "react";

import { FoundText } from "../../components/found-text";
import { Highlight } from "../../components/highlight";
import { registerMorph, REGISTER_SLOT } from "../../components/morph";
import { NameMark, PersonAvatar } from "../../components/person-avatar";
import { PersonTextView } from "../../components/person-text";
import type { PersonRow } from "../persons/rows";
import { CARRIES } from "../tree/carry";
import { useTreeRootId } from "../tree/root";
import { tintStyle } from "./person-box";
import { useTints } from "./tints";

/*
 * A person in the list. A row is read, so nothing is framed; what it takes
 * from the pictures is the face with its rim in the person's colour, the mark
 * of whoever is chosen, and the way it moves (ADR 022).
 */

/** What a style and a mark need to know of a person in a row. */
const useMark = (
  personId: string
): { "data-chosen": "" | undefined; style: CSSProperties } => {
  const tintOf = useTints();
  const isRoot = useTreeRootId() === personId;
  return {
    "data-chosen": isRoot ? "" : undefined,
    style: tintStyle(tintOf(personId)),
  };
};

/** The name with the face before it: the box of the trees without the box. */
export const PersonLine = ({ row }: { row: PersonRow }) => {
  const carries = { [CARRIES]: row.id };
  return (
    <span {...carries} {...useMark(row.id)} className="urahn-line">
      <PersonAvatar
        className="urahn-rim"
        morph={{ slot: REGISTER_SLOT }}
        personId={row.id}
      />
      <span className="flex min-w-0 flex-col">
        <PersonTextView
          morph={registerMorph("persons", row.id)}
          name={<Highlight text={row.name} />}
          sex={row.sex}
        />
        <FoundText id={row.id} />
      </span>
    </span>
  );
};

/** One of a couple: only the face, since the names stand together. */
const PartnerFace = ({ personId }: { personId: string }) => {
  const carries = { [CARRIES]: personId };
  return (
    <span {...carries} {...useMark(personId)} className="urahn-partner">
      <PersonAvatar className="urahn-rim" personId={personId} />
    </span>
  );
};

/** Two partners and the line that joins a couple in the trees. */
export const CoupleFaces = ({
  partnerIds,
}: {
  /** `null` where a partner is not known. */
  partnerIds: readonly (string | null)[];
}): ReactNode => (
  <span className="urahn-couple">
    {partnerIds.map((personId, slot) =>
      personId ? (
        <PartnerFace key={personId} personId={personId} />
      ) : (
        // oxlint-disable-next-line react/no-array-index-key -- the two partner slots are positional
        <NameMark key={slot} />
      )
    )}
  </span>
);
