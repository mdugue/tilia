import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import type { NameStyle } from "@urahn/core";

import { useSnapshot } from "../state/app";
import { formatRoute } from "../state/router";
import { markFollowed, Morph } from "./morph";
import { PersonAvatar } from "./person-avatar";
import { endPreview, notePreview, personCard } from "./person-card";
import { openPersonMenu } from "./person-menu";
import { PersonText } from "./person-text";

interface PersonChipProps {
  personId: string;
  /** Extra text after the lifespan, e.g. a role. */
  detail?: string;
  /** Defaults to opening the person's page. */
  onSelect?: (personId: string) => void;
  /** Where the link leads instead of the person's page, e.g. their tree. */
  href?: string;
  /** Unique place of this chip on its page; enables the morph (`Morph`). */
  morphSlot?: string;
  /** Inside a sentence: a small portrait and the name, without the dates. */
  inline?: boolean;
  /** Off where the name alone is enough, e.g. a list to go on with. */
  lifespan?: boolean;
  /** "short" where the full name has no room, e.g. half a column. */
  nameStyle?: NameStyle;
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
  href,
  morphSlot,
  inline = false,
  lifespan = !inline,
  nameStyle,
  className = "",
}: PersonChipProps) => {
  const snapshot = useSnapshot();
  const person = snapshot.persons.get(personId);
  if (!person) {
    return null;
  }
  const room = inline ? "gap-1.5 px-1.5 py-0.5" : "gap-2 px-2 py-1";
  const shape = `hover:bg-control flex min-w-0 items-center rounded-md text-left transition-[background-color,scale] active:scale-[0.98] ${room} ${className}`;
  const content = (
    <>
      <PersonAvatar
        morph={morphSlot ? { slot: morphSlot } : undefined}
        personId={personId}
        size={inline ? "xs" : "sm"}
      />
      <PersonText
        detail={detail}
        lifespan={lifespan}
        morphSlot={morphSlot}
        nameStyle={nameStyle}
        personId={personId}
      />
    </>
  );
  const notePlace = () => {
    if (morphSlot) {
      notePreview(personId, morphSlot);
    }
  };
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
    <Morph
      at={
        morphSlot
          ? { id: personId, section: "persons", slot: morphSlot }
          : undefined
      }
      part="surface"
    >
      <HoverCardTrigger
        className={shape}
        controller={personCard}
        href={href ?? formatRoute({ id: personId, view: "person" })}
        onClick={(event) => {
          endPreview(event);
          if (morphSlot) {
            markFollowed(event, {
              id: personId,
              section: "persons",
              slot: morphSlot,
            });
          }
        }}
        onContextMenu={(event) => {
          openPersonMenu(personId, event);
        }}
        onFocus={notePlace}
        onPointerEnter={notePlace}
        payload={personId}
      >
        {content}
      </HoverCardTrigger>
    </Morph>
  );
};
