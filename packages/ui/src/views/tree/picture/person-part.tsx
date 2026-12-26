import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { memo } from "react";
import type { CSSProperties, MouseEvent } from "react";

import { CanvasItem } from "../../../components/canvas/canvas-parts";
import {
  Morph,
  TREE_PANEL_SLOT,
  TREE_ROOT_SLOT,
} from "../../../components/morph";
import type { MorphAt } from "../../../components/morph";
import {
  endPreview,
  notePreview,
  personCard,
} from "../../../components/person-card";
import { openPersonMenu } from "../../../components/person-menu";
import { usePale } from "../../family/lit";
import { PersonBox, tintStyle } from "../../family/person-box";
import type { Tint } from "../../family/tints";
import { BentCard } from "../../fan/bent-card";
import { CircleDots } from "../../graph/view/circle";
import { markRootPlace } from "../root";
import type { Detail } from "./detail";
import { setPointed, usePointedElsewhere } from "./pointed";
import { PartShell } from "./shell";
import type { PersonPart, Repeated } from "./types";

/** Whether a finger made this event, where the browser says so. */
const byTouch = (event: Event): boolean =>
  "pointerType" in event && event.pointerType === "touch";

/** Their lines are hatched, and where they meet stands how often. */
const RepeatedMark = ({ repeated }: { repeated: Repeated }) => (
  <>
    <span
      aria-hidden="true"
      className="urahn-hatched"
      data-group={repeated.group % 4}
    />
    {repeated.badge ? (
      <span aria-hidden="true" className="urahn-times">
        {repeated.badge}
      </span>
    ) : null}
  </>
);

interface PersonPartProps {
  part: PersonPart;
  /** The person's own tree. */
  href: string;
  /** The next picture no longer has them. */
  leaving: boolean;
  /** Drawn as in the picture before, on the way into this one. */
  isGuest?: boolean;
  /** How much of a person there is to see at this zoom. */
  detail: Detail;
  /** Their colour. */
  tint: Tint;
  /** Their profile opens out of this box, not out of the card beside it. */
  isPlace: boolean;
  /** Somebody was pressed: their tree is next. */
  onFollow: (personId: string) => void;
}

const PersonPartCard = ({
  part,
  href,
  leaving,
  isGuest = false,
  detail,
  tint,
  isPlace,
  onFollow,
}: PersonPartProps) => {
  const { bent, isRoot, key, personId } = part;
  const pale = usePale(personId);
  const elsewhere = usePointedElsewhere(key, personId);
  const at: MorphAt | undefined =
    isRoot && isPlace && !isGuest
      ? { id: personId, section: "persons", slot: TREE_ROOT_SLOT }
      : undefined;
  const notePlace = () => {
    if (isRoot) {
      notePreview(personId, isPlace ? TREE_ROOT_SLOT : TREE_PANEL_SLOT);
    }
  };
  const style: CSSProperties = tintStyle(tint);
  const item = (
    <CanvasItem
      aria-current={isRoot ? "true" : undefined}
      aria-label={part.label}
      className={bent ? "urahn-bent" : "urahn-card size-full"}
      {...pale}
      data-detail={detail}
      data-elsewhere={elsewhere ? "" : undefined}
      data-person-id={personId}
      draggable={false}
      lead={isRoot}
      onBlur={() => {
        setPointed("focused", key, false);
      }}
      onClick={(event: MouseEvent) => {
        endPreview(event);
        const here = !(
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        );
        if (isRoot) {
          markRootPlace(personId);
        } else if (here) {
          onFollow(personId);
        }
      }}
      onContextMenu={(event: MouseEvent) => {
        if (byTouch(event.nativeEvent)) {
          // Where a long press brings up the menu, it is the hold.
          setPointed("held", key, true);
        }
        openPersonMenu(personId, event);
      }}
      onFocus={() => {
        setPointed("focused", key, true);
        notePlace();
      }}
      onPointerEnter={() => {
        setPointed("hovered", key, true);
        notePlace();
      }}
      onPointerLeave={() => {
        setPointed("hovered", key, false);
      }}
      render={
        <HoverCardTrigger
          controller={personCard}
          href={href}
          payload={personId}
        />
      }
      style={style}
      value={key}
    >
      {bent ? (
        <BentCard at={part} detail={detail} personId={personId} slot={bent} />
      ) : (
        <PersonBox
          at={at}
          detail={detail === "close" ? "whole" : detail}
          facts={part.facts}
          name={part.name}
          number={part.number}
          personId={personId}
          sex={part.sex}
        />
      )}
    </CanvasItem>
  );
  return (
    <PartShell
      isBent={bent !== undefined}
      isGuest={isGuest}
      leaving={leaving}
      part={part}
      rendered={at !== undefined}
    >
      {bent ? (
        item
      ) : (
        <Morph at={at} part="surface">
          {item}
        </Morph>
      )}
      {part.repeated && !bent && detail !== "field" ? (
        <RepeatedMark repeated={part.repeated} />
      ) : null}
      {part.circle && !(bent || isGuest) && detail === "whole" ? (
        <CircleDots size={part.circle} />
      ) : null}
      {part.handles && !isGuest ? (
        <div
          className="pointer-events-none absolute inset-0 [&>*]:pointer-events-auto"
          data-handles=""
        >
          {part.handles}
        </div>
      ) : null}
    </PartShell>
  );
};

/** One person of a tree. Memoised: a move of the hand draws nothing anew. */
export const PersonPartView = memo(PersonPartCard);
