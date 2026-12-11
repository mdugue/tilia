import { nameIsShared } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { PersonAvatar } from "../person-avatar";
import { PersonText } from "../person-text";

interface PersonLineProps {
  personId: string;
  className?: string;
  /**
   * The person is part of something else, e.g. a godparent of a baptism
   * (D-101): name and sex dot only, the dates only where the name is not
   * enough to tell who is meant.
   */
  slim?: boolean;
}

/** Non-interactive person reference for use inside forms and summaries. */
export const PersonLine = ({
  personId,
  className = "",
  slim = false,
}: PersonLineProps) => {
  const snapshot = useSnapshot();
  return (
    <span className={`flex min-w-0 items-center gap-2 ${className}`}>
      {slim ? null : <PersonAvatar personId={personId} size="sm" />}
      <PersonText
        lifespan={!slim || nameIsShared(snapshot, personId)}
        personId={personId}
      />
    </span>
  );
};
