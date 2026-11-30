import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { SexDot } from "../person-chip";

interface PersonLineProps {
  personId: string;
  className?: string;
}

/** Non-interactive person reference for use inside forms and summaries. */
export const PersonLine = ({ personId, className = "" }: PersonLineProps) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const person = snapshot.persons.get(personId);
  const lifespan = labels.lifespan(personId);
  return (
    <span className={`flex min-w-0 items-center gap-2 ${className}`}>
      <SexDot sex={person?.sex ?? "U"} />
      <span className="min-w-0 truncate font-medium">
        {labels.person(personId)}
      </span>
      {lifespan ? (
        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
          {lifespan}
        </span>
      ) : null}
    </span>
  );
};
