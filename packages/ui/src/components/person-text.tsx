import type { NameStyle, Sex } from "@tilia/core";
import type { ReactNode } from "react";

import { useLabels } from "../lib/labels";
import { useSnapshot } from "../state/app";

const SEX_CLASS: Record<Sex, string> = {
  F: "bg-sex-f",
  M: "bg-sex-m",
  U: "bg-sex-u",
  X: "bg-sex-x",
};

/**
 * The one sign for a person's sex: a small dot that follows the name.
 * Decorative; where the sex matters it is also written out.
 */
export const SexDot = ({
  sex,
  className = "",
}: {
  sex: Sex;
  className?: string;
}) => (
  <span
    aria-hidden="true"
    className={`inline-block size-1.5 shrink-0 rounded-full ${SEX_CLASS[sex]} ${className}`}
  />
);

/** The dot of a person known only by id; nothing when the person is gone. */
export const PersonSexDot = ({ personId }: { personId: string }) => {
  const person = useSnapshot().persons.get(personId);
  return person ? <SexDot sex={person.sex} /> : null;
};

export const LIFESPAN_CLASS =
  "text-muted-foreground shrink-0 text-xs tabular-nums";

interface PersonTextProps {
  personId: string;
  /** "Lindner, Johann" only where a list is sorted by name. */
  nameStyle?: NameStyle;
  /** Replaces the plain name, e.g. with search matches emphasised. */
  name?: ReactNode;
  /** Extra text after the lifespan, e.g. a role. */
  detail?: string;
  /** Off where the dates have their own columns. */
  lifespan?: boolean;
  className?: string;
}

/**
 * How a person reads on one line, everywhere: name, sex dot, lifespan.
 * The portrait in front of it is `PersonAvatar`.
 */
export const PersonText = ({
  personId,
  nameStyle,
  name,
  detail,
  lifespan = true,
  className = "",
}: PersonTextProps) => {
  const labels = useLabels();
  const facts = [lifespan ? labels.lifespan(personId) : "", detail]
    .filter(Boolean)
    .join(" · ");
  return (
    <span className={`flex min-w-0 items-center gap-1.5 ${className}`}>
      <span className="min-w-0 truncate font-medium">
        {name ?? labels.person(personId, nameStyle)}
      </span>
      <PersonSexDot personId={personId} />
      {facts ? <span className={LIFESPAN_CLASS}>{facts}</span> : null}
    </span>
  );
};
