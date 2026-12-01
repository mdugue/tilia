import { PersonAvatar } from "../person-avatar";
import { PersonText } from "../person-text";

interface PersonLineProps {
  personId: string;
  className?: string;
}

/** Non-interactive person reference for use inside forms and summaries. */
export const PersonLine = ({ personId, className = "" }: PersonLineProps) => (
  <span className={`flex min-w-0 items-center gap-2 ${className}`}>
    <PersonAvatar personId={personId} size="sm" />
    <PersonText personId={personId} />
  </span>
);
