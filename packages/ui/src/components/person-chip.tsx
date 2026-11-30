import type { Sex } from "@tilia/core";
import { HoverCardTrigger } from "@ui-sdk/react/hover-card";

import { useLabels } from "../lib/labels";
import { useSnapshot } from "../state/app";
import { formatRoute } from "../state/router";
import { markMorph, Morph } from "./morph";
import { PersonAvatar } from "./person-avatar";
import { personCard } from "./person-card";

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
  /** Unique place of this chip on its page; enables the morph (`Morph`). */
  morphSlot?: string;
  className?: string;
}

/**
 * Person reference: portrait, name and lifespan. A link to the person's
 * page with a preview on hover, or a button when `onSelect` picks instead.
 */
export const PersonChip = ({
  personId,
  detail,
  onSelect,
  morphSlot,
  className = "",
}: PersonChipProps) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const person = snapshot.persons.get(personId);
  if (!person) {
    return null;
  }
  const lifespan = labels.lifespan(personId);
  const shape = `hover:bg-control flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left transition-colors ${className}`;
  const content = (
    <>
      <PersonAvatar
        morph={morphSlot ? { slot: morphSlot } : undefined}
        personId={personId}
        size="sm"
      />
      <span className="flex min-w-0 flex-1">
        <Morph id={personId} kind="person" part="name" slot={morphSlot}>
          <span className="truncate font-medium">
            {labels.person(personId)}
          </span>
        </Morph>
      </span>
      {lifespan || detail ? (
        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
          {[lifespan, detail].filter(Boolean).join(" · ")}
        </span>
      ) : null}
    </>
  );
  if (onSelect) {
    return (
      <button
        className={shape}
        onClick={() => {
          onSelect(personId);
        }}
        type="button"
      >
        {content}
      </button>
    );
  }
  return (
    <HoverCardTrigger
      className={shape}
      controller={personCard}
      href={formatRoute({ id: personId, view: "person" })}
      onClick={() => {
        if (morphSlot) {
          markMorph("person", personId, morphSlot);
        }
      }}
      payload={personId}
    >
      {content}
    </HoverCardTrigger>
  );
};
