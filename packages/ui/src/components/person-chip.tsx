import { HoverCardTrigger } from "@ui-sdk/react/hover-card";

import { useSnapshot } from "../state/app";
import { formatRoute } from "../state/router";
import { markMorph } from "./morph";
import { PersonAvatar } from "./person-avatar";
import { personCard } from "./person-card";
import { openPersonMenu } from "./person-menu";
import { PersonText } from "./person-text";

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
 * Person reference: portrait, name, sex dot and lifespan. A link to the person's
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
  const person = snapshot.persons.get(personId);
  if (!person) {
    return null;
  }
  const shape = `hover:bg-control flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left transition-colors ${className}`;
  const content = (
    <>
      <PersonAvatar
        morph={morphSlot ? { slot: morphSlot } : undefined}
        personId={personId}
        size="sm"
      />
      <PersonText detail={detail} personId={personId} />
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
          markMorph(personId, morphSlot);
        }
      }}
      onContextMenu={(event) => {
        openPersonMenu(personId, event);
      }}
      payload={personId}
    >
      {content}
    </HoverCardTrigger>
  );
};
