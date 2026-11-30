import type { Sex } from "@tilia/core";

import { useLabels } from "../lib/labels";
import { useSnapshot } from "../state/app";
import { navigate } from "../state/router";
import { PersonAvatar } from "./person-avatar";

const SEX_CLASS: Record<Sex, string> = {
  F: "bg-sex-f",
  M: "bg-sex-m",
  U: "bg-sex-u",
  X: "bg-sex-x",
};

export const SexDot = ({ sex }: { sex: Sex }) => (
  <span
    aria-hidden="true"
    className={`inline-block size-2 shrink-0 rounded-full ${SEX_CLASS[sex]}`}
  />
);

interface PersonChipProps {
  personId: string;
  /** Extra text after the lifespan, e.g. a role. */
  detail?: string;
  /** Defaults to opening the person's page. */
  onSelect?: (personId: string) => void;
  className?: string;
}

/** Clickable person reference: sex marker, name and lifespan. */
export const PersonChip = ({
  personId,
  detail,
  onSelect,
  className = "",
}: PersonChipProps) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const person = snapshot.persons.get(personId);
  if (!person) {
    return null;
  }
  const lifespan = labels.lifespan(personId);
  return (
    <button
      type="button"
      className={`hover:bg-muted flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left ${className}`}
      onClick={() => {
        if (onSelect) {
          onSelect(personId);
        } else {
          navigate({ id: personId, view: "person" });
        }
      }}
    >
      <PersonAvatar personId={personId} size="sm" />
      <span className="min-w-0 flex-1 truncate font-medium">
        {labels.person(personId)}
      </span>
      {lifespan || detail ? (
        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
          {[lifespan, detail].filter(Boolean).join(" · ")}
        </span>
      ) : null}
    </button>
  );
};
