import type { NameStyle, Sex } from "@urahn/core";
import type { ReactNode } from "react";

import { useLabels } from "../lib/labels";
import { useSnapshot } from "../state/app";
import { Morph } from "./morph";
import type { MorphAt } from "./morph";

/** The colour of each sex, as a text colour so HTML and SVG share it. */
export const SEX_TONE: Record<Sex, string> = {
  F: "text-sex-f",
  M: "text-sex-m",
  U: "text-sex-u",
  X: "text-sex-x",
};

/**
 * The one sign for a person's sex: a small dot that follows the name.
 * Decorative; where the sex matters it is also written out.
 */
export const SexDot = ({ sex }: { sex: Sex }) => (
  <span
    aria-hidden="true"
    className={`inline-block size-1.5 shrink-0 rounded-full bg-current ${SEX_TONE[sex]}`}
  />
);

interface DatesLineProps {
  /** Left out when the person is gone: no dot then. */
  sex?: Sex;
  /** Lifespan, possibly followed by a role. */
  text: string;
  className?: string;
}

/**
 * Sex dot and dates, for a caller that already holds both. It keeps the
 * height of a line of dates when there are none.
 */
export const DatesLine = ({ sex, text, className = "" }: DatesLineProps) => (
  <span className={`flex min-h-4 min-w-0 items-center gap-1.5 ${className}`}>
    {sex ? <SexDot sex={sex} /> : null}
    {text ? (
      <span className="text-muted-foreground truncate text-xs tabular-nums">
        {text}
      </span>
    ) : null}
  </span>
);

/** Sex dot and lifespan of a person: the second line under a name. */
export const PersonDates = ({
  personId,
  className,
}: {
  personId: string;
  className?: string;
}) => {
  const sex = useSnapshot().persons.get(personId)?.sex;
  return (
    <DatesLine
      className={className}
      sex={sex}
      text={useLabels().lifespan(personId)}
    />
  );
};

interface PersonTextViewProps {
  name: ReactNode;
  sex?: Sex;
  /** Lifespan, possibly followed by a role; empty where dates have columns. */
  facts?: string;
  /** Makes the name travel to and from the person's page (`Morph`). */
  morph?: MorphAt;
  className?: string;
}

/** `PersonText` for a caller that already holds name and sex, e.g. a table row. */
export const PersonTextView = ({
  name,
  sex,
  facts = "",
  morph,
  className = "",
}: PersonTextViewProps) => (
  <span className={`flex min-w-0 items-center gap-1.5 ${className}`}>
    <Morph at={morph} part="title">
      <span className="min-w-0 truncate font-medium" data-name="">
        {name}
      </span>
    </Morph>
    <DatesLine className="shrink-0" sex={sex} text={facts} />
  </span>
);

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
  /** The place this stands in, so the name travels to the person's page. */
  morphSlot?: string;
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
  morphSlot,
  className = "",
}: PersonTextProps) => {
  const labels = useLabels();
  const sex = useSnapshot().persons.get(personId)?.sex;
  const facts = [lifespan ? labels.lifespan(personId) : "", detail]
    .filter(Boolean)
    .join(" · ");
  return (
    <PersonTextView
      className={className}
      facts={facts}
      morph={
        morphSlot
          ? { id: personId, section: "persons", slot: morphSlot }
          : undefined
      }
      name={name ?? labels.person(personId, nameStyle)}
      sex={sex}
    />
  );
};
